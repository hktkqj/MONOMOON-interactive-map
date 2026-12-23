// Each vertex stores [room X, room Y, pixel X, pixel Y, optional bilingual comment].
function createGuidePaths({worldToScreen, routePoint, drawArrow, redraw, setEditing, locate, masked}) {
  const $ = id => document.getElementById(id);
  const {t, english} = Locale;
  const published = new Map(Object.entries(window.MONOMOON_GUIDES).filter(([key]) => key.startsWith('path/')));
  const visible = new Set();
  let author = false, draft = null, saving = false;
  let commenting = false;
  const pins = [];

  function world([rx, ry, x, y]) {
    return routePoint({room:[rx, ry], off:[x, y]});
  }
  function hiddenVertex([rx, ry]) {
    return masked(roomMaskAreas[rx + ',' + ry]);
  }
  function focusPath(path) {
    const points = path.lines.flat().map(world).filter(Boolean);
    if (points.length) locate(points);
  }
  function buildPins() {
    pins.length = 0;
    $('notePins').replaceChildren();
    const paths = draft ? (commenting ? [draft] : []) : Array.from(visible, key => published.get(key));
    for (const path of paths) {
      let number = 0;
      path.lines.forEach((line, segment) => line.forEach((vertex, index) => {
        number++;
        const note = vertex[4];
        if (!draft && !note) return;
        if (hiddenVertex(vertex)) return;
        const point = world(vertex);
        if (!point) return;
        const position = english ? 'Line ' + (segment + 1) + ' · Node ' + number
          : '第 ' + (segment + 1) + ' 段 · 节点 ' + number;
        const pathName = draft ? '' : Locale.field(path, 'name');
        const title = draft ? position : pathName + ' · ' + position;
        const button = document.createElement('button');
        button.textContent = number;
        button.hidden = true;
        button.classList.toggle('filled', !!note);
        button.style.setProperty('--pin', draft ? $('pathColor').value : path.color);
        button.title = title;
        button.setAttribute('aria-label', title + ' · ' + t('节点评论'));
        const id = pins.length;
        button.onclick = () => showNotes(id);
        pins.push({point, button, position, pathName, line, index});
        $('notePins').append(button);
      }));
    }
  }
  function setupNoteTools(input) {
    const tools = $(input.id + 'Tools');
    if (tools.childElementCount) return;
    tools.append(...Guide.referencePickers(text => {
      const {selectionStart, selectionEnd} = input;
      if (input.value.length - (selectionEnd - selectionStart) + text.length > input.maxLength) {
        $('noteStatus').textContent = t('插入引用后将超过 2000 字符，请先缩短评论。');
        return;
      }
      input.setRangeText(text, selectionStart, selectionEnd, 'end');
      input.dispatchEvent(new Event('input'));
      input.focus();
    }));
  }
  function showNotes(id) {
    // Keep edits local to this dialog until Apply, even when switching between nodes.
    const notes = pins.map(({line, index}) => ({...line[index][4]}));
    const picker = $('noteNode');
    picker.replaceChildren(...pins.map(({position, pathName}, i) =>
      new Option(!draft && visible.size > 1 ? position + ' · ' + pathName : position, i)));
    picker.selectedIndex = id;
    $('noteEditor').hidden = $('noteApply').hidden = $('notePreview').hidden = !draft;
    if (draft) {
      setupNoteTools($('noteZh'));
      setupNoteTools($('noteEn'));
    }
    const renderNote = () => {
      const block = Guide.renderBody(Locale.field(notes[picker.selectedIndex], 'text'));
      // Following a preview link must not discard the unpublished route.
      if (draft) {
        for (const link of block.querySelectorAll('a')) {
          link.onclick = null;
          link.target = '_blank';
          link.rel = 'noopener';
        }
      }
      $('noteText').replaceChildren(block);
    };
    $('notePreview').onclick = renderNote;
    function clearPreview() {
      $('noteText').replaceChildren();
      $('noteStatus').textContent = '';
    }
    $('noteClose').textContent = t(draft ? '取消' : '关闭');
    picker.onchange = () => {
      const note = notes[picker.selectedIndex];
      $('notePath').hidden = !!draft;
      $('notePath').textContent = pins[picker.selectedIndex].pathName;
      $('noteZh').value = note.text || '';
      $('noteEn').value = note.textEn || '';
      clearPreview();
      if (!draft) renderNote();
    };
    picker.onchange();
    $('noteZh').oninput = () => { notes[picker.selectedIndex].text = $('noteZh').value; clearPreview(); };
    $('noteEn').oninput = () => { notes[picker.selectedIndex].textEn = $('noteEn').value; clearPreview(); };
    $('noteApply').onclick = () => {
      if (!draft) return;
      pins.forEach(({line, index}, i) => {
        const text = notes[i].text?.trim() || '', textEn = notes[i].textEn?.trim() || '';
        const vertex = line[index].slice(0, 4);
        if (text || textEn) vertex.push({text, textEn});
        line[index] = vertex;
      });
      $('noteDialog').close();
      update();
    };
    $('noteDialog').showModal();
    if (draft) $(english ? 'noteEn' : 'noteZh').focus();
  }
  $('noteClose').onclick = () => $('noteDialog').close();
  $('pathNotes').onclick = () => { commenting = !commenting; update(); };
  const toggles = new Map();
  function renderList() {
    toggles.clear();
    $('paths').hidden = !author && !published.size;
    $('addPath').hidden = !author;
    $('pathList').replaceChildren();
    for (const [key, path] of published) {
      const name = Locale.field(path, 'name');
      const row = document.createElement('div');
      row.className = 'path-row';
      const toggle = document.createElement('input');
      toggle.type = 'checkbox';
      toggle.checked = visible.has(key);
      toggles.set(key, toggle);
      toggle.setAttribute('aria-label', (english ? 'Show ' : '显示') + name);
      toggle.onchange = () => {
        if (toggle.checked) visible.add(key);
        else visible.delete(key);
        buildPins();
        redraw();
      };
      const label = document.createElement('button');
      label.className = 'path-name';
      label.style.setProperty('--path-color', path.color);
      label.textContent = name;
      label.title = t('显示并定位路径') + ' · ' + name;
      label.onclick = () => showPath(key);
      row.append(toggle, label);
      if (author) {
        const edit = document.createElement('button');
        edit.textContent = t('编辑路径');
        edit.onclick = () => { focusPath(path); begin(key, path); };
        const remove = document.createElement('button');
        remove.className = 'path-delete';
        remove.textContent = t('删除');
        remove.title = t('删除路径') + ' · ' + name;
        remove.setAttribute('aria-label', remove.title);
        remove.onclick = () => confirmDelete(key, path);
        row.append(edit, remove);
      }
      $('pathList').append(row);
    }
  }
  Guide.canAuthor.then(available => { author = available; renderList(); });

  function showPath(key) {
    const path = published.get(key);
    if (!path || draft) return;
    visible.add(key);
    toggles.get(key).checked = true;
    buildPins();
    focusPath(path);
    redraw();
  }

  function draw(ctx, mouse, pathClip) {
    if (!draft && !visible.size) return;
    const above = [];
    for (const {point, button} of pins) {
      const {sx, sy} = worldToScreen(point.x, point.y);
      button.hidden = sx < 0 || sy < 0 || sx > innerWidth || sy > innerHeight;
      if (button.hidden) continue;
      // Separate nearby pins, including the two ends of a loop.
      const below = sy < 34 || (sy < innerHeight - 34 &&
        above.some(p => Math.abs(p.sx - sx) < 27 && Math.abs(p.sy - sy) < 24));
      if (!below) above.push({sx, sy});
      button.classList.toggle('below', below);
      button.style.transform = 'translate(' + sx + 'px,' + sy + 'px) ' +
        (below ? 'translate(-50%,7px)' : 'translate(-50%,-100%) translateY(-7px)');
    }
    ctx.save();
    if (pathClip) ctx.clip(pathClip, 'evenodd');
    ctx.lineCap = ctx.lineJoin = 'round';
    function paint(lines, color, editing) {
      for (const line of lines) {
        // Break at masked vertices so a line across empty space cannot give away a destination.
        const points = line.map(vertex => {
          const p = !hiddenVertex(vertex) && world(vertex);
          return p && worldToScreen(p.x, p.y);
        });
        if (!points.length) continue;
        ctx.beginPath();
        points.forEach((p, i) => {
          if (!p) return;
          if (points[i-1]) ctx.lineTo(p.sx, p.sy);
          else ctx.moveTo(p.sx, p.sy);
        });
        ctx.lineWidth = 5; ctx.strokeStyle = '#10141cf0'; ctx.stroke();
        ctx.lineWidth = 2.5; ctx.strokeStyle = color; ctx.stroke();
        ctx.strokeStyle = '#10141c'; ctx.lineWidth = 1.5;
        const last = points.at(-1);
        ctx.fillStyle = color;
        for (const p of editing ? points : [points[0]]) {
          if (!p || (p === last && points.length > 1)) continue;
          ctx.beginPath(); ctx.arc(p.sx, p.sy, 4, 0, Math.PI * 2);
          ctx.fill(); ctx.stroke();
        }
        for (let i = 1; i < points.length; i++) {
          const a = points[i - 1], b = points[i];
          if (!a || !b) continue;
          const dx = b.sx - a.sx, dy = b.sy - a.sy;
          const length = Math.hypot(dx, dy);
          if (!length) continue;
          // Center each triangle on its segment, keeping the final tip at the endpoint.
          const scale = Math.min(1.5, length / 16);
          const t = b === last ? 1 : 0.5 + 4 * scale / length;
          drawArrow({sx:a.sx + t * dx, sy:a.sy + t * dy}, Math.atan2(dy, dx), scale);
        }
        if (editing && !commenting && mouse && last && line === lines.at(-1)) {
          ctx.save(); ctx.setLineDash([5, 4]); ctx.strokeStyle = color;
          ctx.beginPath(); ctx.moveTo(last.sx, last.sy); ctx.lineTo(mouse.sx, mouse.sy); ctx.stroke();
          ctx.restore();
        }
      }
    }
    for (const key of visible) {
      if (key === draft?.key) continue;
      const path = published.get(key);
      paint(path.lines, path.color, false);
    }
    if (draft) paint(draft.lines, $('pathColor').value, true);
    ctx.restore();
  }

  function begin(key, base) {
    draft = {key, base, lines:base ? base.lines.map(line => line.slice()) : [[]]};
    $('pathName').value = base?.name || '';
    $('pathNameEn').value = base?.nameEn || '';
    $('pathColor').value = base?.color || '#ffce54';
    $('pathDelete').hidden = !base;
    $('pathSave').textContent = t(base ? '保存修改' : '发布路径');
    $('pathTitle').textContent = t(base ? '编辑路径' : '发布路径');
    $('pathBar').hidden = false;
    $('paths').inert = true;
    setEditing(true);
    update();
  }
  function update() {
    const n = draft.lines.length, count = draft.lines.at(-1).length;
    $('pathHint').textContent = english
      ? 'Line ' + n + ' · ' + count + ' points · Click in rooms to add points (min. 2)'
      : '第 ' + n + ' 段 · ' + count + ' 个点 · 点击房间加点，每段至少 2 点';
    if (commenting) $('pathHint').textContent = t('点击编号编辑评论，再点「节点评论」继续绘制。');
    $('pathNotes').disabled = !count && n === 1;
    $('pathNotes').setAttribute('aria-pressed', String(commenting));
    $('pathUndo').disabled = commenting || $('pathNotes').disabled;
    $('pathNext').disabled = commenting || count < 2;
    $('pathFinish').disabled = count < 2;
    buildPins();
    redraw();
  }
  function addVertex(vertex) {
    if (commenting) return;
    if (!vertex) {
      $('pathHint').textContent = t('此处为空白区域，请点击房间内的位置。');
      return;
    }
    const line = draft.lines.at(-1), point = [...vertex.room, ...vertex.off];
    if (line.length && point.every((v, i) => v === line.at(-1)[i])) return;
    line.push(point);
    update();
  }
  function undo() {
    if (commenting) return;
    const line = draft.lines.at(-1);
    if (line.length) line.pop();
    else if (draft.lines.length > 1) draft.lines.pop();
    update();
  }
  function close() {
    draft = null;
    commenting = false;
    buildPins();
    $('pathDialog').close();
    $('pathBar').hidden = true;
    $('paths').inert = false;
    setEditing(false);
    redraw();
  }
  function cancel() {
    if (!draft.lines.some(line => line.length) || confirm(t('放弃本次路径修改？'))) close();
  }
  function confirmDelete(key, base) {
    $('pathDeleteName').textContent = Locale.field(base, 'name');
    $('pathDeleteMessage').textContent = '';
    $('pathDeleteConfirm').onclick = () => save(null, {key, base});
    $('pathDeleteDialog').showModal();
  }
  async function save(value, {key, base} = draft) {
    if (saving) return;
    saving = true;
    const deleting = value === null;
    const controls = deleting ? [$('pathDeleteCancel'), $('pathDeleteConfirm')] : $('pathForm').elements;
    for (const control of controls) control.disabled = true;
    try {
      const {value:saved} = await GuideAuthor.post('path', await GuideAuthor.token,
        JSON.stringify({key, base, value}), 'application/json');
      if (saved) {
        published.set(key, saved);
        visible.add(key);
      } else {
        published.delete(key);
        visible.delete(key);
      }
      if (deleting) $('pathDeleteDialog').close();
      renderList();
      if (draft) close();
      else { buildPins(); redraw(); }
    } catch (error) {
      $(deleting ? 'pathDeleteMessage' : 'pathMessage').textContent = error.message;
    } finally {
      saving = false;
      for (const control of controls) control.disabled = false;
    }
  }
  $('addPath').onclick = () => begin('path/' + crypto.randomUUID().replaceAll('-', ''), null);
  $('pathColor').oninput = () => { if (commenting) buildPins(); redraw(); };
  $('pathUndo').onclick = undo;
  $('pathNext').onclick = () => { draft.lines.push([]); update(); };
  $('pathCancel').onclick = cancel;
  $('pathFinish').onclick = () => {
    $('pathMessage').textContent = '';
    $('pathDialog').showModal();
    $('pathName').focus();
  };
  $('pathBack').onclick = () => $('pathDialog').close();
  $('pathDialog').oncancel = event => { if (saving) event.preventDefault(); };
  $('pathForm').onsubmit = event => {
    event.preventDefault();
    const name = $('pathName').value.trim(), nameEn = $('pathNameEn').value.trim();
    if (!name && !nameEn) {
      $('pathMessage').textContent = t('请填写路径名称。');
      return;
    }
    save({name:name || nameEn, nameEn, color:$('pathColor').value, lines:draft.lines});
  };
  $('pathDelete').onclick = () => confirmDelete(draft.key, draft.base);
  $('pathDeleteCancel').onclick = () => $('pathDeleteDialog').close();
  $('pathDeleteDialog').oncancel = event => { if (saving) event.preventDefault(); };
  return {draw, buildPins, addVertex, undo, cancel, showPath, getPath:key => published.get(key), get editing() { return !!draft; }};
}
