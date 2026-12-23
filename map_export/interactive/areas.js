// The starting rooms stay visible, but still belong to the Glade for names and guides.
// Use original room coordinates, independent of the compact map layout.
const roomMaskAreas = {...LAYOUT.labels};
for (let x = 11; x <= 13; x++) {
  for (let y = 13; y <= 14; y++) delete roomMaskAreas[x + ',' + y];
}

// Area names are stable layout keys. Only translate them for display.
function createAreaMasks({overview, worldToScreen, redraw, locate, onChange}) {
  const $ = id => document.getElementById(id);
  const {t, english} = Locale;
  const {roomsW, roomsH, roomPx:[rw, rh], roomCells} = LAYOUT;
  const areas = new Map();
  const grid = Array.from({length:roomsH}, () => []);
  for (const [key, [x, y]] of Object.entries(roomCells)) grid[y][x] = roomMaskAreas[key];

  // Keep disjoint rooms under one confirmation and trace only exterior edges.
  for (let y = 0; y < roomsH; y++) {
    for (let x = 0; x < roomsW; x++) {
      const name = grid[y][x];
      if (!name) continue;
      if (!areas.has(name)) areas.set(name, {runs:[], edges:new Path2D()});
      const {runs, edges} = areas.get(name);
      if (grid[y][x-1] !== name) runs.push({x, y, end:x+1});
      else runs.at(-1).end++;
      const l = x * rw, r = l + rw, top = y * rh, bottom = top + rh;
      if (grid[y-1]?.[x] !== name) { edges.moveTo(l, top); edges.lineTo(r, top); }
      if (grid[y+1]?.[x] !== name) { edges.moveTo(l, bottom); edges.lineTo(r, bottom); }
      if (grid[y][x-1] !== name) { edges.moveTo(l, top); edges.lineTo(l, bottom); }
      if (grid[y][x+1] !== name) { edges.moveTo(r, top); edges.lineTo(r, bottom); }
    }
  }
  // Find space for a label inside the outline, even on a narrow phone.
  for (const [name, {runs}] of areas) {
    for (const run of runs) {
      function spans(row) {
        for (let x = run.x; x < run.end; x++) if (row?.[x] !== name) return false;
        return true;
      }
      run.top = run.y;
      run.bottom = run.y+1;
      while (spans(grid[run.top-1])) run.top--;
      while (spans(grid[run.bottom])) run.bottom++;
    }
  }

  const storageKey = 'monomoon.revealedAreas';
  const revealed = new Set();
  try {
    const saved = JSON.parse(sessionStorage.getItem(storageKey));
    if (Array.isArray(saved)) for (const name of saved) if (areas.has(name)) revealed.add(name);
  } catch {} // Local files and private browsing may have no storage.
  const masked = name => areas.has(name) && !revealed.has(name);
  const dialog = $('areaDialog'), picker = $('areaPicker');
  function updatePicker() {
    const count = revealed.size + '/' + areas.size;
    picker.replaceChildren(new Option(t('查看区域') + ' · ' + count, ''));
    for (const name of areas.keys()) if (masked(name)) picker.add(new Option(t(name), name));
    picker.disabled = revealed.size === areas.size;
    $('maskAll').disabled = !revealed.size;
  }
  function changed(reset = false) {
    try { sessionStorage.setItem(storageKey, JSON.stringify([...revealed])); } catch {}
    updatePicker();
    onChange(reset);
    redraw();
  }
  function reveal(name, proceed, cancel) {
    if (!masked(name)) return proceed?.();
    $('areaTitle').textContent = english ? 'Reveal ' + t(name) + '?' : '查看「' + name + '」？';
    dialog.oncancel = cancel || null;
    $('areaCancel').onclick = () => { dialog.close(); cancel?.(); };
    $('areaConfirm').onclick = () => {
      dialog.close();
      revealed.add(name);
      changed();
      proceed?.();
    };
    dialog.showModal();
  }
  $('maskAll').onclick = () => { revealed.clear(); changed(true); };
  picker.onchange = () => {
    const name = picker.value;
    picker.selectedIndex = 0;
    if (!name) return;
    reveal(name, () => locate(areas.get(name).runs.flatMap(({x, y, end}) =>
      [{x:x*rw, y:y*rh}, {x:end*rw, y:(y+1)*rh}])));
  };
  updatePicker();

  // Blur a tiny copy once. Zooming never increases the detail under the mask,
  // even where canvas filters are unavailable or the full-size tiles arrive late.
  const preview = document.createElement('canvas');
  preview.width = roomsW * 8;
  preview.height = Math.round(roomsH * 8 * rh / rw);
  function preparePreview() {
    const small = preview.cloneNode();
    const source = small.getContext('2d');
    source.imageSmoothingQuality = 'high';
    source.drawImage(overview, 0, 0, small.width, small.height);
    const c = preview.getContext('2d');
    c.filter = 'blur(2px)';
    c.drawImage(small, 0, 0);
    redraw();
  }
  if (overview.complete && overview.naturalWidth) preparePreview();
  else overview.addEventListener('load', preparePreview, {once:true});

  function draw(ctx, scale, dpr, hovered) {
    if (revealed.size === areas.size) return;
    const origin = worldToScreen(0, 0);
    const badges = [], clip = new Path2D(), visible = [];
    // Keep guide lines below the mask while letting revealed marker icons cross its edge.
    const pathClip = new Path2D();
    pathClip.rect(0, 0, innerWidth, innerHeight);
    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.font = '600 12px system-ui, sans-serif';
    ctx.imageSmoothingEnabled = true;
    for (const [name, {runs, edges}] of areas) {
      if (!masked(name)) continue;
      let best = 0, badge, inView = false;
      const text = t(name), width = Math.ceil(ctx.measureText(text).width) + 32;
      for (const {x, y, end, top:rowStart, bottom:rowEnd} of runs) {
        const a = worldToScreen(x*rw, y*rh), b = worldToScreen(end*rw, (y+1)*rh);
        const left = Math.max(0, a.sx), right = Math.min(innerWidth, b.sx);
        const top = Math.max(0, a.sy), bottom = Math.min(innerHeight, b.sy);
        if (right <= left || bottom <= top) continue;
        inView = true;
        // Cover fractional device pixels at room boundaries, including during a flight.
        const px = Math.floor(left*dpr), py = Math.floor(top*dpr);
        clip.rect(px/dpr, py/dpr, (Math.ceil(right*dpr)-px)/dpr, (Math.ceil(bottom*dpr)-py)/dpr);
        // Adjacent holes must share an edge without overlap for the even-odd clip.
        pathClip.rect(left, top, right-left, bottom-top);
        const y1 = Math.max(0, origin.sy + rowStart*rh*scale);
        const y2 = Math.min(innerHeight, origin.sy + rowEnd*rh*scale);
        if (right-left < 22 || y2-y1 < 22) continue;
        const full = right-left >= width+2;
        const score = (right-left)*(y2-y1)*(full ? 2 : 1);
        if (score > best) {
          best = score;
          badge = {x:(left+right)/2, y:(y1+y2)/2, text:full ? text : '', width:full ? width : 20};
        }
      }
      if (inView) visible.push({name, edges, runs});
      if (badge) badges.push(badge);
    }
    if (visible.length) {
      ctx.save();
      ctx.clip(clip);
      ctx.fillStyle = '#222e39';
      ctx.fillRect(0, 0, innerWidth, innerHeight);
      ctx.drawImage(preview, origin.sx, origin.sy, roomsW*rw*scale, roomsH*rh*scale);
      ctx.fillStyle = '#35485b66';
      ctx.fillRect(0, 0, innerWidth, innerHeight);
      ctx.restore();
    }
    ctx.save();
    ctx.translate(origin.sx, origin.sy);
    ctx.scale(scale, scale);
    for (const {name, edges, runs} of visible) {
      if (name === hovered) {
        ctx.fillStyle = '#71baa55c';
        for (const {x,y,end} of runs) ctx.fillRect(x*rw, y*rh, (end-x)*rw, rh);
      }
      ctx.strokeStyle = name === hovered ? '#ade5cf' : '#acbfcb80';
      ctx.lineWidth = (name === hovered ? 2 : 1) / scale;
      ctx.stroke(edges);
    }
    ctx.restore();
    ctx.textBaseline = 'middle';
    for (const {x, y, text, width} of badges) {
      const left = Math.round(x-width/2);
      ctx.fillStyle = '#0e1721de';
      ctx.beginPath(); ctx.roundRect(left, y-10, width, 20, 6); ctx.fill();
      const lock = left + (text ? 12 : 10);
      ctx.strokeStyle = ctx.fillStyle = '#f1dfba';
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(lock, y-2, 3, Math.PI, 2*Math.PI); ctx.stroke();
      ctx.fillRect(lock-4.5, y-2, 9, 7);
      if (text) ctx.fillText(text, left+23, y);
    }
    ctx.restore();
    return visible.length ? pathClip : null;
  }
  return {masked, reveal, draw, get remaining() { return areas.size - revealed.size; }};
}
