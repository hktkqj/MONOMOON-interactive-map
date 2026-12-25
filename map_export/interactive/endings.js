// Keep references stable when authors rename or move markers and paths.
function createEndingGuide({markers, markerName, paths, locateListMarker, closeLayerMenu}) {
  const $ = id => document.getElementById(id);
  const {t, english, field} = Locale;
  const text = (zh, en) => english ? en : zh;
  const byKey = new Map(markers.map(marker => [marker.noteKey, marker]));
  const point = (key, title) => ({key, title});
  const altar = (id, number) => ({key:'custom/' + id, prefix:text('探寻者祭坛 #', 'Seeker altar #') + number});
  const page = (number, title) => ({number, title:t(title)});
  const path = (id, fallback) => ({path:'path/' + id, fallback});
  const orbs = markers.filter(marker => marker.k === 'orb').sort((a,b) => a.id - b.id);
  const trophies = markers.filter(marker => marker.k === 'trophy').sort((a,b) => a.id - b.id);
  const endings = [
    {
      summary:text('解开四台望远镜的星座谜题。第 3 页标出了星座的位置，第 7 页画出了猫头鹰星座。',
        'Solve all four telescope puzzles. Page 3 shows the constellation locations and page 7 shows the Owl.'),
      goals:[{topic:text('望远镜','Telescopes'), icon:'M2 10 17 3l3 7-16 5z M11 13l-5 9m5-9 5 9M14 5l2 6', items:[
        point('Constellations/FishTelescope3'),
        point('Constellations/RabbitTelescope2'),
        point('Constellations/BigTelescope'),
        point('Constellations/OwlTelescope'),
        page(3, '星座的位置'), page(7, '猫头鹰星座')
      ]}]
    },
    {
      summary:text('完成三条龙、四个书页宝箱、四座小祭坛和四座喷泉的谜题。最后查看第 29 页的结局提示。',
        'Solve the three dragons, four book chests, four small altars and four fountains. Then check page 29 for the ending clue.'),
      goals:[
        {name:text('三条龙', 'Dragons'), topic:text('龙','Dragons'), icon:'M4 21q0-7 7-10L4 9l5-2-3-5 9 4 4-2-1 5 4 5-3 3-4-2q-5 1-4 6M15 10h1', items:[
          point('custom/4f9ca793945b4db582ae2c3c52d768a5', text('贝壳中的龙', 'Dragon in the shell')),
          page(19, '水龙谜题'),
          point('custom/b9d0206bc43e4ff699af592203c0fafe', text('森林中的龙', 'Dragon in the forest')),
          page(21, '地龙谜题'),
          point('custom/bd6e6e578c6747ef8aef71c0834eb802', text('高塔上的龙', 'Dragon in the tower')),
          page(23, '天龙谜题')
        ]},
        {name:text('书页宝箱', 'Book chests'), topic:text('书页宝箱','Book chests'), icon:'M3 19V9q0-4 4-4h10q4 0 4 4v10z M3 11h7m4 0h7m-11-1h4v4h-4z', items:[
          page(24, '宝箱与门'), page(25, '宝箱与斥力石'),
          page(26, '宝箱与仪式之床'), page(27, '宝箱与钻石墙')
        ]},
        {name:text('小祭坛', 'Small altars'), topic:text('小祭坛','Small altars'), icon:'M12 3 9 7l3 3 3-3z M5 13h14m-11 0-1 6m9-6 1 6M4 20h16', items:[
          point('Mechanisms/EarthRunes/EarthRunePedestalTundra'),
          point('Mechanisms/EarthRunes/EarthRunePedestalCatacombs'),
          point('Mechanisms/EarthRunes/EarthRunePedestalSwamp'),
          point('Mechanisms/EarthRunes/EarthRunePedestalForest')
        ]},
        {name:text('喷泉', 'Fountains'), topic:text('喷泉','Fountains'), icon:'M3 12h18q-2 5-9 5t-9-5M12 17v4m-4 0h8M5 8q2-7 7 2 5-9 7-2M12 3v7', items:[
          point('Areas/CoastArea/CoastMelodyRuneFountain'),
          point('Areas/DenArea/DenMelodyRuneFountain'),
          point('Areas/CavernArea/CavernMelodyRuneFountain'),
          point('Areas/CliffsArea/CliffsMelodyRuneFountain')
        ]},
        {name:text('结局提示', 'Ending clue'), items:[page(29, '终章谜语')]}
      ]
    },
    {
      summary:text('集齐全部 ' + orbs.length + ' 颗宝珠后，探求者装置会自动激活。接着完成三处探求者谜题，激活三座探寻者祭坛。达成此结局还需集齐八个奖杯。',
        'Collect all ' + orbs.length + ' orbs to activate the Seeker automatically. Then solve the three Seeker puzzles to activate the Seeker altars. This ending also requires all eight trophies.'),
      goals:[
        {name:text('收集宝珠', 'Collect orbs'), topic:text('宝珠','Orbs'), icon:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0 M7 12q0-4 4-5', dial:true, items:orbs.map(orb => point(orb.noteKey))},
        {name:text('激活探寻者祭坛', 'Seeker altars'), topic:text('探寻者祭坛','Seeker altars'), icon:'M2 21h20M5 18h14M7 15h10M9 15V9h6v6M4 15V6m16 9V6M12 2l2 2-2 2-2-2z', items:[
          altar('8920258ee5af413b8e009a26e757f3de', 1),
          path('68b015074e164cc3a7f12c6748c28305', 'Seeker route #1'),
          altar('78cceea5871c46428fe361a8e1d68b2c', 2),
          path('b1255d6f6c48415bab0d0cb0ce021c3c', 'Seeker route #2'),
          altar('a15fc76312be416f92cb4c44de33bfd6', 3)
        ]},
        {name:text('收集八个奖杯','Collect eight trophies'), topic:text('奖杯','Trophies'), icon:'M7 3h10v6a5 5 0 0 1-10 0z M7 5H3v2a5 5 0 0 0 5 5m9-7h4v2a5 5 0 0 1-5 5M12 14v4m-3 0h6l2 3H7z', items:[
          ...trophies.map(marker => point(marker.noteKey)),
          page(30, '遗物'), page(29, '终章谜语'),
          path('cc92091134ea415c802d130ce70b9ec2')
        ]}
      ]
    },
    {
      summary:text('完成三根知识石柱后，前往金色羽毛 #4 所在的位置，解锁最后的知识。点击路径上的编号可查看操作步骤。',
        'Complete all three pillars of knowledge, then go to Golden quill #4 to unlock the final knowledge. Select numbered route markers for instructions.'),
      goals:[
        {name:t('知识石柱'), topic:t('知识石柱'), icon:'M6 3h12v3H6zM8 6v12h8V6M6 18h12v3H6zM12 9l2 3-2 3-2-3z', items:[
          point('Areas/SwampArea/SwampKnowledgeChamberPillar'),
          path('74f3231942094b60baaec748197c79bf'),
          point('Areas/CliffsArea/TundraCliffsKnowledgeChamberPillar'),
          path('d0f4f5903ae44380bf335bf1b928435e'),
          point('Areas/ForestArea/ForestKnowledgeChamberPillar'),
          path('d964bbd56b1b46afa6d4542d59887e12', 'Preparing the flame relay'),
          path('02d85d1f14874a03922f6b656d7aef6b')
        ]},
        {name:text('最后的知识', 'Final knowledge'), items:[
          point('Items/GQ/CollectableGoldenQuill5')
        ]},
        {name:text('金色羽毛', 'Golden quills'), topic:text('金色羽毛', 'Golden quills'),
          icon:'M4 20c4-1 7-4 8-8 1-4 4-7 8-8-1 4-4 7-8 8-4 1-7 4-8 8z M8 16l8-8',
          items:[
            point('Items/GQ/CollectableGoldenQuill'),
            point('Items/GQ/CollectableGoldenQuill2'),
            point('Items/GQ/CollectableGoldenQuill3'),
            point('Items/GQ/CollectableGoldenQuill4'),
            point('Items/GQ/CollectableGoldenQuill5')
          ]}
      ]
    }
  ];

  const dialog = $('endingDialog');
  const topics = endings.flatMap(ending => ending.goals).filter(target => target.topic);
  const warning = $('endingWarning'), mode = $('endingMode'), question = $('endingQuestion');
  let full = false, topic = null;
  const choices = $('endingChoices'), goals = $('endingGoals'), list = $('endingList');
  const published = window.MONOMOON_GUIDES;
  const make = (tag, label) => {
    const node = document.createElement(tag);
    if (label) node.textContent = label;
    return node;
  };
  // CompassOrbSlot.id in compass_lid.tscn matches the collectible ID.
  // [id, x, y] in the 288 × 288 lid, in reading order within each colour.
  const slots = [
    [18,144,42], [1,117,58], [16,171,58], [8,144,74], [0,117,90], [19,171,90], [9,144,106],
    [3,58,117], [17,90,117], [2,42,144], [4,74,144], [7,106,144], [21,58,171], [5,90,171],
    [15,198,117], [14,230,117], [20,182,144], [13,214,144], [12,246,144], [27,198,171], [11,230,171],
    [6,144,182], [26,117,198], [25,171,198], [22,144,214], [23,117,230], [10,171,230], [24,144,246]
  ];
  const picker = $('orbPicker'), dial = $('orbDial'), caption = $('orbCaption');
  const prompt = text('对照游戏里的空槽，点击图中同一位置的宝珠。', 'Click the orb matching your empty slot.');
  const numbers = $('orbNumbers');
  numbers.textContent = text('显示编号', 'Show IDs');
  numbers.onclick = () => numbers.setAttribute('aria-pressed', dial.classList.toggle('numbered'));
  function locate(marker) {
    dialog.close();
    locateListMarker(marker, {exploring:!full});
  }
  for (const [id, x, y] of slots) {
    const orb = orbs.find(marker => marker.id === id);
    if (!orb) continue;
    const button = make('button');
    button.style.left = x / 288 * 100 + '%';
    button.style.top = y / 288 * 100 + '%';
    button.setAttribute('aria-label', markerName(orb) + ' · ' + t(LAYOUT.labels[orb.room.join(',')]) + ' (' + orb.room.join(', ') + ')');
    button.append(make('span', String(id)));
    button.onclick = () => locate(orb);
    button.onpointerenter = button.onfocus = () => { caption.textContent = button.getAttribute('aria-label'); };
    button.onpointerleave = button.onblur = () => { caption.textContent = prompt; };
    dial.append(button);
  }
  function row(title, subtitle, action, partial = false, href = '') {
    const link = make(href ? 'a' : 'button');
    if (href) {
      link.href = Locale.link(href);
      link.onclick = event => {
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        const endingReturn = {current, goal, full, topic:topics.indexOf(topic), scroll:$('endingBody').scrollTop};
        history.replaceState({...history.state, endingReturn}, '');
      };
    }
    const label = make('span', title);
    if (subtitle) label.append(make('small', subtitle));
    const badge = make('span', action + ' ›');
    badge.className = partial ? 'destination partial' : 'destination';
    link.append(label, badge);
    list.append(link);
    return link;
  }
  function addItem(item) {
    if (item.number) {
      const notes = full && field(published['page/' + item.number] || {}, 'analysis').trim();
      row(Locale.page(item.number) + (full ? ' · ' + item.title : ''), '', notes ? t('本页解析') : text('书页原图', 'Illustration'),
        !notes, '../book_pages/index.html#page=' + item.number + (notes ? '&notes=1' : ''));
      return;
    }
    if (item.path) {
      const route = paths.getPath(item.path);
      if (route) {
        const title = english && !route.nameEn && item.fallback ? item.fallback : field(route, 'name');
        row(title, '', text('查看路径', 'Show route')).onclick = () => {
          dialog.close();
          paths.showPath(item.path);
        };
      }
      return;
    }
    const marker = byKey.get(Guide.resolveMarkerKey(item.key));
    if (!marker) {
      const missing = make('div', [item.prefix || item.title, text('点位待补充', 'Location pending')].filter(Boolean).join(' · '));
      missing.className = 'unavailable';
      list.append(missing);
      return;
    }
    const area = t(LAYOUT.labels[marker.room.join(',')]);
    if (!full) {
      const name = item.prefix || (english && item.title && !marker.nameEn ? item.title : markerName(marker));
      row(area, name, text('地图定位','Locate')).onclick = () => locate(marker);
      return;
    }
    const guide = published['marker/' + marker.noteKey] || {};
    const solved = field(guide, 'walkthrough').trim();
    const action = solved ? text('查看攻略', 'Guide') :
      field(guide, 'hint').trim() ? text('仅提示', 'Hint only') : text('仅位置', 'Location only');
    const name = markerName(marker);
    const title = item.prefix ? item.prefix + ' · ' + name : english && item.title && !marker.nameEn ? item.title : name;
    const room = marker.room.join(', ');
    row(title, area + ' (' + room + ')', action, !solved).onclick = () => locate(marker);
  }

  let current = 0, goal = 0, lastScroll = 0;
  function showTopics(selected) {
    topic = selected;
    $('endingBack').hidden = !topic;
    list.classList.toggle('topics', !topic);
    list.replaceChildren();
    picker.hidden = !topic?.dial;
    caption.textContent = prompt;
    if (topic) {
      const pagesOnly = topic.items.every(item => item.number);
      question.textContent = topic.dial ? text('你在找哪颗宝珠？','Which orb are you looking for?')
        : pagesOnly ? text('你在找哪一页的宝箱？','Which page is the chest on?')
        : text('你在找哪个区域的' + topic.topic + '？', topic.topic + ' · Which area?');
      for (const item of topic.items) {
        if (item.key || pagesOnly) addItem(item);
      }
    } else {
      question.textContent = text('你在寻找什么？','What are you looking for?');
      for (const target of topics) {
        const button = make('button', target.topic);
        button.setAttribute('aria-label', target.topic);
        const svg = document.createElementNS('http://www.w3.org/2000/svg','svg');
        svg.setAttribute('viewBox','0 0 24 24');
        svg.setAttribute('aria-hidden','true');
        const shape = document.createElementNS(svg.namespaceURI,'path');
        shape.setAttribute('d',target.icon);
        svg.append(shape);
        button.prepend(svg);
        button.onclick = () => showTopics(target);
        list.append(button);
      }
    }
    $('endingBody').scrollTop = 0;
    if (dialog.open) question.focus({preventScroll:true});
  }
  function selectGoal(index) {
    goal = index;
    Array.from(goals.children).forEach((button, i) => button.setAttribute('aria-pressed', i === goal));
    list.replaceChildren();
    const target = endings[current].goals[goal];
    picker.hidden = !target.dial;
    caption.textContent = prompt;
    target.items.forEach(addItem);
    $('endingBody').scrollTop = 0;
  }
  function selectEnding(index, target = 0) {
    current = index;
    Array.from(choices.children).forEach((button, i) => button.setAttribute('aria-pressed', i === current));
    const ending = endings[current];
    $('endingSummary').textContent = ending.summary;
    goals.replaceChildren();
    ending.goals.forEach(({name}, i) => {
      if (!name) return;
      const button = make('button', name);
      button.onclick = () => selectGoal(i);
      goals.append(button);
    });
    selectGoal(target);
  }
  endings.forEach((ending, i) => {
    const button = make('button', text('结局 ' + (i + 1), 'Ending ' + (i + 1)));
    button.onclick = () => selectEnding(i);
    choices.append(button);
  });
  function renderMode() {
    $('endingTitle').textContent = $('endingToggle').textContent = t(full ? '结局向导' : '探索向导');
    mode.textContent = t(full ? '返回探索向导' : '切换到结局向导');
    mode.setAttribute('aria-haspopup', full ? 'false' : 'dialog');
    choices.hidden = goals.hidden = $('endingSummary').hidden = !full;
    question.hidden = full;
    if (full) {
      $('endingBack').hidden = true;
      list.classList.remove('topics');
      selectEnding(current, goal);
      if (dialog.open) choices.children[current].focus();
    } else showTopics(topic);
  }
  $('endingBack').onclick = () => showTopics(null);
  mode.onclick = () => {
    if (!full) return warning.showModal();
    full = false;
    topic = null;
    renderMode();
  };
  $('endingCancel').onclick = () => warning.close();
  $('endingConfirm').onclick = () => {
    warning.close();
    full = true;
    renderMode();
  };
  function openGuide(scroll) {
    closeLayerMenu();
    renderMode();
    dialog.showModal();
    $('endingBody').scrollTop = scroll;
  }
  // Once a dialog is hidden its scrollTop reads as zero.
  dialog.addEventListener('click', () => { lastScroll = $('endingBody').scrollTop; }, true);
  dialog.addEventListener('cancel', () => { lastScroll = $('endingBody').scrollTop; });
  $('endingToggle').onclick = () => openGuide(lastScroll);
  $('endingClose').onclick = () => dialog.close();
  // Browsers may restore the live dialog or rebuild the entire map on Back.
  addEventListener('pageshow', () => {
    const saved = history.state?.endingReturn;
    if (!saved) return;
    history.replaceState({...history.state, endingReturn:null}, '');
    if (dialog.open || !endings[saved.current]?.goals[saved.goal]) return;
    full = saved.full === true;
    topic = topics[saved.topic] || null;
    current = saved.current;
    goal = saved.goal;
    openGuide(saved.scroll);
  });
}
