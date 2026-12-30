'use strict';

// Run only on the dedicated Netlify Identity site. Never forward login tokens,
// email, or provider responses to GitHub Pages.
(async () => {
  const client = 'https://lewbear99.github.io';
  const key = 'roomscan.pending';
  const params = new URLSearchParams(location.hash.slice(1));
  history.replaceState(null,'',location.pathname);
  const status = document.getElementById('status');
  const close = document.getElementById('close');
  close.onclick = () => window.close();
  const fail = text => {
    status.textContent = text;
    close.hidden = !opener;
    document.getElementById('return').hidden = Boolean(opener);
  };
  if (!opener || window.top !== window || location.protocol!=='https:' || !location.hostname.endsWith('.netlify.app')) {
    fail('Start sign-in from the Profile tab in RoomScan.');
    return;
  }

  let request;
  const respond = user => {
    opener.postMessage({type:'roomscan:identity',request,user},client);
    status.textContent = user ? 'Signed in. You can close this window.' : 'Sign-in did not finish. You can try again in RoomScan.';
    close.hidden=false;
  };
  try {
    const start = params.get('request');
    const api = '/.netlify/identity';
    if (start && /^[0-9a-f]{32}$/.test(start)) {
      request = start;
      // Start only when the requesting app still owns the original window and challenge.
      const syncRequested = await new Promise((resolve,reject)=>{
        const timer = setTimeout(reject,10000);
        const receive = event => {
          if (event.origin!==client || event.source!==opener ||
              event.data?.type!=='roomscan:start' || event.data.request!==request) return;
          removeEventListener('message',receive);
          clearTimeout(timer);
          resolve(event.data.sync===true);
        };
        addEventListener('message',receive);
        opener.postMessage({type:'roomscan:ready',request},client);
      });
      const settings = await fetch(api+'/settings',{cache:'no-store',redirect:'error'});
      if (!settings.ok || (await settings.json()).external?.google!==true) throw Error();
      sessionStorage.setItem(key,JSON.stringify({request,expires:Date.now()+300000,syncRequested}));
      status.textContent = 'Opening Google through Netlify Identity…';
      location.replace(api+'/authorize?provider=google');
      return;
    }

    const pending = JSON.parse(sessionStorage.getItem(key) || 'null');
    sessionStorage.removeItem(key);
    if (!pending || Date.now()>pending.expires) {
      fail('This request has expired. Start again from your RoomScan profile.');
      return;
    }
    request = pending.request;
    const token = params.get('access_token');
    if (!token || params.has('error')) throw Error();
    status.textContent = 'Verifying your account…';
    const options = {
      headers:{Authorization:'Bearer '+token},credentials:'omit',redirect:'error',cache:'no-store'
    };
    // Netlify verifies the credential on its server. Never trust decoded URL claims.
    const response = await fetch(api+'/user',options);
    if (!response.ok) throw Error();
    const account = await response.json();
    if (account.app_metadata?.provider!=='google' || !account.id || !account.confirmed_at) throw Error();
    let sync=null;
    if (pending.syncRequested) {
      try {
        const issued=await fetch('/.netlify/functions/inventory?action=session',{...options,method:'POST'});
        if (issued.ok) sync=await issued.json();
      } catch { /* Keep local sign-in usable during a cloud outage. */ }
    }
    // Only the opaque RoomScan device credential crosses back to the app.
    await fetch(api+'/logout',{...options,method:'POST'}).catch(()=>{});
    const displayName = account.user_metadata?.full_name || account.user_metadata?.name;
    respond({id:account.id,name:typeof displayName==='string' ? displayName.slice(0,36) : 'Google profile',sync});
  } catch {
    if (request) respond(null);
    else fail('Couldn’t verify sign-in. Return to RoomScan and try again.');
  }
})();
