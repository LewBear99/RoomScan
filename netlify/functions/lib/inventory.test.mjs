import test from 'node:test';
import assert from 'node:assert/strict';
import {createInventoryHandler} from './inventory-core.mjs';

const app='https://lewbear99.github.io';
const login='https://remarkable-marzipan-88933f.netlify.app';
const first='12345678-1234-4abc-b123-123456789abc';
const second='87654321-1234-4abc-b123-123456789abc';
function fakeStore(){
  const entries=new Map();
  let revision=0;
  return {
    async get(key){return entries.get(key)?.data || null},
    async getWithMetadata(key){return entries.get(key) || null},
    async setJSON(key,data,options={}){
      const previous=entries.get(key);
      if(options.onlyIfNew && previous || options.onlyIfMatch && previous?.etag!==options.onlyIfMatch) return {modified:false};
      const etag='"'+(++revision)+'"';
      entries.set(key,{data:structuredClone(data),etag});
      return {modified:true,etag};
    },
    async delete(key){entries.delete(key)},
    async list({prefix}){return {blobs:[...entries].filter(([key])=>key.startsWith(prefix)).map(([key,{etag}])=>({key,etag}))}}
  };
}
function fixtures(){
  let clock=1000;
  const handler=createInventoryHandler({
    sessionStore:fakeStore(),inventoryStore:fakeStore(),now:()=>clock,
    verifyIdentity:async token=>['first','second'].includes(token)?{id:token==='first'?first:second,app_metadata:{provider:'google'},confirmed_at:'now'}:null
  });
  const request=(action,token,method='GET',body,origin=app,id='item-1')=>handler(new Request(
    login+'/.netlify/functions/inventory?action='+action+'&id='+id,{
      method,headers:{Origin:origin,Authorization:'Bearer '+token,'Content-Type':'application/json'},
      ...(body===undefined?{}:{body:JSON.stringify(body)})
    }));
  const signIn=async identity=>{
    const response=await request('session',identity,'POST',undefined,login);
    assert.equal(response.status,200);
    return (await response.json()).token;
  };
  return {request,signIn,expire:()=>{clock+=31*86400000}};
}
const item={id:'item-1',name:'Desk chair',brand:'Example',category:'Furniture',condition:'Good',estimatedValueCents:2500,created:1000,image:'data:image/jpeg;base64,AA=='};
test('same account on two devices, edit conflict, deletion, replay and account isolation',async()=>{
  const {request,signIn}=fixtures();
  const phone=await signIn('first'),laptop=await signIn('first'),other=await signIn('second');
  let response=await request('item',phone,'PUT',{version:null,mutation:'one',item});
  assert.equal(response.status,200);
  const saved=await response.json();
  assert.equal((await (await request('list',laptop)).json()).items.length,1);
  assert.deepEqual((await (await request('item',laptop)).json()).item,item);
  assert.equal((await request('item',other)).status,404);
  assert.deepEqual((await (await request('list',other)).json()).items,[]);
  response=await request('item',laptop,'PUT',{version:saved.version,mutation:'two',item:{...item,name:'Updated chair'}});
  const updated=await response.json();
  assert.equal(response.status,200);
  assert.equal((await request('item',phone,'PUT',{version:saved.version,mutation:'old',item})).status,409);
  response=await request('item',phone,'DELETE',{version:updated.version,mutation:'three'});
  assert.equal(response.status,200);
  const deleted=await response.json();
  assert.equal(deleted.deleted,true);
  assert.equal((await (await request('item',laptop)).json()).deleted,true);
  assert.equal((await request('item',phone,'DELETE',{version:updated.version,mutation:'three'})).status,200);
  assert.equal((await request('item',phone,'PUT',{version:null,mutation:'stale',item})).status,409);
});
test('authorization, expiry, revocation, size and validation',async()=>{
  const {request,signIn,expire}=fixtures();
  assert.equal((await request('session','fake','POST',undefined,login)).status,401);
  const token=await signIn('first');
  assert.equal((await request('list','anything')).status,401);
  assert.equal((await request('list',token,'GET',undefined,'https://example.com')).status,403);
  assert.equal((await request('item',token,'GET',undefined,app,'../foreign')).status,400);
  assert.equal((await request('item',token,'PUT',{version:null,mutation:'bad',item:{...item,image:'data:text/html,hi'}})).status,400);
  assert.equal((await request('session',token,'DELETE')).status,204);
  assert.equal((await request('list',token)).status,401);
  const secondToken=await signIn('first');
  expire();
  assert.equal((await request('list',secondToken)).status,401);
});
