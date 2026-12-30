'use strict';

// Sync only after the user obtains an account-scoped cloud credential. Item
// changes are persisted in IndexedDB before they are sent to the service.
const cloudSync = (() => {
  const endpoint='https://remarkable-marzipan-88933f.netlify.app/.netlify/functions/inventory';
  let running=null;
  let requested=false;

  async function api(token,action,id,method='GET',body) {
    const url=new URL(endpoint);
    url.searchParams.set('action',action);
    if (id) url.searchParams.set('id',id);
    const response=await fetch(url,{
      method,cache:'no-store',signal:AbortSignal.timeout(12000),headers:{Authorization:'Bearer '+token,
        ...(body?{'Content-Type':'application/json'}:{})},
      ...(body?{body:JSON.stringify(body)}:{})
    });
    if (!response.ok) {
      const error=new Error('Cloud sync failed');
      error.status=response.status;
      throw error;
    }
    return response.status===204?null:response.json();
  }

  async function sync(profileId) {
    const local=await inventoryDB.syncState(profileId);
    if (!local) return 'disconnected';
    const token=local.cloud.token;
    const remote=await api(token,'list');
    const versions=new Map(remote.items.map(entry=>[entry.id,entry.version]));
    const entries=new Map(local.entries.map(entry=>[entry.id,entry]));
    const records=new Map(local.records.map(item=>[item.id,item]));
    for (const entry of local.entries.filter(entry=>entry.dirty)) {
      const item=records.get(entry.id);
      if (!entry.deleted && !item) continue;
      try {
        const updated=await api(token,'item',entry.id,entry.deleted?'DELETE':'PUT',{
          version:entry.version,mutation:entry.mutation,item
        });
        await inventoryDB.applySync(profileId,entry,updated,{ack:true});
      } catch (error) {
        if (error.status!==409) throw error;
        const current=await api(token,'item',entry.id);
        await inventoryDB.applySync(profileId,entry,current,{conflict:true});
      }
      versions.delete(entry.id);
    }
    for (const [id,version] of versions) {
      const entry=entries.get(id);
      if (entry?.version===version) continue;
      const item=await api(token,'item',id);
      await inventoryDB.applySync(profileId,entry || {id},item);
    }
    return 'synced';
  }
  async function run(profileId) {
    if (!profileId || !inventoryDB.isLinked(profileId)) return 'disconnected';
    if (running) {requested=true;return running;}
    running=(async()=>{
      try {
        let result;
        do {requested=false;result=await sync(profileId);} while(requested);
        return result;
      } finally { running=null; }
    })();
    return running;
  }
  async function revoke(profileId) {
    const local=await inventoryDB.syncState(profileId);
    if (local) await api(local.cloud.token,'session',null,'DELETE');
  }
  return {run,revoke};
})();
