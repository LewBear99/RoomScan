'use strict';

// All coordinates after inference are fractions of the original frame.
const RoomDetection = (() => {
  // Four overlapping views retain context near the edges. The centre view
  // provides a closer look at small items in the middle of the shot.
  const windows = [[0,0,1],[0,0,.72],[.28,0,.72],[0,.28,.72],[.28,.28,.72],[.32,.32,.36]];
  const area = box => box[2]*box[3];
  function intersection([x,y,w,h],[l,t,r,s]) {
    return Math.max(0,Math.min(x+w,l+r)-Math.max(x,l))*Math.max(0,Math.min(y+h,t+s)-Math.max(y,t));
  }
  function iou(a,b) {
    const shared = intersection(a,b);
    return shared/(area(a)+area(b)-shared);
  }
  function duplicate(a,b) {
    const ratio = iou(a.box,b.box);
    if (a.label !== b.label) return ratio > .50;
    return ratio > .30 || intersection(a.box,b.box) > .70*Math.min(area(a.box),area(b.box));
  }
  function merge(candidates,quick=false) {
    const found = [];
    const byScore = [...candidates].sort((a,b)=>b.score-a.score);
    for (const p of byScore) {
      const corroborated = byScore.some(q=>p.pass!==q.pass && p.label===q.label && duplicate(p,q));
      if (p.score < (quick ? .60 : corroborated ? .42 : .55)) continue;
      // A tile can confidently detect only half of a large object.
      if (p.pass && byScore.some(q=>!q.pass && q.score>=.55 && q.label===p.label &&
          area(q.box)>Math.max(.08,area(p.box)*1.35) && duplicate(p,q))) continue;
      if (found.some(q=>duplicate(p,q))) continue;
      found.push(p);
      if (found.length===24) break;
    }
    return found;
  }

  function frameReader(model) {
    const input = document.createElement('canvas');
    const ctx = input.getContext('2d');
    return async function read(snapshot,pass) {
      const [x,y,scale] = windows[pass];
      const W = snapshot.width,H = snapshot.height;
      const w = Math.max(1,Math.round(640*W/Math.max(W,H)));
      const h = Math.max(1,Math.round(640*H/Math.max(W,H)));
      // Reuse the same input shape for all passes to avoid shader compilation per tile.
      if (input.width !== w || input.height !== h) { input.width = w;input.height = h; }
      const left = Math.round(x*W),top = Math.round(y*H);
      const width = Math.max(1,Math.min(W-left,Math.round(scale*W)));
      const height = Math.max(1,Math.min(H-top,Math.round(scale*H)));
      ctx.clearRect(0,0,w,h);
      ctx.drawImage(snapshot,left,top,width,height,0,0,w,h);
      const predictions = await model.detect(input,24,.30);
      const matches = [];
      for (const {bbox:[u,v,bw,bh],score,class:label} of predictions) {
        if (label === 'person') continue;
        // Discard likely fragments cut off by a crop, keeping actual image edges.
        if ((left>0 && u<w*.02) || (top>0 && v<h*.02) ||
            (left+width<W-1 && u+bw>w*.98) || (top+height<H-1 && v+bh>h*.98)) continue;
        const x1 = Math.max(0,u/w),y1 = Math.max(0,v/h);
        const x2 = Math.min(1,(u+bw)/w),y2 = Math.min(1,(v+bh)/h);
        const box = [(left+x1*width)/W,(top+y1*height)/H,(x2-x1)*width/W,(y2-y1)*height/H];
        if (box[2]<.012 || box[3]<.012) continue;
        matches.push({box,label,score,pass});
      }
      return matches;
    };
  }

  // A cheap thumbnail test separates a steady view from a pan. Only hold a
  // detailed result while the scene remains close to the frame that produced it.
  function motionSensor() {
    const tiny = document.createElement('canvas');
    tiny.width=36;tiny.height=28;
    const ctx = tiny.getContext('2d',{willReadFrequently:true});
    let reference,aspect;
    return function changed(source,remember=false) {
      const ratio = source.videoWidth ? source.videoWidth/source.videoHeight : source.width/source.height;
      ctx.drawImage(source,0,0,tiny.width,tiny.height);
      const frame = ctx.getImageData(0,0,tiny.width,tiny.height).data;
      let different = !reference || Math.abs(aspect-ratio)>.02;
      if (!different) {
        let changedPixels=0,total=0;
        for (let i=0;i<frame.length;i+=4) {
          const diff = (Math.abs(frame[i]-reference[i])+Math.abs(frame[i+1]-reference[i+1])+
            Math.abs(frame[i+2]-reference[i+2]))/3;
          total += diff;
          if (diff>26) changedPixels++;
        }
        const n = frame.length/4;
        different = total>10*n || changedPixels>.095*n;
      }
      if (remember) { reference=frame;aspect=ratio; }
      return different;
    };
  }

  return {frameReader,merge,iou,motionSensor,passes:windows.length};
})();
