(() => {
  function getToken() {
    if (!/^https?:$/.test(location.protocol) || location.hostname !== '127.0.0.1') return Promise.resolve(null);
    return fetch('/api/author', {cache:'no-store'}).then(response => response.ok ? response.json() : {})
      .then(result => result.token).catch(() => null);
  }
  let renewedToken;
  async function post(path, token, data, type) {
    const send = credential => fetch('/api/' + path, {method:'POST', headers:{'Content-Type':type,'X-Guide-Token':credential}, body:data});
    const credential = renewedToken || token;
    let response = await send(credential);
    if (response.status === 403) {
      const current = await getToken();
      if (current && current !== credential) {
        renewedToken = current;
        response = await send(current);
      }
    }
    const result = await response.json();
    if (!response.ok) throw Error(Locale.t(result.error) || Locale.t('发布服务暂不可用'));
    return result;
  }
  const token = getToken();
  function roomEditor({worldToScreen, redraw, setPicking}) {
    const $ = id => document.getElementById(id);
    const text = (zh, en) => Locale.english ? en : zh;
    const key = 'map/independentRooms';
    const base = window.MONOMOON_GUIDES[key] || null;
    const editable = (base || []).filter(room => canMaskRoom(room.join(',')));
    const alwaysVisible = text('初始六间房始终可见。主世界外仅支持 (10, 37) 和 (16, 30)。', 'The six starting rooms stay visible. Only (10, 37) and (16, 30) can be masked outside the main world.');
    const button = document.createElement('button');
    button.id = 'editRoomMasks';
    button.textContent = text('设置独立遮罩', 'Edit room masks') + ' · ' + editable.length;
    button.setAttribute('aria-haspopup', 'dialog');
    $('mapViewTitle').after(button);

    const dialog = document.createElement('dialog');
    dialog.id = 'roomMaskDialog';
    dialog.className = 'guide-dialog';
    dialog.setAttribute('aria-labelledby', 'roomMaskHeading');
    dialog.innerHTML = `
      <h2 id="roomMaskHeading">${text('独立遮罩房间', 'Individual room masks')}</h2>
      <p>${text('查看整个区域时，这些房间仍被遮盖。读者必须点击房间本身才能查看。', 'These rooms stay hidden when their area is revealed. Readers must click each room to reveal it.')}</p>
      <label>${text('原始房间坐标，每行一组。清空并发布可取消全部独立遮罩。', 'Original room coordinates, one pair per line. Publish an empty list to remove all individual masks.')}
        <textarea id="roomMaskCoords" rows="6" placeholder="12, 15&#10;13, 15" spellcheck="false"></textarea>
      </label>
      <div id="roomMaskInfo" class="guide-status" role="status"></div>
      <div class="guide-actions">
        <button id="cancelRoomMasks">${Locale.t('取消')}</button>
        <button id="pickRoomMasks">${text('地图选房', 'Pick on map')}</button>
        <button id="saveRoomMasks">${text('发布设置', 'Publish')}</button>
      </div>`;
    const bar = document.createElement('div');
    bar.id = 'roomMaskBar';
    bar.className = 'panel';
    bar.hidden = true;
    bar.innerHTML = `<span role="status"></span><button>${text('完成选房', 'Done')}</button>`;
    document.body.append(dialog, bar);
    const input = $('roomMaskCoords'), info = $('roomMaskInfo');
    let selected = new Set(), saving = false;
    function parse() {
      const rooms = new Set();
      for (const [i, raw] of input.value.split(/\n/).entries()) {
        if (!raw.trim()) continue;
        const line = raw.normalize('NFKC').trim().replace(/^\((.*)\)$/, '$1');
        const match = /^\s*(-?\d+)\s*,\s*(-?\d+)\s*$/.exec(line);
        const id = match && Number(match[1]) + ',' + Number(match[2]);
        const where = text('第 ' + (i+1) + ' 行', 'Line ' + (i+1)) + ' · ';
        if (!id || !LAYOUT.roomCells[id]) {
          info.textContent = where + text('请填写地图中的房间坐标，例如 12, 15。', 'Enter a valid room, e.g. 12, 15.');
          return null;
        }
        if (!canMaskRoom(id)) {
          info.textContent = where + alwaysVisible;
          return null;
        }
        rooms.add(id);
      }
      info.textContent = text('已选 ' + rooms.size + ' 间', rooms.size + ' selected');
      return rooms;
    }
    function edit(rooms) {
      input.value = rooms.map(room => room.join(', ')).join('\n');
      parse();
      dialog.showModal();
    }
    function coordinates() {
      return Array.from(selected, id => id.split(',').map(Number))
        .sort((a,b) => a[0]-b[0] || a[1]-b[1]);
    }
    function hint(message) {
      bar.firstChild.textContent = message || text('点击房间选中或取消 · 已选 ' + selected.size,
        'Click to toggle · ' + selected.size + ' selected');
    }
    function toggle(room) {
      if (!room) return hint(Locale.t('此处为空白区域，请点击房间内的位置。'));
      const id = room.join(',');
      if (!canMaskRoom(id)) return hint(alwaysVisible);
      if (!selected.delete(id)) selected.add(id);
      hint();
      redraw();
    }
    function draw(ctx) {
      const [rw,rh] = LAYOUT.roomPx;
      ctx.save();
      ctx.fillStyle = '#ffcb5655';
      ctx.strokeStyle = '#ffe392';
      ctx.lineWidth = 2;
      for (const id of selected) {
        const [x,y] = LAYOUT.roomCells[id];
        const a = worldToScreen(x*rw, y*rh), b = worldToScreen((x+1)*rw, (y+1)*rh);
        ctx.fillRect(a.sx,a.sy,b.sx-a.sx,b.sy-a.sy);
        ctx.strokeRect(a.sx,a.sy,b.sx-a.sx,b.sy-a.sy);
      }
      ctx.restore();
    }
    function finish() {
      bar.hidden = true;
      setPicking(false);
      edit(coordinates());
    }
    button.onclick = () => edit(editable);
    input.oninput = parse;
    $('cancelRoomMasks').onclick = () => dialog.close();
    dialog.oncancel = event => { if (saving) event.preventDefault(); };
    $('pickRoomMasks').onclick = () => {
      selected = parse();
      if (!selected) return;
      dialog.close();
      setPicking(true);
      bar.hidden = false;
      hint();
    };
    bar.querySelector('button').onclick = finish;
    $('saveRoomMasks').onclick = async () => {
      selected = parse();
      if (!selected || saving) return;
      saving = true;
      const controls = dialog.querySelectorAll('button,textarea');
      for (const control of controls) control.disabled = true;
      try {
        const value = selected.size ? coordinates() : null;
        await post('room-masks', await token, JSON.stringify({key, base, value}), 'application/json');
        location.reload();
      } catch (error) {
        info.textContent = error.message;
        saving = false;
        for (const control of controls) control.disabled = false;
      }
    };
    return {get picking() { return !bar.hidden; }, get open() { return dialog.open; }, draw, toggle, finish};
  }
  window.GuideAuthor = {token, post, roomEditor};
  token.then(available => {
    const addPoint = document.getElementById('addPoint');
    if (!available || !addPoint) return;
    const download = document.createElement('a');
    download.href = '/api/export';
    download.download = 'monomoon-site.zip';
    download.textContent = Locale.t('导出只读发行版（ZIP）');
    addPoint.after(download);
  });
})();
