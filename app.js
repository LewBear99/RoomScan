'use strict';

const $ = id => document.getElementById(id);
const make = (tag, cls, text) => {
  const el = document.createElement(tag);
  if (cls) el.className = cls;
  if (text !== undefined) el.textContent = text;
  return el;
};
const clamp = (n, low, high) => Math.max(low, Math.min(high,n));

// Paths use a common 24 × 24 viewBox. User text is always inserted as text.
const paths = {
  user:'M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM4 21v-2a5 5 0 0 1 5-5h6a5 5 0 0 1 5 5v2',
  edit:'m15 5 4 4m-16 12 5-1 13-13q1-1 0-2l-2-2q-1-1-2 0L4 16z',
  scan:'M8 3H5a2 2 0 0 0-2 2v3m13-5h3a2 2 0 0 1 2 2v3M3 16v3a2 2 0 0 0 2 2h3m13-5v3a2 2 0 0 1-2 2h-3M2 12h20',
  box:'m12 2 9 5v10l-9 5-9-5V7zM3 7l9 5 9-5m-9 5v10M7.5 4.5l9 5',
  help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3.1 3.1 0 1 1 5.2 2.3C13 12.3 12 12.5 12 14m0 3h.01',
  camera:'M3 7h3.5l1.8-3h7.4l1.8 3H21a1.5 1.5 0 0 1 1.5 1.5v10A1.5 1.5 0 0 1 21 20H3a1.5 1.5 0 0 1-1.5-1.5v-10A1.5 1.5 0 0 1 3 7zM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
  image:'M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2M3 17l5-5 4 4 5-6 4 4M10 8a1.5 1.5 0 1 1-3 0 1.5 1.5 0 1 1 3 0',
  photo:'M14 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-8M3 17l5-5 4 4 4-4 5 5M10 8a1.5 1.5 0 1 1-3 0 1.5 1.5 0 1 1 3 0M19 2v6m-3-3h6',
  eye:'M2 12q4-7 10-7t10 7q-4 7-10 7T2 12M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  hidden:'m3 3 18 18M9 5.5A9 9 0 0 1 12 5q6 0 10 7-1.3 2.1-3 3.7M6 6.5Q3.5 9 2 12q4 7 10 7 3 0 5-1.5M10 10a3 3 0 0 0 4 4',
  expand:'M8 4H4v4m12-4h4v4M4 16v4h4m12-4v4h-4',
  collapse:'M4 8h4V4m8 0v4h4M8 20v-4H4m16 0h-4v4',
  plus:'M5 12h14M12 5v14',x:'m6 6 12 12M6 18 18 6',check:'m5 12 4.5 4.5L19 7',
  sort:'M8 20V4L4 8m4-4 4 4m4-4v16l-4-4m4 4 4-4',
  shield:'M12 2q4 3 9 3v6q0 7-9 11-9-4-9-11V5q5 0 9-3Zm-4 10 2.8 2.8L16 9.5',
  search:'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0m-2 5.5 5 5',
  crop:'M6 2v14q0 2 2 2h14M2 6h14q2 0 2 2v14',
  trash:'M3 6h18M9 6V3h6v3M5 6l1.5 15h11L19 6m-9 4v7m4-7v7',
  sofa:'M4 11V7a3 3 0 0 1 3-3h10a3 3 0 0 1 3 3v4M6 20v-2m12 2v-2M6 14h12v-2a2 2 0 1 1 4 0v4a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-4a2 2 0 1 1 4 0zM12 4v10',
  chair:'M6 10V7q0-4 4-4h4q4 0 4 4v3M8 15h8v-3a2.5 2.5 0 1 1 5 0v4a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3v-4a2.5 2.5 0 1 1 5 0zM6 21v-2m12 2v-2',
  table:'M2 9c0-4 20-4 20 0S2 13 2 9ZM6 12l-1 7m13-7 1 7M12 12v5',
  lamp:'M5 12 8 3h8l3 9zM12 12v9m-5 0h10M16 12v3',
  plant:'M7 15h10l-1.5 6h-7zM12 15v-4M12 12C5 12 4 9 4 5q8 0 8 7Zm0-2q0-7 8-8 0 8-8 8Z',
  stop:'M6 5h12q1 0 1 1v12q0 1-1 1H6q-1 0-1-1V6q0-1 1-1Z',
  pause:'M8 5v14M16 5v14', back:'M20 12H4m6-6-6 6 6 6',
  book:'M5 18V5a2 2 0 0 1 2-2h12v18H7a2 2 0 0 1 0-4h12M9 3v14',
  cup:'M3 5h14v8a6 6 0 0 1-6 6H9a6 6 0 0 1-6-6zM17 7h2a3 3 0 0 1 0 6h-2M3 21h15',
  clock:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2',
  mouse:'M5 9a7 7 0 1 1 14 0v6a7 7 0 1 1-14 0zM12 6v4',
  bowl:'M2 9h20c0 5-4 10-10 10S2 14 2 9ZM9 20h6',
  backpack:'M9 5a3 3 0 1 1 6 0M5 11a7 7 0 1 1 14 0v8q0 2-2 2H7q-2 0-2-2zM8 21v-7h8v7M10 9h4',
  tv:'M2 4h20v14H2zM8 21h8',laptop:'M4 16V5h16v11M2 19l2-3h16l2 3z'
};
function icon(name) {
  const el = document.createElementNS('http://www.w3.org/2000/svg','svg');
  const path = document.createElementNS(el.namespaceURI,'path');
  el.setAttribute('class','icon');
  el.setAttribute('viewBox','0 0 24 24');
  el.setAttribute('aria-hidden','true');
  path.setAttribute('d', paths[name] || paths.box);
  el.append(path);
  return el;
}
document.querySelectorAll('[data-icon]').forEach(el => el.replaceWith(icon(el.dataset.icon)));
function tooltip(el,text) {
  el.title = text;
  el.setAttribute('aria-label',text);
}
function notify(text) {
  $('toast').textContent = text;
  $('toast').hidden = false;
  clearTimeout(notify.timer);
  notify.timer = setTimeout(() => $('toast').hidden = true,2600);
}
function message(text = '') {
  $('message').hidden = !text;
  $('message').textContent = text;
}

