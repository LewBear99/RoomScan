'use strict';

// Keep local identities and inventory in the same atomic, versioned database.
// Each tab keeps its chosen identity. New tabs start with the most recent choice.
const inventoryDB = (() => {
  let db;
  // Verified identity stays in memory for this tab only. Keep the Google
  // namespace out of the local picker and the persisted startup preference.
  let signedInId = null;
  let identityRevision = 0;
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
      const revision = identityRevision;
      let profile,records;
      selected.onsuccess = () => {
        profile = all.result.find(p => allowed(p.id) && p.id === (profileId || selected.result))
          || all.result.find(p=>p.id ===initial.id) || initial;
        records = tx.objectStore('items').index('profile').getAll(profile.id);
      };
      return () => ({
        revision,
        profiles:all.result.filter(p=>!isLinked(p.id)).sort((a,b)=>a.created-b.created),
        profile,records:records.result.sort((a,b)=>b.created-a.created)
      });
    });
  }

  async function signIn(user) {
    if (!isLinked(user.id)) throw Error('Invalid identity');
    const profile = await transact(['profiles'],'readwrite',tx => {
      const store = tx.objectStore('profiles');
      const entry = store.get(user.id);
      const first = {id:user.id,name:user.name,tone:'blue',created:Date.now()};
      entry.onsuccess = () => { if (!entry.result) store.add(first); };
      return () => entry.result || first;
    });
    signedInId = profile.id;
    identityRevision++;
    return profile;
  }
  function signOut() { signedInId = null; identityRevision++; }
  function isCurrent(revision) { return revision === identityRevision; }

  async function copyLocalItems(fromId, toId) {
    if (isLinked(fromId) || !isLinked(toId) || signedInId !== toId) throw Error('Invalid profile selection');
    return transact(['items'], 'readwrite', tx => {
      const store = tx.objectStore('items');
      const index = store.index('profile');
      const source = index.getAll(fromId);
      const destination = index.getAll(toId);
      let copied = 0;
      destination.onsuccess = () => {
        const seen = new Set(destination.result.map(item => item.copiedFrom || item.id));
        for (const item of source.result) {
          if (seen.has(item.id)) continue;
          store.add({...item, id:crypto.randomUUID(), profileId:toId, copiedFrom:item.id});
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
    return transact(['items'],'readwrite',tx => {
      const items = tx.objectStore('items');
      const existing = items.get(item.id);
      existing.onsuccess = () => {
        if (existing.result && existing.result.profileId !== profileId) { tx.abort();return; }
        if (remove) items.delete(item.id);
        else items.put({...item,profileId});
      };
    });
  }
  return {open,read,select,update,initial,signIn,signOut,isLinked,isCurrent,copyLocalItems};
})();
