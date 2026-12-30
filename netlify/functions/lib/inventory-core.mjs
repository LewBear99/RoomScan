import {createHash, randomBytes} from 'node:crypto';

const APP_ORIGIN = 'https://lewbear99.github.io';
const LOGIN_ORIGIN = 'https://remarkable-marzipan-88933f.netlify.app';
const ACCOUNT_ID = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
const ITEM_ID = /^[a-zA-Z0-9-]{1,100}$/;
const SESSION_TOKEN = /^[a-f0-9]{64}$/;
const MAX_ITEM_LENGTH = 1800000;
const MAX_SESSION_AGE = 30 * 86400000;

const digest = value => createHash('sha256').update(value).digest('hex');

function response(status, data, origin) {
  const headers = {'Cache-Control':'no-store','Vary':'Origin'};
  if (origin === APP_ORIGIN || origin === LOGIN_ORIGIN) {
    headers['Access-Control-Allow-Origin']=origin;
    headers['Access-Control-Allow-Methods']='GET, POST, PUT, DELETE, OPTIONS';
    headers['Access-Control-Allow-Headers']='Authorization, Content-Type';
    headers['Access-Control-Max-Age']='600';
  }
  return status===204 ? new Response(null,{status,headers}) : Response.json(data,{status,headers});
}

function validateItem(input,id) {
  if (!input || input.id!==id || typeof input.name!=='string' || !input.name.trim() || input.name.length>80 ||
      typeof input.image!=='string' || !/^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/.test(input.image) ||
      input.image.length>MAX_ITEM_LENGTH || !Number.isFinite(input.created)) return null;
  const item={id,name:input.name.trim(),image:input.image,created:input.created};
  for (const [key,maximum] of Object.entries({brand:70,category:60,condition:40,key:160,source:30,detected:80,detectedCategory:60,copiedFrom:100})) {
    if (typeof input[key]==='string') item[key]=input[key].slice(0,maximum);
  }
  if (Number.isSafeInteger(input.estimatedValueCents) && input.estimatedValueCents>=0 && input.estimatedValueCents<=99999999999)
    item.estimatedValueCents=input.estimatedValueCents;
  if (Number.isFinite(input.score) && input.score>=0 && input.score<=1) item.score=input.score;
  if (Array.isArray(input.box) && input.box.length===4 && input.box.every(n=>Number.isFinite(n)&&n>=0&&n<=1)) item.box=input.box;
  return item;
}

async function readBody(request) {
  if (!request.headers.get('Content-Type')?.startsWith('application/json')) throw new Error('Invalid JSON');
  const length=Number(request.headers.get('Content-Length'));
  if (length>MAX_ITEM_LENGTH+8192) throw new Error('Item too large');
  const text=await request.text();
  if (text.length>MAX_ITEM_LENGTH+8192) throw new Error('Item too large');
  return JSON.parse(text);
}

// The caller supplies site-scoped stores and a server-side Identity verifier.
// All keys derive from the verified account, never an account ID in a request.
export function createInventoryHandler({sessionStore, inventoryStore, verifyIdentity, now=Date.now}) {
  return async function handle(request) {
    const origin=request.headers.get('Origin');
    const send=(status,body)=>response(status,body,origin);
    if (origin!==APP_ORIGIN && origin!==LOGIN_ORIGIN) return send(403,{error:'Origin not allowed'});
    if (request.method==='OPTIONS') return send(204);
    const url=new URL(request.url);
    const action=url.searchParams.get('action');
    const token=request.headers.get('Authorization')?.match(/^Bearer ([^\s]{1,16384})$/)?.[1];
    if (!token) return send(401,{error:'Sign in to sync'});
    try {
      if (action==='session' && request.method==='POST' && origin===LOGIN_ORIGIN) {
        const identity=await verifyIdentity(token);
        if (!identity || !ACCOUNT_ID.test(identity.id) || identity.app_metadata?.provider!=='google' || !identity.confirmed_at)
          return send(401,{error:'Account verification failed'});
        const secret=randomBytes(32).toString('hex');
        const expires=now()+MAX_SESSION_AGE;
        await sessionStore.setJSON(digest(secret),{id:identity.id,expires},{onlyIfNew:true});
        return send(200,{token:secret,expires});
      }
      if (!SESSION_TOKEN.test(token)) return send(401,{error:'Sign in to sync'});
      const tokenKey=digest(token);
      const session=await sessionStore.get(tokenKey,{type:'json'});
      if (!session || session.expires<=now() || !ACCOUNT_ID.test(session.id)) return send(401,{error:'Sign in to sync'});
      if (action==='session' && request.method==='DELETE') {
        await sessionStore.delete(tokenKey);
        return send(204);
      }
      if (origin!==APP_ORIGIN) return send(403,{error:'Origin not allowed'});
      const prefix=session.id+'/';
      if (action==='list' && request.method==='GET') {
        const {blobs}=await inventoryStore.list({prefix});
        return send(200,{items:blobs.map(({key,etag})=>({id:key.slice(prefix.length),version:etag}))});
      }
      const id=url.searchParams.get('id');
      if (action!=='item' || !id || !ITEM_ID.test(id)) return send(400,{error:'Invalid item'});
      const key=prefix+id;
      if (request.method==='GET') {
        const entry=await inventoryStore.getWithMetadata(key,{type:'json'});
        return entry ? send(200,{version:entry.etag,...entry.data}) : send(404,{error:'Item not found'});
      }
      if (request.method!=='PUT' && request.method!=='DELETE') return send(405,{error:'Method not allowed'});
      let body;
      try { body=await readBody(request); } catch { return send(400,{error:'Invalid item request'}); }
      if (!body || !(body.version===null || typeof body.version==='string' && body.version.length<=150) ||
          typeof body.mutation!=='string' || !ITEM_ID.test(body.mutation)) return send(400,{error:'Invalid revision'});
      const current=await inventoryStore.getWithMetadata(key,{type:'json'});
      if (current?.data.mutation===body.mutation) return send(200,{version:current.etag,...current.data});
      const item=request.method==='PUT' ? validateItem(body.item,id) : null;
      if (request.method==='PUT' && !item) return send(400,{error:'Invalid item details'});
      if ((current?.etag || null)!==body.version) return send(409,{error:'Item changed on another device'});
      const record={item,deleted:request.method==='DELETE',mutation:body.mutation};
      const saved=await inventoryStore.setJSON(key,record,current?{onlyIfMatch:current.etag}:{onlyIfNew:true});
      if (!saved.modified) return send(409,{error:'Item changed on another device'});
      return send(200,{version:saved.etag,...record});
    } catch {
      return send(503,{error:'Sync unavailable. Your device copy is safe.'});
    }
  };
}