// All bounding boxes use fractions of the source image, never screen pixels.
const sampleItems = [
  ['Sofa','Furniture','sofa',[.172,.421,.547,.264],[.421,.535],.025],
  ['Armchair','Furniture','chair',[.717,.432,.283,.42],[.869,.591]],
  ['Coffee table','Furniture','table',[.244,.59,.401,.23],[.493,.662,'below'],.105],
  ['Floor lamp','Lighting','lamp',[.098,.18,.127,.503],[.164,.27],.04],
  ['Potted plant','Plants','plant',[.657,.035,.343,.595],[.778,.277],.25]
].map(([name,category,glyph,box,anchor,focus],i) => ({
  name,category,glyph,box,anchor,focus,key:'sample-'+i,source:'sample'
}));
const categories = {
  Furniture:'bed|couch|chair|dining table|bench',
  Lighting:'',Plants:'potted plant',
  Electronics:'tv|laptop|remote|keyboard|mouse|cell phone',
  Appliances:'microwave|oven|toaster|refrigerator|hair drier',
  Kitchen:'sink|bottle|fork|knife|spoon|bowl|cup|wine glass',
  Decor:'vase|clock',
  'Books & stationery':'book|scissors',Toys:'teddy bear',
  'Personal items':'backpack|suitcase|handbag|tie|umbrella|toothbrush',
  'Sports & hobbies':'sports ball|bicycle|skateboard|skis|tennis racket|surfboard|baseball bat|baseball glove|frisbee|snowboard|kite',
  Other:''
};
for (const category of Object.keys(categories)) $('category').add(new Option(category));
const glyphs = {clock:'clock',mouse:'mouse',book:'book',cup:'cup',bowl:'bowl',backpack:'backpack',couch:'sofa',chair:'chair','dining table':'table','potted plant':'plant',tv:'tv',laptop:'laptop'};
const names = {'dining table':'Table',couch:'Sofa',tv:'TV','cell phone':'Mobile phone'};
const photo = $('photo'), sample = $('sample'), video = $('video'), stage = $('stage');
const canvas = () => document.createElement('canvas');
const state = {
  mode:'sample', items:sampleItems, records:[], hidden:false, sorted:false,
  job:0, nextId:0, latest:null, stream:null, opening:false, loading:false, failed:false
};
function dimensions(src) {
  return [src.videoWidth || src.naturalWidth || src.width,src.videoHeight || src.naturalHeight || src.height];
}
function copyTo(src, dest, limit) {
  const [w,h] = dimensions(src);
  const scale = Math.min(limit/Math.max(w,h),1);
  const width = Math.max(1,Math.round(w*scale)),height = Math.max(1,Math.round(h*scale));
  if (dest.width !== width || dest.height !== height) { dest.width = width;dest.height = height; }
  else dest.getContext('2d').clearRect(0,0,width,height);
  dest.getContext('2d').drawImage(src,0,0,dest.width,dest.height);
  return dest;
}
function crop(src,box,thumb=false,focus=.5) {
  const [w,h] = dimensions(src);
  let [x,y,bw,bh] = [box[0]*w,box[1]*h,box[2]*w,box[3]*h];
  if (thumb) {
    const size = Math.min(bw,bh);
    x += (bw-size)*focus;
    y += (bh-size)*focus;
    bw = bh = size;
  }
  const output = canvas();
  const scale = Math.min(1,(thumb ? 148 : 1080)/Math.max(bw,bh));
  output.width = Math.max(1,Math.round(bw*scale));
  output.height = Math.max(1,Math.round(bh*scale));
  const ctx = output.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0,0,output.width,output.height);
  ctx.drawImage(src,x,y,bw,bh,0,0,output.width,output.height);
  return output.toDataURL('image/jpeg',thumb ? .82 : .9);
}
function source() {
  return state.mode === 'sample' ? sample : state.mode === 'live' ? state.latest || video : photo;
}
function fittedSize() {
  const media = state.mode === 'live' ? video : source();
  const [w,h] = dimensions(media);
  if (!w || !h) return;
  stage.style.setProperty('--mobile-ratio',w/h);
  const scale = Math.min(stage.clientWidth/w,stage.clientHeight/h);
  $('frame').style.width = w*scale + 'px';
  $('frame').style.height = h*scale + 'px';
  layoutTags();
}
new ResizeObserver(fittedSize).observe(stage);
video.addEventListener('resize',() => { if (state.mode === 'live') fittedSize(); });

