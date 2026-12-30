'use strict';

// Only accept responses from the exact login deployment and the popup
// opened by this tab. While unconfigured, the site remains fully local.
const roomLogin = (() => {
  const origin = document.querySelector('meta[name="identity-origin"]').content;
  const enabled = /^https:\/\/[a-z0-9-]+\.netlify\.app$/.test(origin)
    && location.origin === 'https://lewbear99.github.io';
  let cancel;
  const start = (syncRequested=false) => new Promise((resolve,reject) => {
    if (!enabled || cancel) { reject(new Error('Sign-in is unavailable.'));return; }
    const request = Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('');
    const popup = window.open(origin+'/#request='+request,'_blank','popup,width=480,height=680');
    if (!popup) { reject(new Error('Allow pop-ups for RoomScan, then try again.'));return; }
    const finish = (user,error) => {
      removeEventListener('message',receive);
      clearInterval(watch);
      clearTimeout(timeout);
      cancel=null;
      if (!popup.closed) popup.close();
      if (error) reject(new Error(error));
      else resolve(user);
    };
    const receive = event => {
      const data = event.data;
      if (event.origin!==origin || event.source!==popup || data?.request!==request) return;
      if (data.type==='roomscan:ready') {
        popup.postMessage({type:'roomscan:start',request,sync:syncRequested},origin);
        return;
      }
      if (data.type!=='roomscan:identity') return;
      const user = data.user;
      if (!user || typeof user.id!=='string' || !/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(user.id)
          || typeof user.name!=='string') {
        finish(null,'Google sign-in couldn’t be verified. Please try again.');
        return;
      }
      const name = user.name.trim().replace(/[\u0000-\u001f\u007f]/g,'').slice(0,36) || 'Google profile';
      const sync=user.sync;
      const cloud=sync && typeof sync.token==='string' && /^[a-f0-9]{64}$/.test(sync.token)
        && Number.isFinite(sync.expires) && sync.expires>Date.now() ? sync : null;
      finish({id:'google:'+user.id,name,cloud});
    };
    addEventListener('message',receive);
    const watch = setInterval(()=>{
      if (popup.closed) finish(null,'Sign-in window closed. Your local profile is unchanged.');
    },500);
    const timeout = setTimeout(()=>finish(null,'Sign-in timed out. Please try again.'),300000);
    cancel = () => finish(null,'Sign-in cancelled.');
  });
  return {enabled,start,cancel:()=>cancel?.()};
})();
