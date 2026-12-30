'use strict';

// Keep local identities and inventory in the same atomic, versioned database.
// Each tab keeps its chosen identity. New tabs start with the most recent choice.
const inventoryDB = (() => {
  let db;
  // The device remembers the account verified by the sign-in popup.
  // This is a local inventory session, not a reusable Google credential.
  let signedInId = null;
  let identityRevision = 0;
  const sessionKey = 'device-session';
  const sessionLifetime = 30 * 24 * 60 * 60 * 1000;
  const validSession = session => session && isLinked(session.profileId) && session.expires > Date.now();
  function publishSessionChange() {
    try { localStorage.setItem('roomscan-session-changed',crypto.randomUUID()); } catch {}
  }
  const isLinked = id => typeof id === 'string' && id.startsWith('google:');
  const allowed = id => !isLinked(id) || id === signedInId;
  const initial = {id:'personal',name:'Personal',tone:'orange',created:0};
  const nameKey = name => name.normalize('NFKC').trim().toLowerCase();

  function open() {
    return new Promise((resolve,reject) => {
      const request = indexedDB.open('roomscan-inventory',2);
      request.onblocked = () => reject(new Error('Close older RoomScan tabs, then reload to finish the upgrade.'));
      request.onerror = () => reject(request.error);
      request.onupgradeneeded = event => {
        const conn = request.result;
        const items = event.oldVersion ? request.transaction.objectStore('items') :
          conn.createObjectStore('items',{keyPath:'id'});
        items.createIndex('profile','profileId');
        const profiles = conn.createObjectStore('profiles',{keyPath:'id'});
        profiles.createIndex('nameKey','nameKey',{unique:true});
        profiles.add({...initial,nameKey:nameKey(initial.name)});
        conn.createObjectStore('settings').put(initial.id,'active');
        if (event.oldVersion === 1) {
          // Assign existing records in place. An aborted upgrade rolls everything back.
          const cursor = items.openCursor();
          cursor.onsuccess = () => {
            const row = cursor.result;
            if (!row) return;
            row.update({...row.value,profileId:initial.id});
            row.continue();
          };
        }
      };
      request.onsuccess = () => {
        db = request.result;
        db.onversionchange = () => db.close();
        resolve();
      };
    });
  }

  function transact(stores,mode,run) {
    return new Promise((resolve,reject) => {
      const tx = db.transaction(stores,mode);
      let result;
      tx.oncomplete = () => resolve(result?.());
      tx.onabort = () => reject(tx.error || new Error('Transaction cancelled'));
      try { result = run(tx); }
      catch (error) { tx.abort();reject(error); }
    });
  }

  function read(profileId) {
    return transact(['profiles','settings','items'],'readonly',tx => {
      const all = tx.objectStore('profiles').getAll();
      const selected = tx.objectStore('settings').get('active');
      const session = tx.objectStore('settings').get(sessionKey);
      let profile,records,revision,sessionExpiry=null;
      session.onsuccess = () => {
        const saved = validSession(session.result) ? session.result : null;
        const nextId = saved && all.result.some(p=>p.id===saved.profileId) ? saved.profileId : null;
        if (nextId !== signedInId) { signedInId=nextId;identityRevision++; }
        revision=identityRevision;
        sessionExpiry=nextId ? saved.expires : null;
        const localId=profileId && !isLinked(profileId) ? profileId : selected.result;
        profile = all.result.find(p => p.id === (signedInId || localId) && allowed(p.id))
          || all.result.find(p => p.id === initial.id) || initial;
        records = tx.objectStore('items').index('profile').getAll(profile.id);
      };
      return () => ({
        revision,sessionExpiry,
        profiles:all.result.filter(p=>!isLinked(p.id)).sort((a,b)=>a.created-b.created),
        profile,records:records.result.sort((a,b)=>b.created-a.created)
      });
    });
  }

  async function signIn(user) {
    if (!isLinked(user.id)) throw Error('Invalid identity');
    const profile = await transact(['profiles','settings'],'readwrite',tx => {
      const store = tx.objectStore('profiles');
      const entry = store.get(user.id);
      const first = {id:user.id,name:user.name,tone:'blue',created:Date.now()};
      entry.onsuccess = () => { if (!entry.result) store.add(first); };
      tx.objectStore('settings').put({profileId:user.id,expires:Date.now()+sessionLifetime,cloud:user.cloud || null},sessionKey);
      return () => entry.result || first;
    });
    signedInId = profile.id;
    identityRevision++;
    publishSessionChange();
    return profile;
  }
  async function signOut() {
    const owner = signedInId;
    signedInId=null;
    identityRevision++;
    await transact(['settings'],'readwrite',tx => {
      const store=tx.objectStore('settings');
      const current=store.get(sessionKey);
      current.onsuccess=()=>{
        if (!current.result || current.result.profileId===owner) store.delete(sessionKey);
      };
    });
    publishSessionChange();
  }
  function isCurrent(revision) { return revision === identityRevision; }

  const syncPrefix=profileId=>'sync:'+profileId+':';
  const syncKey=(profileId,id)=>syncPrefix(profileId)+id;
  function queueWrite(settings,profileId,item,remove) {
    const key=syncKey(profileId,item.id);
    const prior=settings.get(key);
    prior.onsuccess=()=>settings.put({
      id:item.id,version:prior.result?.version || null,dirty:true,
      deleted:remove,mutation:crypto.randomUUID()
    },key);
  }

  function syncState(profileId) {
    return transact(['settings','items'],'readwrite',tx=>{
      const settings=tx.objectStore('settings');
      const items=tx.objectStore('items').index('profile').getAll(profileId);
      const prefix=syncPrefix(profileId);
      const queue=settings.getAll(IDBKeyRange.bound(prefix,prefix+'\uffff'));
      const session=settings.get(sessionKey);
      let result=null;
      session.onsuccess=()=>{
        const active=session.result;
        if (!validSession(active) || active.profileId!==profileId || !active.cloud || active.cloud.expires<=Date.now()) return;
        // Existing account items from before cloud sync are queued on first use.
        const records=items.result;
        const entries=queue.result;
        const known=new Set(entries.map(entry=>entry.id));
        for (const item of records) if (!known.has(item.id)) {
          const entry={id:item.id,version:null,dirty:true,deleted:false,mutation:crypto.randomUUID()};
          entries.push(entry);
          settings.put(entry,syncKey(profileId,item.id));
        }
        result={cloud:active.cloud,entries,records};
      };
      return ()=>result;
    });
  }

  function applySync(profileId,entry,remote,{ack=false,conflict=false}={}) {
    return transact(['settings','items'],'readwrite',tx=>{
      const settings=tx.objectStore('settings'),items=tx.objectStore('items');
      const active=settings.get(sessionKey);
      active.onsuccess=()=>{
        if (!validSession(active.result) || active.result.profileId!==profileId || !active.result.cloud) tx.abort();
      };
      const key=syncKey(profileId,entry.id);
      const prior=settings.get(key);
      const local=items.get(entry.id);
      local.onsuccess=()=>{
        if (local.result && local.result.profileId!==profileId) {tx.abort();return;}
        const meta=prior.result;
        if (meta?.dirty && meta.mutation!==entry.mutation) {
          if (ack) settings.put({...meta,version:remote.version},key);
          return;
        }
        if (meta?.dirty && !ack && !conflict) return;
        // Retain a conflicting local edit as a separate copy so neither device loses it.
        if (conflict && meta?.dirty && !meta.deleted && local.result) {
          const copy={...local.result,id:crypto.randomUUID(),name:local.result.name.slice(0,63)+' (conflict copy)'};
          items.put(copy);
          queueWrite(settings,profileId,copy,false);
        }
        if (remote.deleted) items.delete(entry.id);
        else items.put({...remote.item,profileId});
        settings.put({id:entry.id,version:remote.version,dirty:false,deleted:remote.deleted},key);
      };
    });
  }

  async function copyLocalItems(fromId, toId) {
    if (isLinked(fromId) || !isLinked(toId) || signedInId !== toId) throw Error('Invalid profile selection');
    return transact(['items','settings'], 'readwrite', tx => {
      const store = tx.objectStore('items');
      const index = store.index('profile');
      const session = tx.objectStore('settings').get(sessionKey);
      session.onsuccess=()=>{ if (!validSession(session.result) || session.result.profileId!==toId) tx.abort(); };
      const source = index.getAll(fromId);
      const destination = index.getAll(toId);
      let copied = 0;
      destination.onsuccess = () => {
        const seen = new Set(destination.result.map(item => item.copiedFrom || item.id));
        for (const item of source.result) {
          if (seen.has(item.id)) continue;
          const copy={...item, id:crypto.randomUUID(), profileId:toId, copiedFrom:item.id};
          store.add(copy);
          queueWrite(tx.objectStore('settings'),toId,copy,false);
          copied++;
        }
      };
      return () => copied;
    });
  }

  function select(profile,save=false) {
    if (!allowed(profile.id)) throw Error('Please sign in again.');
    if (isLinked(profile.id)) {
      return transact(['profiles'],'readwrite',tx=>{
        if (save) tx.objectStore('profiles').put(profile);
      });
    }
    return transact(['profiles','settings'],'readwrite',tx=>{
      if (save) tx.objectStore('profiles').put({...profile,nameKey:nameKey(profile.name)});
      tx.objectStore('settings').put(profile.id,'active');
    });
  }

  function update(item,profileId,remove=false) {
    if (!allowed(profileId)) throw Error('Please sign in again.');
    return transact(['items','settings'],'readwrite',tx => {
      const items = tx.objectStore('items');
      if (isLinked(profileId)) {
        const session=tx.objectStore('settings').get(sessionKey);
        session.onsuccess=()=>{ if (!validSession(session.result) || session.result.profileId!==profileId) tx.abort(); };
      }
      const existing = items.get(item.id);
      existing.onsuccess = () => {
        if (existing.result && existing.result.profileId !== profileId) { tx.abort();return; }
        if (remove) items.delete(item.id);
        else items.put({...item,profileId});
        if (isLinked(profileId)) queueWrite(tx.objectStore('settings'),profileId,item,remove);
      };
    });
  }
  return {open,read,select,update,initial,signIn,signOut,isLinked,isCurrent,copyLocalItems,syncState,applySync};
})();