const nodes = new Map();
function highlight(key,enabled) {
  const pair = nodes.get(key);
  if (!pair) return;
  pair.target.classList.toggle('selected',enabled);
  pair.row.classList.toggle('selected',enabled);
}
function makePair(item) {
  const target = make('div','target'), tag = make('button','tag');
  const bounds = make('div','bounds'), pin = make('span','pin'), thread = make('span','thread');
  target.append(bounds,thread,pin,tag);
  const row = make('button','item-row'), img = make('img');
  const desc = make('span','desc'), small = make('small'), action = make('span','circle row-action');
  img.alt = '';
  desc.append(make('strong','',item.name),small);
  row.append(img,desc,action);
  for (const el of [tag,row]) {
    el.addEventListener('click',() => choose(item.key));
    el.addEventListener('pointerenter',e => { if (e.pointerType === 'mouse') highlight(item.key,true); });
    el.addEventListener('pointerleave',() => highlight(item.key,false));
    el.addEventListener('focus',() => highlight(item.key,true));
    el.addEventListener('blur',() => highlight(item.key,false));
  }
  $('labels').append(target);
  $('detections').append(row);
  return {target,tag,bounds,pin,thread,row,img,small,action};
}
function renderItems() {
  $('count').textContent = state.items.length;
  $('sort').disabled = state.items.length < 2;
  $('labels').classList.toggle('sample',state.mode === 'sample');
  $('labels').hidden = state.hidden;
  for (const [key,pair] of nodes) {
    if (state.items.some(i => i.key === key)) continue;
    pair.target.remove();
    pair.row.remove();
    nodes.delete(key);
  }
  const list = $('detections');
  if (!state.items.length) {
    const blank = make('div','blank');
    const title = state.loading ? 'Scanning…' : state.failed ? 'Detection unavailable' : 'No items found';
    const hint = state.loading ? 'Loading the detector on this device.' :
      state.mode === 'live' && !state.failed ? 'Hold still or move closer to an item.' : 'Choose Add manually to mark an item.';
    blank.append(state.loading ? make('div','spin') : icon('scan'),make('strong','',title),hint);
    list.replaceChildren(blank);
    return;
  }
  list.querySelector('.blank')?.remove();
  const items = [...state.items];
  if (state.sorted) items.sort((a,b) => a.name.localeCompare(b.name));
  items.forEach((item,index) => {
    const key = item.key;
    if (!nodes.has(key)) nodes.set(key,makePair(item));
    const p = nodes.get(key);
    const saved = state.records.some(r => r.key === key);
    if (saved !== p.saved) {
      p.tag.replaceChildren(icon(saved ? 'check' : item.glyph),item.name);
      p.action.replaceChildren(icon(saved ? 'check' : 'plus'));
      p.action.classList.toggle('saved',saved);
      p.saved = saved;
      const label = (saved ? 'Edit saved ' : 'Review ') + item.name;
      for (const el of [p.tag,p.row]) el.setAttribute('aria-label',label);
    }
    p.small.textContent = item.category + (item.score ? ' · ' + Math.round(item.score*100) + '%' : '');
    if (!p.thumbAt || p.thumbBox !== item.box && (state.mode !== 'live' || state.redrawThumbs || Date.now()-p.thumbAt>600)) {
      p.img.src = crop(source(),item.box,true,item.focus ?? (item.glyph==='table' ? .16 : .5));
      p.thumbBox = item.box;
      p.thumbAt = Date.now();
    }
    if (list.children[index] !== p.row) list.insertBefore(p.row,list.children[index] || null);
    const [x,y,w,h] = item.box;
    Object.assign(p.bounds.style,{left:x*100+'%',top:y*100+'%',width:w*100+'%',height:h*100+'%'});
  });
  layoutTags();
}
// Try several label positions around each object, preserving the anchor point.
// Dense clusters fall back to an accessible dot plus the full entry in the list.
function layoutTags() {
  if (state.hidden || !state.items.length) return;
  const frame = $('frame').getBoundingClientRect();
  const W = frame.width,H = frame.height;
  if (!W || !H) return;
  const used = [];
  for (const el of [$('sourceBadge'),document.querySelector('.tools'),$('stageActions')]) {
    if (el.hidden) continue;
    const r = el.getBoundingClientRect();
    used.push([r.left-frame.left,r.top-frame.top,r.width,r.height]);
  }
  const mobile = W < 520;
  const distance = mobile ? 15 : Math.min(44,H*.069);
  const visible = state.items.filter(item => nodes.has(item.key));
  visible.forEach(item => nodes.get(item.key).tag.classList.remove('is-pin'));
  const sizes = visible.map(item => {
    const tag = nodes.get(item.key).tag;
    return [tag.offsetWidth,tag.offsetHeight];
  });
  visible.forEach((item,idx) => {
    const {pin,tag,thread} = nodes.get(item.key);
    const [x,y,w,h] = item.box;
    const [ax,ay,side] = item.anchor || [x+w/2,y+h/2];
    const px = ax*W, py = ay*H;
    const [tw,th] = sizes[idx];
    const top = py-th-distance, bottom = py+distance;
    const candidates = [[px-tw/2,top],[px-tw/2,bottom]];
    if (item.source === 'sample' && item.glyph === 'plant' && W < 615) {
      candidates.unshift([px-distance-tw,py-th/2-6],[px-distance-tw,py-th-6]);
    }
    if (side === 'below') candidates.reverse();
    candidates.push([px+distance,py-th/2],[px-distance-tw,py-th/2]);
    let placed = false;
    for (const [rawLeft,ty] of candidates) {
      const tx = clamp(rawLeft,5,W-tw-5);
      if (ty < 5 || ty+th > H-5 || tw > W-10) continue;
      if (used.some(([l,t,a,b])=>tx+tw>l-4 && tx<l+a+4 && ty+th>t-4 && ty<t+b+4)) continue;
      const dx = clamp(px,tx+9,tx+tw-9)-px;
      const dy = clamp(py,ty+5,ty+th-5)-py;
      if (Math.hypot(dx,dy) < 9) continue;
      used.push([tx,ty,tw,th],[px-8,py-8,16,16]);
      Object.assign(tag.style,{left:tx+'px',top:ty+'px'});
      Object.assign(pin.style,{left:px+'px',top:py+'px'});
      Object.assign(thread.style,{left:px+'px',top:py-1+'px',width:Math.hypot(dx,dy)+'px',transform:'rotate('+Math.atan2(dy,dx)+'rad)'});
      placed = true;
      break;
    }
    pin.hidden = thread.hidden = !placed;
    if (!placed) {
      tag.classList.add('is-pin');
      tag.style.left = clamp(px-9,1,W-19)+'px';
      tag.style.top = clamp(py-9,1,H-19)+'px';
    }
  });
}
$('sort').onclick = () => {
  state.sorted = !state.sorted;
  $('sort').setAttribute('aria-pressed',state.sorted);
  tooltip($('sort'),state.sorted ? 'Restore scan order' : 'Sort by name');
  renderItems();
};
$('toggleLabels').onclick = () => {
  state.hidden = !state.hidden;
  $('toggleLabels').replaceChildren(icon(state.hidden ? 'hidden' : 'eye'));
  tooltip($('toggleLabels'),state.hidden ? 'Show labels' : 'Hide labels');
  renderItems();
};
function expand(on) {
  document.body.classList.toggle('expanded',on);
  $('expand').replaceChildren(icon(on ? 'collapse' : 'expand'));
  tooltip($('expand'),on ? 'Exit expanded view' : 'Expand view');
  for (const el of [document.querySelector('header'),document.querySelector('#scanner .heading'),$('results')]) el.inert = on;
  fittedSize();
}
$('expand').onclick = () => expand(!document.body.classList.contains('expanded'));
document.addEventListener('keydown',event => {
  if (event.key === 'Escape' && !document.querySelector('dialog[open]') && document.body.classList.contains('expanded')) expand(false);
});

