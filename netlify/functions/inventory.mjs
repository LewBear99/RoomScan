import {getStore} from '@netlify/blobs';
import {createInventoryHandler} from './lib/inventory-core.mjs';

const identityEndpoint='https://remarkable-marzipan-88933f.netlify.app/.netlify/identity/user';

export default async request => {
  const handle=createInventoryHandler({
    sessionStore:getStore({name:'roomscan-device-sessions',consistency:'strong'}),
    inventoryStore:getStore({name:'roomscan-private-inventory',consistency:'strong'}),
    async verifyIdentity(token) {
      const response=await fetch(identityEndpoint,{
        headers:{Authorization:'Bearer '+token},
        redirect:'error',cache:'no-store'
      });
      return response.ok ? response.json() : null;
    }
  });
  return handle(request);
};
