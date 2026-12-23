(() => {
  const published = window.MONOMOON_GUIDES;
  const customPoints = Object.entries(published).filter(([key]) => key.startsWith('point/'))
    .map(([key, point]) => ({...point, k:'custom', noteKey:'custom/'+key.slice(6), scene:Locale.t('作者自定义点位')}));
  const markerIndex = new Map([...(window.MARKERS?.items || []), ...customPoints].map(marker => [marker.noteKey, marker]));
  const aliases = new Map(Object.entries(window.MARKERS?.aliases || {}));
  const resolveMarkerKey = key => aliases.get(key) ?? key;
  const nameCounts = new Map(), nextNumbers = new Map(), numberedNames = new Map();
  for (const marker of markerIndex.values()) {
    nameCounts.set(marker.name, (nameCounts.get(marker.name) || 0) + 1);
  }
  for (const marker of markerIndex.values()) {
    if (nameCounts.get(marker.name) < 2) continue;
    let number = nextNumbers.get(marker.name) || 1;
    while (nameCounts.has(marker.name + ' #' + number)) number++;
    numberedNames.set(marker.noteKey, marker.name + ' #' + number);
    nextNumbers.set(marker.name, number + 1);
  }
  const displayName = marker => {
    const numbered = numberedNames.get(marker.noteKey);
    const suffix = numbered ? numbered.slice(marker.name.length) : '';
    const name = marker.k === 'custom' ? Locale.field(marker, 'name') : Locale.markerName(marker.name);
    return name + suffix;
  };
  const markerLabel = marker => displayName(marker) + (marker.sub ? ' · '+Locale.t(marker.sub) : '') + ' (' + marker.room.join(', ') + ')';
  const author = window.GuideAuthor?.token ?? Promise.resolve(null);
  const post = window.GuideAuthor?.post;
  const dialog = document.createElement('dialog');
  dialog.className = 'guide-dialog';
  dialog.setAttribute('aria-labelledby', 'guide-heading');
  document.body.append(dialog);
  const walkthroughDialog = document.createElement('dialog');
  walkthroughDialog.className = 'guide-dialog';
  walkthroughDialog.setAttribute('aria-labelledby', 'walkthrough-heading');
  walkthroughDialog.onclose = () => { if (!walkthroughDialog.open) walkthroughDialog.replaceChildren(); };
  document.body.append(walkthroughDialog);
  const make = (tag, text) => {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = text;
    return node;
  };
  function button(text, fn) {
    const b = make('button', text);
    b.type = 'button';
    b.onclick = fn;
    return b;
  }

  // Parse only supported markup. Author text never becomes HTML.
  function rich(container, source, allowSpoiler = true) {
    const tokens = /(\|\|[\s\S]+?\|\||\*\*[^*\n]+\*\*|\[\[标记:[^\]\n]+\]\]|\[\[书页:(?:[1-9]|[12]\d|30)\]\]|!\[[^\]\n]*\]\((?:images\/[a-f\d]{64}\.png|https:\/\/[^\s()]+)\))/g;
    let offset = 0;
    for (const match of source.matchAll(tokens)) {
      const s = match[0];
      container.append(source.slice(offset, match.index));
      if (s.startsWith('||') && allowSpoiler) {
        const mask = make('span');
        mask.className = 'spoiler';
        const body = make('span');
        body.className = 'spoiler-content';
        rich(body, s.slice(2,-2), false);
        const toggle = button(Locale.t('剧透内容'), () => reveal(body.inert));
        function reveal(visible) {
          body.inert = !visible;
          mask.classList.toggle('revealed', visible);
          toggle.setAttribute('aria-expanded', String(visible));
        }
        reveal(false);
        mask.onpointerenter = event => { if (event.pointerType === 'mouse') reveal(true); };
        mask.onpointerleave = event => { if (event.pointerType === 'mouse') reveal(false); };
        let touch = false;
        mask.onpointerdown = event => { touch = event.pointerType !== 'mouse'; };
        mask.onclick = event => {
          if (touch && !event.target.closest('a,button')) reveal(body.inert);
        };
        mask.onfocusout = event => { if (!mask.contains(event.relatedTarget)) reveal(false); };
        mask.append(toggle, body);
        container.append(mask);
      } else if (s.startsWith('**')) {
        container.append(make('strong', s.slice(2,-2)));
      } else if (s.startsWith('[[标记:')) {
        let marker;
        try { marker = markerIndex.get(resolveMarkerKey(decodeURIComponent(s.slice(5,-2)))); } catch {}
        if (marker) {
          const link = make('a', markerLabel(marker));
          link.href = Locale.link('../interactive/index.html#' + new URLSearchParams({marker:marker.noteKey}));
          link.onclick = event => {
            if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
            if (link.pathname === location.pathname && link.hash === location.hash) {
              event.preventDefault();
              if (history.state?.walkthrough && walkthroughDialog.open) history.pushState(null, '', link.href);
              closeGuides();
              window.dispatchEvent(new Event('locate-guide-marker'));
            }
          };
          container.append(link);
        } else container.append(Locale.t('（引用的标记不可用）'));
      } else if (s.startsWith('[[')) {
        const page = Number(s.slice(5,-2));
        const link = make('a', Locale.english ? Locale.page(page) : '书页 · ' + Locale.page(page));
        link.href = Locale.link('../book_pages/index.html#page=' + page);
        container.append(link);
      } else if (s.startsWith('![')) {
        const split = s.indexOf(']('), image = make('img');
        image.alt = s.slice(2,split);
        image.loading = 'lazy';
        const url = s.slice(split+2,-1);
        image.src = url.startsWith('images/') ? '../guides/' + (window.MONOMOON_IMAGES?.[url] || url) : url;
        container.append(image);
      } else container.append(s);
      offset = match.index + s.length;
    }
    container.append(source.slice(offset));
  }
  function body(text) {
    const block = make('div');
    block.className = 'guide-body';
    rich(block,text);
    return block;
  }
  function dismissWalkthrough() {
    if (history.state?.walkthrough) history.replaceState({...history.state, walkthrough:null}, '');
    walkthroughDialog.close();
  }
  function dismissGuide() {
    if (history.state?.guidePage) history.replaceState({...history.state, guidePage:null}, '');
    dialog.close();
  }
  dialog.oncancel = event => { event.preventDefault(); dismissGuide(); };
  walkthroughDialog.oncancel = event => { event.preventDefault(); dismissWalkthrough(); };
  // Save the reading position on the outgoing entry before the browser follows the link.
  walkthroughDialog.addEventListener('click', event => {
    if (event.target.closest('a') && history.state?.walkthrough) {
      history.replaceState({...history.state, guideScroll:walkthroughDialog.scrollTop}, '');
    }
  }, {capture:true});
  function showWalkthrough(target, text, scrollTop = 0) {
    const heading = make('h2', target.label + ' · ' + Locale.t('二级攻略'));
    heading.id = 'walkthrough-heading';
    const header = make('header');
    header.append(heading, button(Locale.t('关闭'), dismissWalkthrough));
    walkthroughDialog.replaceChildren(header, body(text));
    walkthroughDialog.showModal();
    walkthroughDialog.scrollTop = scrollTop;
  }
  function reader(target, value) {
    const block = make('div');
    if (target.type === 'page') {
      block.append(body(Locale.field(value, 'analysis') || Locale.t('本页尚无解析。')));
    } else {
      block.append(make('h3',Locale.t('一级 · 无剧透提示')), body(Locale.field(value, 'hint') || Locale.t('尚无提示。')));
      const walkthrough = Locale.field(value, 'walkthrough');
      if (walkthrough) {
        const open = button(Locale.t('查看二级攻略（含剧透）'), () => {
          if (target.content && !dialog.open) {
            history.replaceState({...history.state, walkthrough:target.key, guideScroll:0}, '');
          }
          showWalkthrough(target, walkthrough);
        });
        open.className = 'walkthrough-open';
        block.append(open);
      }
    }
    return block;
  }
  async function upload(file, token) {
    const bitmap = await createImageBitmap(file);
    const canvas = make('canvas');
    const scale = Math.min(1, 1800 / Math.max(bitmap.width,bitmap.height));
    canvas.width = Math.max(1,Math.round(bitmap.width*scale));
    canvas.height = Math.max(1,Math.round(bitmap.height*scale));
    canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height);
    bitmap.close();
    const blob = await new Promise(resolve => canvas.toBlob(resolve,'image/png'));
    if (!blob) throw Error(Locale.t('图片解码失败'));
    return (await post('image', token, blob, 'image/png')).name;
  }
  function referencePickers(insert) {
    const page = make('select');
    page.setAttribute('aria-label',Locale.t('引用书页'));
    page.add(new Option(Locale.t('引用书页…'),''));
    for (let n=1;n<=30;n++) page.add(new Option(Locale.page(n),n));
    page.onchange = () => { if (page.value) insert('[[书页:'+page.value+']]'); page.value=''; };
    const picker = make('select');
    picker.setAttribute('aria-label',Locale.t('引用地图标记'));
    picker.add(new Option(Locale.t('引用标记…'),''));
    for (const category of [...(window.MARKERS?.categories || []), {key:'custom', name:Locale.t('自定义点位')}]) {
      const entries = [...markerIndex.values()].filter(marker => marker.k === category.key)
        .sort((first, second) => markerLabel(first).localeCompare(markerLabel(second),Locale.language,{numeric:true}));
      if (!entries.length) continue;
      const group = make('optgroup');
      group.label = Locale.t(category.name);
      entries.forEach((marker,index) => {
        let label = markerLabel(marker);
        if ([entries[index-1],entries[index+1]].some(other => other && markerLabel(other) === label)) {
          label += ' · '+Locale.t('房间内')+' '+marker.off.map(Math.round).join(', ')+' px';
        }
        group.append(new Option(label,marker.noteKey));
      });
      picker.append(group);
    }
    picker.onchange = () => {
      if (picker.value) insert('[[标记:'+encodeURIComponent(picker.value)+']]');
      picker.value='';
    };
    return [page, picker];
  }
  function edit(target, token, section, status) {
    const fields = target.type === 'page' ? [['analysis',Locale.t('书页解析')]] :
      [['hint',Locale.t('一级提示 · 只写观察线索，不透露所需能力、答案或剧情')],['walkthrough',Locale.t('二级攻略 · 完整流程')]];
    const draftKey = 'monomoon.guide.draft.v1/' + target.key;
    let draft;
    try { draft = JSON.parse(localStorage.getItem(draftKey)); } catch {}
    const base = draft ? draft.base : published[target.key] ?? null;
    const form = make('fieldset');
    form.style.cssText = 'margin:0;padding:0;border:0;min-width:0';
    const inputs = {};
    const preview = make('div');
    const value = () => Object.fromEntries(Object.entries(inputs).map(([key,input]) => [key,input.value]));
    function changed() {
      preview.replaceChildren();
      try {
        localStorage.setItem(draftKey,JSON.stringify({base,value:value()}));
        status.textContent = Locale.t('草稿已保存在此浏览器');
      } catch { status.textContent = Locale.t('草稿仅保留在当前编辑框，请在关闭前发布或复制。'); }
    }
    section.replaceChildren(form);
    for (const [key,label] of fields.flatMap(([field, title]) => [[field, title + ' · 中文'], [field + 'En', title + ' · English']])) {
      const input = make('textarea'), caption = make('label',label), tools = make('div');
      inputs[key] = input;
      input.id = 'guide-' + key;
      caption.htmlFor = input.id;
      input.value = draft?.value?.[key] ?? base?.[key] ?? '';
      input.oninput = changed;
      tools.className = 'guide-tools';
      function insert(text) {
        input.setRangeText(text,input.selectionStart,input.selectionEnd,'end');
        input.focus(); changed();
      }
      const selection = () => input.value.slice(input.selectionStart,input.selectionEnd) || Locale.t('文字');
      const file = make('input');
      file.type='file'; file.accept='image/png,image/jpeg,image/webp'; file.hidden=true;
      file.onchange = async () => {
        if (!file.files[0]) return;
        form.disabled=true;
        try {
          const name = await upload(file.files[0],token);
          insert('![插图](images/'+name+')');
        } catch (e) { status.textContent=Locale.t('添加图片失败：')+e.message; }
        finally { form.disabled=false; file.value=''; }
      };
      tools.append(button(Locale.t('加粗'),()=>insert('**'+selection()+'**')),button(Locale.t('剧透遮罩'),()=>insert('||'+selection()+'||')),
        button(Locale.t('插入图片'),()=>file.click()),file,...referencePickers(insert));
      form.append(caption,tools,input);
    }
    const publish = button(Locale.t('发布'),async()=>{
      form.disabled=true;
      try {
        const result = await post('publish',token,JSON.stringify({key:target.key,base,value:value()}),'application/json');
        if (result.value) published[target.key]=result.value;
        else delete published[target.key];
        try { localStorage.removeItem(draftKey); } catch {}
        if (section.isConnected) finishEditing(target);
      } catch (e) { status.textContent=e.message; }
      finally { form.disabled=false; }
    });
    form.append(button(Locale.t('预览'),()=>preview.replaceChildren(reader(target,value()))),publish,
      button(Locale.t('放弃草稿'),()=>{
        if (!confirm(Locale.t('放弃此条目的本机草稿？'))) return;
        try { localStorage.removeItem(draftKey); } catch {}
        finishEditing(target);
      }),preview);
    status.textContent = draft ? Locale.t('已恢复本机草稿') : Locale.t('发布后读者可见。发布空白内容可撤下本条。');
  }
  function finishEditing(target) {
    if (target.content) {
      if (target.content.isConnected) {
        target.content.firstChild.replaceWith(reader(target, published[target.key] || {}));
      }
      dialog.close();
    } else show(target);
  }
  function renderMarker(target) {
    const content = target.content;
    const value = published[target.key] || {};
    content.append(reader(target, value));
    const walkthrough = Locale.field(value, 'walkthrough');
    if (walkthrough && history.state?.walkthrough === target.key) {
      content.querySelector('.walkthrough-open').focus({preventScroll:true});
      showWalkthrough(target, walkthrough, history.state.guideScroll);
    }
    author.then(token => {
      if (token && content.isConnected) content.append(button(Locale.t('编辑并发布'), () => show(target, token)));
    });
  }
  function show(target, editToken) {
    const heading = make('h2',target.label);
    heading.id='guide-heading';
    const header = make('header');
    header.append(heading,button(Locale.t('关闭'),dismissGuide));
    const section = make('section'), status = make('div');
    status.className='guide-status'; status.setAttribute('role','status');
    if (editToken) edit(target,editToken,section,status);
    else section.append(reader(target,published[target.key] || {}));
    dialog.replaceChildren(header,section,status);
    if (!dialog.open) dialog.showModal();
    author.then(token=>{
      if (!editToken && token && section.isConnected) section.append(button(Locale.t('编辑并发布'),()=>edit(target,token,section,status)));
    });
  }
  window.Guide = {
    renderBody: body,
    referencePickers,
    customPoints,
    displayName,
    resolveMarkerKey,
    canAuthor: author.then(Boolean),
    async publishPoint(id, value, base = null) {
      const token = await author;
      if (!token) throw Error(Locale.t('请通过本机作者入口发布'));
      const guideBase = value === null ? published['marker/custom/'+id] ?? null : undefined;
      return post('point', token, JSON.stringify({key:'point/'+id, value, base, guideBase}), 'application/json');
    },
    marker(container,marker,label) {
      const content = make('div');
      container.replaceChildren(content);
      renderMarker({type:'marker',key:'marker/'+marker.noteKey,label,content});
    },
    page(number) {
      history.replaceState({...history.state, guidePage:number}, '');
      show({type:'page',key:'page/'+number,label:Locale.page(number) + (Locale.english ? ' notes' : '解析')});
    },
    get open() { return dialog.open || walkthroughDialog.open; }
  };
  function closeGuides() {
    if (walkthroughDialog.open) walkthroughDialog.close();
    if (dialog.open) dialog.close();
  }
  addEventListener('popstate',closeGuides);
})();