// Load scripts and weights from the site's own directory only when requested.
let modelPromise;
function script(file) {
  return new Promise((resolve,reject) => {
    const s = make('script');
    s.src = 'vendor/'+file;
    s.onload = resolve;
    s.onerror = () => { s.remove();reject(new Error('Cannot load '+file)); };
    document.head.append(s);
  });
}
async function detector() {
  if (!modelPromise) {
    modelPromise = (async () => {
      // Give the bundled generator runtime a binding so it never needs eval under CSP.
      if (!("regeneratorRuntime" in window)) window.regeneratorRuntime = undefined;
      if (!window.tf) await script('tf.min.js');
      if (!window.cocoSsd) await script('coco-ssd.min.js');
      await tf.ready();
      const options = {base:'lite_mobilenet_v2',modelUrl:new URL('vendor/model/model.json',document.baseURI).href};
      try { return await cocoSsd.load(options); }
      catch (error) {
        if (tf.getBackend() !== 'webgl') throw error;
        await tf.setBackend('cpu');
        return cocoSsd.load(options);
      }
    })().catch(error => { modelPromise = null;throw error; });
  }
  return modelPromise;
}
const uid = () => Date.now().toString(36)+'-'+crypto.getRandomValues(new Uint32Array(2)).join('-');
function interpret(predictions) {
  const prev = [...state.items],items = [];
  for (const {label,score,box} of predictions) {
    const name = names[label] || label[0].toUpperCase()+label.slice(1);
    const category = Object.keys(categories).find(k=>categories[k].split('|').includes(label)) || 'Other';
    // Retain the closest matching label, even if the order of predictions changes.
    let match = -1,best = .28;
    prev.forEach((item,i) => {
      if (item.name !== name) return;
      const ratio = RoomDetection.iou(item.box,box);
      if (ratio>best) { best=ratio;match=i; }
    });
    const earlier = match === -1 ? null : prev.splice(match,1)[0];
    items.push({
      key:earlier?.key || uid(),name,category,glyph:glyphs[label] || 'box',score,box,
      source:state.mode === 'photo' ? 'photo' : 'camera',order:earlier?.order ?? state.nextId++
    });
  }
  return items.sort((a,b)=>a.order-b.order);
}
function scanStatus(text) {
  const live = state.mode==='live';
  const normal = live?'Live camera':state.mode==='photo'?'Your photo':'Paused';
  const label = text || normal;
  if ($('sourceBadge').textContent === label) return;
  $('sourceBadge').replaceChildren(live ? make('span','live-dot') : icon(text?'scan':state.mode==='photo'?'image':'pause'),label);
  layoutTags();
}
const delay = ms => new Promise(resolve=>setTimeout(resolve,ms));
async function scan(job) {
  const live = state.mode === 'live';
  const current = () => job === state.job;
  const moved = RoomDetection.motionSensor();
  let back = canvas(),checkedAt = 0;
  const update = (snapshot,predictions,redrawThumbs=true) => {
    if (live && state.latest !== snapshot) {
      back = state.latest || canvas();
      state.latest = snapshot;
    }
    state.items = interpret(predictions);
    state.loading = false;
    state.redrawThumbs = redrawThumbs;
    renderItems();
    state.redrawThumbs = false;
  };
  try {
    scanStatus('Starting scan…');
    const model = await detector();
    const read = RoomDetection.frameReader(model);
    while (current()) {
      if (live && video.readyState < 2) { await delay(100);continue; }
      const snapshot = live ? copyTo(video,back,1920) : photo;
      const steady = live && !moved(video,true);
      const start = performance.now();
      const candidates = await read(snapshot,0);
      if (!current()) return;
      const duration = performance.now()-start;

      // Phones can scan at very different speeds. Avoid six CPU calls in a row
      // during a pan. Freeze & refine always runs the full scan on a still frame.
      const slow = live && (tf.getBackend()==='cpu' || duration>230);
      if (live && (!steady || slow)) {
        scanStatus(slow ? 'Live · Quick scan' : 'Live · Hold still');
        update(snapshot,RoomDetection.merge(candidates,true),false);
        await delay(slow?260:115);
        continue;
      }
      if (!live) update(snapshot,RoomDetection.merge(candidates,true));

      let interrupted = false;
      for (let pass=1;pass<RoomDetection.passes;pass++) {
        if (!current()) return;
        if (live && (video.readyState<2 || moved(video))) { interrupted=true;break; }
        if (!live || !checkedAt) scanStatus(live?'Live · Refining…':'Refining '+pass+' of '+(RoomDetection.passes-1));
        // Yield between views so controls remain responsive during CPU inference.
        await delay(0);
        if (!current()) return;
        candidates.push(...await read(snapshot,pass));
      }
      if (!current()) return;
      if (interrupted || (live && (video.readyState<2 || moved(video)))) {
        scanStatus('Live · Hold still');
        checkedAt = 0;
        continue;
      }
      scanStatus(live?'Live · Refined':'');
      update(snapshot,RoomDetection.merge(candidates));
      if (!live) return;

      // While the camera is still, check motion cheaply rather than repeating
      // every inference. Cap the hold so small changes are also picked up.
      checkedAt = performance.now();
      do {
        await delay(95);
        if (!current()) return;
        if (video.readyState<2 || moved(video)) { checkedAt=0;break; }
      } while (performance.now()-checkedAt < 1700);
    }
  } catch (error) {
    if (!current()) return;
    console.warn('Detector unavailable',error);
    state.loading = false;
    state.failed = true;
    scanStatus('');
    message('The detector couldn’t finish. Check your connection and reload, or choose Add manually to crop an item.');
    renderItems();
  }
}
function stopTracks(stream) {
  stream?.getTracks().forEach(t=>t.stop());
}
function cancelSource() {
  state.job++;
  state.opening = false;
  stopTracks(state.stream);
  state.stream = null;
  video.srcObject = null;
  state.latest = null;
  state.loading = state.failed = false;
}
function showMode(mode) {
  state.mode = mode;
  const live = mode === 'live', demo = mode === 'sample', paused = mode === 'paused';
  const camera = $('cameraButton'),actions = $('stageActions');
  sample.hidden = !demo;
  video.hidden = !live;
  photo.hidden = demo || live;
  camera.replaceChildren(icon(live?'stop':'camera'),live?'Stop camera':paused?'Resume camera':'Start camera');
  $('sourceBadge').replaceChildren(live ? make('span','live-dot') : icon(paused?'pause':'image'),
    live?'Live camera':demo?'Sample room':paused?'Paused':'Your photo');
  actions.replaceChildren();
  actions.hidden = demo;
  function action(glyph,text,handler) {
    const btn = make('button','glass');
    btn.append(icon(glyph),text);
    btn.onclick = handler;
    actions.append(btn);
  }
  if (live) action('scan','Freeze & refine',() => freeze(true));
  else {
    if (paused) action('camera','Resume',startCamera);
    action('back','Sample room',resetSample);
  }
  if (state.hidden) {
    state.hidden = false;
    $('toggleLabels').replaceChildren(icon('eye'));
    tooltip($('toggleLabels'),'Hide labels');
  }
  fittedSize();
  renderItems();
}
function resetSample() {
  cancelSource();
  message();
  photo.width = photo.height = 1;
  state.items = sampleItems;
  showMode('sample');
}
function freeze(refine=false) {
  if (state.mode !== 'live') return;
  if (!state.latest && video.readyState < 2) { resetSample();return; }
  copyTo(refine && video.readyState>=2 ? video : source(),photo,1920);
  const needsScan = refine || (!state.latest && !state.failed);
  if (refine) state.items = [];
  cancelSource();
  state.loading = needsScan;
  showMode('paused');
  if (needsScan) scan(state.job);
}
function cameraError(err) {
  const reasons = {
    NotAllowedError:'Camera access was denied. Allow camera access in your browser settings or use Upload photo.',
    NotFoundError:'No camera found. You can still use Upload photo.',
    NotReadableError:'The camera may be busy. Close other camera apps or use Upload photo.'
  };
  return reasons[err.name] || 'The camera couldn’t start. Try again or use Upload photo.';
}
async function startCamera() {
  if (state.opening || state.mode === 'live') {
    resetSample();
    return;
  }
  if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
    message('Camera access needs HTTPS or localhost and a supported browser. You can use Upload photo instead.');
    return;
  }
  cancelSource();
  const job = state.job;
  message();
  state.opening = true;
  $('cameraButton').replaceChildren(icon('x'),'Cancel camera');
  let stream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      audio:false,video:{facingMode:{ideal:'environment'},width:{ideal:1920},height:{ideal:1440}}
    });
    if (state.job !== job) { stopTracks(stream);return; }
    state.stream = stream;
    video.srcObject = stream;
    video.muted = true;
    video.hidden = false;
    await video.play();
    if (state.job !== job) return;
    stream.getVideoTracks()[0].onended = () => {
      if (state.job === job) {
        resetSample();
        message('The camera disconnected. Start the camera again or choose a photo.');
      }
    };
    state.opening = false;
    state.loading = true;
    state.items = [];
    photo.width = photo.height = 1;
    showMode('live');
    scan(job);
  } catch (err) {
    if (state.job !== job) return;
    cancelSource();
    showMode(state.mode);
    message(cameraError(err));
  }
}
$('cameraButton').onclick = startCamera;
$('uploadButton').onclick = () => {
  if (state.mode === 'live') freeze();
  else if (state.opening) resetSample();
  $('photoInput').click();
};
let photoSequence = 0;
$('photoInput').onchange = async event => {
  const file = event.target.files[0];
  if (!file) return;
  event.target.value = '';
  if (file.size > 32*1024*1024 || !file.type.startsWith('image/') || file.type.includes('svg')) {
    message('Choose a photo under 32 MB in a format such as JPEG, PNG or WebP.');
    return;
  }
  const ticket = state.job, sequence = ++photoSequence;
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    if (ticket !== state.job || sequence !== photoSequence || $('scanner').hidden || document.querySelector('dialog[open]')) return;
    cancelSource();
    scanPhoto(img);
  } catch {
    if (ticket === state.job && sequence === photoSequence) message('This image couldn’t be read. Try a JPEG, PNG or WebP photo.');
  } finally { URL.revokeObjectURL(url); }
};
function scanPhoto(img) {
  copyTo(img,photo,2048);
  message();
  state.loading = true;
  state.items = [];
  showMode('photo');
  scan(state.job);
}
$('tryScan').onclick = async () => {
  $('guide').close();
  if ($('scanner').hidden) { history.pushState(null,'','#scanner');navigate(); }
  const ticket = state.job,sequence = ++photoSequence;
  const img = new Image();
  img.src = 'assets/office.jpg';
  try {
    await img.decode();
    if (ticket!==state.job || sequence!==photoSequence || $('scanner').hidden || document.querySelector('dialog[open]')) return;
    cancelSource();
    scanPhoto(img);
    if (window.innerWidth<741) stage.scrollIntoView({block:'center'});
  } catch { message('The example photo couldn’t load. Try Upload photo.'); }
};
function leaveCamera() {
  if (state.mode === 'live') freeze();
  else if (state.opening) resetSample();
}
document.addEventListener('visibilitychange',() => { if (document.hidden) leaveCamera(); });
window.addEventListener('pagehide',leaveCamera);

// Remember one active inventory in this tab. Reads are scoped to that profile.
let refreshId = 0;
const connection = inventoryDB.open();
async function refresh() {
  const request = ++refreshId;
  try {
    await connection;
    const next = await inventoryDB.read(state.profile?.id);
    if (request !== refreshId || !inventoryDB.isCurrent(next.revision)) return;
    if (state.profile && state.profile.id !== next.profile.id) {
      for (const dialog of document.querySelectorAll('dialog[open]')) dialog.close();
      state.records=[];
      $('inventoryGrid').replaceChildren();
      $('recentItems').replaceChildren();
      $('query').value = $('filter').value = '';
      $('profileTab').replaceChildren(icon('user'),'Profile');
      resetSample();
    }
    Object.assign(state,next);
    scheduleSessionRefresh(next.sessionExpiry);
    $('storageWarning').hidden = true;
  } catch (error) {
    $('storageWarning').textContent = error?.message?.startsWith('Close older') ? error.message :
      'Local storage is unavailable. Allow site data and reload to save or view items.';
    $('storageWarning').hidden = false;
    return;
  }
  $('total').textContent = state.records.length;
  $('total').hidden = !state.records.length;
  $('profileTab').title = 'Profile · '+state.profile.name;
  if (state.profiles.length>1 || inventoryDB.isLinked(state.profile.id)) {
    const mark = avatar(make('span','avatar'),state.profile);
    $('profileTab').replaceChildren(mark,'Profile');
  }
  if (!$('inventory').hidden) renderInventory();
  if (!$('profile').hidden) renderProfile();
  if (!$('scanner').hidden && (state.mode !== 'sample' || sample.naturalWidth)) renderItems();
}
let sessionRefreshTimer;
function scheduleSessionRefresh(expiry) {
  clearTimeout(sessionRefreshTimer);
  if (expiry) sessionRefreshTimer=setTimeout(()=>refresh(),Math.min(2147483647,Math.max(0,expiry-Date.now()+10)));
}
const ready = refresh();
window.addEventListener('focus',() => { if (state.profile && !authPending) refresh(); });
window.addEventListener('storage',event=>{ if (event.key==='roomscan-session-changed' && !authPending) refresh(); });
window.addEventListener('pageshow',event=>{ if (event.persisted && !authPending) refresh(); });

const valueFormatter = new Intl.NumberFormat('en-CA',{style:'currency',currency:'CAD'});
function itemCard(item) {
  const card = make('button','inventory-card'),img = make('img'),desc = make('span','desc');
  img.loading = 'lazy';
  img.src = item.image;
  img.alt = '';
  desc.append(make('strong','',item.name),make('small','',[item.category,item.brand].filter(Boolean).join(' · ')));
  if (Number.isSafeInteger(item.estimatedValueCents) && item.estimatedValueCents >= 0) {
    desc.append(make('span','item-value',valueFormatter.format(item.estimatedValueCents/100)+' CAD'));
  }
  card.append(img,desc);
  card.onclick = () => openItem(item,false);
  return card;
}
function avatar(el,profile) {
  el.dataset.tone = profile.tone;
  el.textContent = profile.name.trim().split(/\s+/).slice(0,2)
    .map(part=>Array.from(part)[0]).join('').toUpperCase() || '?';
  el.setAttribute('aria-hidden','true');
  return el;
}
function renderProfile() {
  if (!state.profile) return;
  const {profile,profiles,records} = state;
  renderAccount();
  avatar($('profileAvatar'),profile);
  $('currentName').textContent = profile.name;
  $('profileStats').textContent = records.length + (records.length===1?' saved item':' saved items');
  $('profileList').replaceChildren(...profiles.map(p=>{
    const btn = make('button','profile-choice');
    const active = p.id === profile.id;
    btn.setAttribute('aria-pressed',active);
    btn.append(avatar(make('span','avatar'),p),make('span','',p.name));
    if (active) btn.append(icon('check'));
    btn.onclick = async () => {
      if (active) return;
      try { await selectProfile(p);notify('Switched to '+p.name); }
      catch { notify('Couldn’t switch profiles. Try again.'); }
    };
    return btn;
  }));
  $('recentItems').replaceChildren(...records.slice(0,6).map(itemCard));
  $('noRecent').hidden = records.length !== 0;
}
async function selectProfile(profile,save=false) {
  ++refreshId;
  await inventoryDB.select(profile,save);
  if (state.profile?.id !== profile.id) {
    // Never carry a previous user's unsaved photo or search into another profile.
    state.records = [];
    $('inventoryGrid').replaceChildren();
    $('query').value = $('filter').value = '';
    resetSample();
  }
  ++refreshId;
  state.profile = profile;
  await refresh();
}

let previousLocal = null;
let authPending = false;
function loginStatus(text='') {
  $('signInStatus').textContent = text;
  $('signInStatus').hidden = !text;
}
function renderAccount() {
  const active = inventoryDB.isLinked(state.profile.id);
  $('cloudPanel').hidden=!active;
  $('account').hidden = !roomLogin.enabled;
  $('googleSignIn').hidden = active;
  $('googleSignIn').disabled = authPending;
  $('googleSignOut').hidden = !active;
  $('recoverLocal').hidden = !active;
  $('loginNote').textContent = active ?
    'Your Google profile is remembered on this device for 30 days. Cloud sync keeps your other devices up to date when connected.' :
    'Sign in to sync your inventory photos and item details with private Netlify storage across your devices.';
  for (const id of ['profilesHeading','profileList','newProfile','localNote']) $(id).hidden = active;
  $('editProfile').disabled = authPending;
  $('profileList').inert = authPending;
  $('newProfile').disabled = authPending;
}
$('googleSignIn').onclick = async () => {
  if (authPending || !state.profile || inventoryDB.isLinked(state.profile.id)) return;
  authPending = true;
  const original = state.profile;
  if (navigator.storage?.persist) navigator.storage.persist().catch(()=>{});
  renderAccount();
  loginStatus('Complete sign-in in the Google window.');
  try {
    const user = await roomLogin.start(true);
    if ($('profile').hidden || state.profile.id !== original.id) return;
    const profile = await inventoryDB.signIn(user);
    if ($('profile').hidden || state.profile.id !== original.id) {
      await inventoryDB.signOut();
      return;
    }
    previousLocal = original;
    await selectProfile(profile);
    if (state.profile.id !== user.id) throw new Error('Couldn’t open this profile.');
    $('profileTab').replaceChildren(avatar(make('span','avatar'),profile),'Profile');
    loginStatus();
    notify('Signed in with Google');
    syncInventory();
  } catch (error) {
    if (!inventoryDB.isLinked(state.profile?.id)) await inventoryDB.signOut().catch(()=>{});
    loginStatus(error instanceof DOMException ? 'Unable to open this profile. Check your browser storage.' : error.message);
  } finally {
    authPending=false;
    renderAccount();
    syncInventory();
  }
};
async function endGoogleSession(text) {
  if (!inventoryDB.isLinked(state.profile?.id)) return;
  ++refreshId;
  clearTimeout(sessionRefreshTimer);
  const signedOutProfile=state.profile.id;
  // Revocation is attempted when online; sign-out still clears the local
  // credential if the storage service is temporarily unavailable.
  await cloudSync.revoke(signedOutProfile).catch(()=>{});
  try { await inventoryDB.signOut(); }
  catch { notify('Couldn’t complete sign-out. Reload and try again.');return; }
  ++refreshId;
  // Clear both visible and off-screen contents before opening the local profile.
  for (const dialog of document.querySelectorAll('dialog[open]')) dialog.close();
  draft = null;
  $('itemForm').reset();
  $('cropPreview').removeAttribute('src');
  $('cropCanvas').width=1;
  $('recentItems').replaceChildren();
  $('inventoryGrid').replaceChildren();
  $('profileTab').replaceChildren(icon('user'),'Profile');
  $('total').hidden = true;
  $('query').value = $('filter').value = '';
  $('itemOwner').textContent = $('deleteNote').textContent = $('evidence').textContent = '';
  $('profileName').value = '';
  $('itemError').hidden = true;
  state.records = [];
  state.profile = previousLocal || null;
  previousLocal = null;
  resetSample();
  if (document.body.classList.contains('expanded')) expand(false);
  loginStatus();
  await refresh();
  notify(text);
}
$('googleSignOut').onclick = () => endGoogleSession('Signed out of RoomScan');
$('recoverLocal').onclick = () => {
  const options = state.profiles.map(profile => new Option(profile.name,profile.id));
  $('recoverFrom').replaceChildren(...options);
  if (previousLocal) $('recoverFrom').value = previousLocal.id;
  $('recoveryDialog').showModal();
};
$('recoverConfirm').onclick = async () => {
  const button = $('recoverConfirm');
  button.disabled = true;
  try {
    const count = await inventoryDB.copyLocalItems($('recoverFrom').value,state.profile.id);
    $('recoveryDialog').close();
    await refresh();
    syncInventory();
    notify(count ? 'Copied '+count+' saved item'+(count===1?'':'s') : 'No new items to copy');
  } catch { notify('Couldn’t copy saved items. Please try again.'); }
  finally { button.disabled=false; }
};

window.addEventListener('pagehide',()=>{ roomLogin.cancel(); });

let syncBusy=false;
let syncAgain=false;
async function syncInventory() {
  const profileId=state.profile?.id;
  if (!inventoryDB.isLinked(profileId) || authPending) return;
  if (syncBusy) {syncAgain=true;return;}
  syncBusy=true;
  const status=$('cloudStatus'),button=$('cloudConnect');
  status.textContent='Checking cloud sync…';
  try {
    const result=await cloudSync.run(profileId);
    if (state.profile?.id!==profileId) return;
    if (result==='synced') {
      status.textContent='Inventory synced. Changes will appear on your other devices.';
      button.textContent='Sync now';
      button.dataset.connected='true';
      await refresh();
    } else {
      status.textContent='Device sync is off.';
      button.textContent='Enable device sync';
      button.dataset.connected='false';
    }
  } catch (error) {
    status.textContent=error.status===401 ? 'Sign in again to resume cloud sync.' : 'Sync paused. Saved changes are kept on this device.';
    button.textContent=error.status===401 ? 'Reconnect Google account' : 'Retry sync';
    button.dataset.connected=error.status===401 ? 'false' : 'true';
  } finally {
    syncBusy=false;
    if (syncAgain) {syncAgain=false;setTimeout(syncInventory,0);}
  }
}
$('cloudConnect').onclick=async()=>{
  if (authPending || syncBusy || !inventoryDB.isLinked(state.profile?.id)) return;
  if ($('cloudConnect').dataset.connected==='true') {syncInventory();return;}
  const original=state.profile.id;
  authPending=true;
  $('cloudStatus').textContent='Complete Google sign-in to enable cloud sync.';
  try {
    const user=await roomLogin.start(true);
    if (user.id!==original) throw Error('Choose the same Google account to enable sync.');
    if (!user.cloud) throw Error('Cloud storage is unavailable. Please try again later.');
    await inventoryDB.signIn(user);
    await refresh();
  } catch (error) {
    $('cloudStatus').textContent=error.message;
    authPending=false;
    return;
  }
  authPending=false;
  await syncInventory();
};
ready.then(()=>syncInventory());
window.addEventListener('focus',()=>syncInventory());
window.addEventListener('online',()=>syncInventory());
document.addEventListener('visibilitychange',()=>{if (!document.hidden) syncInventory();});
setInterval(()=>{if (!document.hidden) syncInventory();},45000);

let profileDraft;
function previewProfile() {
  avatar($('avatarPreview'),{name:$('profileName').value,tone:$('profileForm').elements.tone.value});
  $('profileError').hidden = true;
}
function editProfile(create) {
  if (!state.profile) { notify('Profile storage is unavailable. Try reloading.');return; }
  const palette = ['orange','sage','blue','plum','honey'];
  profileDraft = create ? {id:uid(),name:'',tone:palette[state.profiles.length%palette.length],created:Date.now()} : {...state.profile};
  $('profileName').value = profileDraft.name;
  $('profileForm').elements.tone.value = profileDraft.tone;
  $('profileFormTitle').textContent = create?'New profile':'Edit profile';
  $('saveProfile').textContent = create?'Create profile':'Save changes';
  previewProfile();
  $('profileDialog').showModal();
}
$('profileForm').oninput = previewProfile;
$('editProfile').onclick = () => editProfile(false);
$('newProfile').onclick = () => editProfile(true);
$('profileForm').onsubmit = async e => {
  e.preventDefault();
  const name = $('profileName').value.trim();
  const report = text => { $('profileError').textContent = text;$('profileError').hidden = false; };
  if (!name) return report('Enter a display name.');
  $('saveProfile').disabled = true;
  try {
    const create = profileDraft.id !== state.profile?.id;
    await selectProfile({...profileDraft,name,tone:$('profileForm').elements.tone.value},true);
    $('profileDialog').close();
    notify(create ? 'New profile created' : 'Profile updated');
  } catch (error) {
    report(error?.name === 'ConstraintError' ? 'That name is already in use on this device.' : 'Couldn’t save this profile. Check your browser storage.');
  } finally { $('saveProfile').disabled = false; }
};
$('viewInventory').onclick = () => { location.hash = 'inventory'; };
$('profileScan').onclick = () => { location.hash = 'scanner'; };

let draft = null, saving = false;
function choose(key) {
  if (!state.profile) { notify('Opening your inventory. Please try again in a moment.');return; }
  if (state.opening) { cancelSource();showMode(state.mode); }
  const item = state.items.find(i=>i.key===key);
  if (!item || $('itemDialog').open) return;
  if (state.mode === 'live') freeze();
  const record = state.records.find(r=>r.key===key);
  if (record) openItem(record,true);
  else {
    // Leave a small margin around suggested crops, especially for small objects.
    const [x,y,w,h] = item.box;
    const left = Math.max(0,x-w*.08),top = Math.max(0,y-h*.08);
    const box = item.score ? [left,top,Math.min(1,x+w*1.08)-left,Math.min(1,y+h*1.08)-top] : item.box;
    openItem({...item,box,image:crop(source(),box),detected:item.name,detectedCategory:item.category},true);
  }
}
function openItem(item,fromScan) {
  draft = {...item,fromScan,ownerProfileId:state.profile?.id || inventoryDB.initial.id};
  const edit = Boolean(item.id);
  $('itemOwner').textContent = 'Inventory · '+(state.profile || inventoryDB.initial).name;
  $('itemTitle').textContent = edit ? 'Edit item' : 'Review item';
  $('itemName').value = item.name;
  $('itemName').setCustomValidity('');
  $('brand').value = item.brand || '';
  $('condition').value = item.condition || 'Unconfirmed';
  $('itemValue').value = Number.isSafeInteger(item.estimatedValueCents) && item.estimatedValueCents >= 0
    ? (item.estimatedValueCents/100).toFixed(2) : '';
  $('category').value = item.category;
  $('cropPreview').src = item.image;
  $('recrop').hidden = !fromScan;
  $('saveItem').textContent = edit ? 'Save changes' : 'Save to inventory';
  $('deleteItem').hidden = !edit;
  $('itemError').hidden = true;
  let evidence = item.source === 'sample' ? 'Sample label · '+item.detected : 'Manually selected';
  if (item.score) evidence = item.detected+' · '+item.detectedCategory+' · '+Math.round(item.score*100)+'% confidence';
  $('evidence').replaceChildren(icon(item.source === 'manual' ? 'crop' : 'scan'),evidence);
  $('itemDialog').showModal();
  $('itemDialog').scrollTop = 0;
}
$('itemName').oninput = () => $('itemName').setCustomValidity('');
$('itemDialog').onclose = () => {
  draft = null;
  $('cropPreview').removeAttribute('src');
};
$('itemForm').onsubmit = async e => {
  e.preventDefault();
  if (!draft || saving) return;
  const name = $('itemName').value.trim();
  if (!name) {
    $('itemName').setCustomValidity('Enter an item name.');
    $('itemName').reportValidity();
    return;
  }
  const {fromScan,anchor,glyph,order,focus,ownerProfileId,...item} = draft;
  if (!item.id) { item.id = uid();item.created = Date.now(); }
  item.name = name;
  item.brand = $('brand').value.trim();
  item.category = $('category').value;
  item.condition = $('condition').value;
  const valueField = $('itemValue');
  if (!valueField.checkValidity()) {
    valueField.reportValidity();
    return;
  }
  if (valueField.value === '') delete item.estimatedValueCents;
  else item.estimatedValueCents = Math.round(valueField.valueAsNumber*100);
  saving = $('saveItem').disabled = true;
  try {
    await ready;
    if (state.profile.id !== ownerProfileId) throw Error('Profile changed');
    await inventoryDB.update(item,ownerProfileId);
    if (navigator.storage?.persist) navigator.storage.persist().catch(()=>{});
    $('itemDialog').close();
    await refresh();
    notify(fromScan ? 'Saved to inventory' : 'Changes saved');
    syncInventory();
  } catch (error) {
    $('itemError').textContent = error?.name === 'QuotaExceededError' ?
      'Storage is full. Free some space and try again.' : 'Couldn’t save on this device. Allow site storage and try again.';
    $('itemError').hidden = false;
  } finally { saving = $('saveItem').disabled = false; }
};
$('deleteItem').onclick = () => {
  $('deleteNote').textContent = '“'+draft.name+'” and its photo will be removed from this device. This cannot be undone.';
  $('deleteError').hidden = true;
  $('deleteDialog').showModal();
};
$('confirmDelete').onclick = async () => {
  $('confirmDelete').disabled = true;
  try {
    if (draft.ownerProfileId !== state.profile.id) throw Error('Profile changed');
    await inventoryDB.update(draft,draft.ownerProfileId,true);
    $('deleteDialog').close();
    $('itemDialog').close();
    await refresh();
    notify('Item deleted');
    syncInventory();
  } catch {
    $('deleteError').hidden = false;
    $('deleteError').textContent = 'The item could not be deleted. Try again.';
  } finally { $('confirmDelete').disabled = false; }
};

// Draw a selection against a fixed frame. Its coordinates scale back to the original.
const picker = $('cropCanvas');
let selectedBox, startPoint, adjusting;
function openCrop(edit) {
  if (state.mode === 'live') freeze();
  if (state.opening) resetSample();
  if (source() === sample && !sample.naturalWidth) { message('Choose a photo to crop first.');return; }
  adjusting = edit;
  const [w,h] = dimensions(source());
  const scale = Math.min(1,1120/Math.max(w,h));
  picker.width = Math.round(w*scale);
  picker.height = Math.round(h*scale);
  selectedBox = edit ? [...draft.box] : [0,0,1,1];
  drawCrop();
  $('cropDialog').showModal();
}
function drawCrop() {
  const ctx = picker.getContext('2d'),w = picker.width,h = picker.height;
  const [x,y,bw,bh] = selectedBox.map((n,i)=>n*(i%2?h:w));
  ctx.clearRect(0,0,w,h);
  ctx.drawImage(source(),0,0,w,h);
  ctx.fillStyle = 'rgba(0,0,0,.55)';
  ctx.beginPath();
  ctx.rect(0,0,w,h);
  ctx.rect(x,y,bw,bh);
  ctx.fill('evenodd');
  ctx.strokeStyle = 'white';
  ctx.lineWidth = Math.max(2,w/230);
  ctx.strokeRect(x,y,bw,bh);
  ctx.strokeStyle = '#397bf6';
  ctx.lineWidth /= 2;
  ctx.strokeRect(x,y,bw,bh);
}
function point(event) {
  const r = picker.getBoundingClientRect();
  return [clamp((event.clientX-r.left)/r.width,0,1),clamp((event.clientY-r.top)/r.height,0,1)];
}
picker.onpointerdown = e => {
  if (!e.isPrimary) return;
  picker.setPointerCapture(e.pointerId);
  startPoint = point(e);
};
picker.onpointermove = e => {
  if (!startPoint || !e.isPrimary) return;
  const [sx,sy] = startPoint,[x,y] = point(e);
  if (Math.abs(x-sx) < .02 || Math.abs(y-sy) < .02) return;
  selectedBox = [Math.min(sx,x),Math.min(sy,y),Math.abs(x-sx),Math.abs(y-sy)];
  drawCrop();
};
picker.onlostpointercapture = () => { startPoint = null; };
picker.onkeydown = e => {
  if (!e.key.startsWith('Arrow')) return;
  e.preventDefault();
  const i = ['ArrowDown','ArrowUp'].includes(e.key) ? 1 : 0;
  const delta = ['ArrowDown','ArrowRight'].includes(e.key) ? .025 : -.025;
  if (e.shiftKey) selectedBox[i+2] = clamp(selectedBox[i+2]+delta,.025,1-selectedBox[i]);
  else selectedBox[i] = clamp(selectedBox[i]+delta,0,1-selectedBox[i+2]);
  drawCrop();
};
$('manual').onclick = () => openCrop(false);
$('recrop').onclick = () => openCrop(true);
$('whole').onclick = () => { selectedBox = [0,0,1,1];drawCrop(); };
$('useCrop').onclick = () => {
  const image = crop(source(),selectedBox);
  $('cropDialog').close();
  if (adjusting) {
    draft.box = selectedBox;
    draft.image = image;
    $('cropPreview').src = image;
  } else {
    openItem({name:'',category:'Other',image,key:uid(),source:'manual',box:selectedBox},true);
    $('itemName').focus();
  }
};
$('cropDialog').onclose = () => { picker.width = picker.height = 1;startPoint = null; };

function renderInventory() {
  const n = state.records.length,filter = $('filter');
  const category = filter.value;
  const groups = [...new Set(state.records.map(i=>i.category))].sort();
  filter.replaceChildren(new Option('All categories',''),...groups.map(g=>new Option(g)));
  filter.value = groups.includes(category) ? category : '';
  $('inventoryTools').hidden = !n;
  $('inventorySummary').textContent = (state.profile || inventoryDB.initial).name+' · '+n+(n===1?' saved item':' saved items');
  const query = $('query').value.trim().toLowerCase();
  const matches = state.records.filter(item=>(!filter.value || filter.value === item.category)
    && [item.name,item.brand,item.category,item.condition].join(' ').toLowerCase().includes(query));
  const grid = $('inventoryGrid');
  grid.replaceChildren(...matches.map(itemCard));
  const empty = $('emptyInventory');
  empty.hidden = Boolean(matches.length);
  if (!matches.length) {
    empty.querySelector('h2').textContent = n ? 'No matching items' : 'Your inventory is empty';
    empty.querySelector('p').textContent = n ? 'Try another name or category.' : 'Save your first item from the scanner to see it here.';
    $('emptyAction').textContent = n ? 'Clear filters' : 'Open scanner';
  }
}
$('query').oninput = $('filter').onchange = renderInventory;
$('emptyAction').onclick = () => {
  if (!state.records.length) location.hash = 'scanner';
  else { $('query').value = $('filter').value = ''; renderInventory(); }
};
$('toScanner').onclick = () => { location.hash = 'scanner'; };
function navigate() {
  const inventory = location.hash === '#inventory';
  const profile = location.hash === '#profile';
  if (!profile) roomLogin.cancel();
  document.title = 'RoomScan · '+(inventory?'Inventory':profile?'Profile':'Room scanner');
  for (const dialog of document.querySelectorAll('dialog[open]')) dialog.close();
  if (inventory || profile) {
    expand(false);
    leaveCamera();
  }
  $('scanner').hidden = inventory || profile;
  $('profile').hidden = !profile;
  $('inventory').hidden = !inventory;
  $('scanTab').removeAttribute('aria-current');
  $('inventoryTab').removeAttribute('aria-current');
  $('profileTab').removeAttribute('aria-current');
  $(inventory?'inventoryTab':profile?'profileTab':'scanTab').setAttribute('aria-current','page');
  if (inventory) {
    $('query').value = $('filter').value = '';
    renderInventory();
  } else if (profile) {
    renderProfile();
  } else if (sample.naturalWidth) {
    fittedSize();
    renderItems();
  }
  window.scrollTo(0,0);
}
window.addEventListener('hashchange',navigate);
// Prevent the browser's default anchor scroll when reselecting the current screen.
document.querySelectorAll('header a').forEach(a => a.onclick = e => {
  e.preventDefault();
  history.pushState(null,'',a.hash);
  navigate();
});
window.addEventListener('popstate',navigate);
$('help').onclick = () => { leaveCamera();$('guide').showModal(); };
document.querySelectorAll('[data-close]').forEach(btn=>btn.onclick=()=>btn.closest('dialog').close());
document.querySelectorAll('dialog').forEach(dialog=>dialog.addEventListener('click',e=>{
  if (e.target !== dialog) return;
  const r = dialog.getBoundingClientRect();
  if (e.clientX<r.left || e.clientX>r.right || e.clientY<r.top || e.clientY>r.bottom) dialog.close();
}));
sample.onload = () => { if (state.mode==='sample') showMode('sample'); };
sample.onerror = () => message('The sample room image couldn’t load. Choose a photo or start the camera.');
document.fonts.ready.then(layoutTags);
navigate();
