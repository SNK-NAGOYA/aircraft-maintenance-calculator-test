'use strict';
const VERSION = '2.8.1';
const CACHE_PREFIX = 'amc-shell:' + self.registration.scope + ':';
const CACHE = CACHE_PREFIX + VERSION;
const url = path => new URL(path, self.registration.scope).href;
const SHELL = url('index.html');
const ASSETS = ['pwa.js','analytics.js','manifest.json','icons/favicon.png?v=2.8.1','icons/apple-touch-icon.png?v=2.8.1','icons/icon-192.png?v=2.8.1','icons/icon-512.png?v=2.8.1','icons/header-calculator.png?v=2.8.1','icons/header-helicopter.png?v=2.8.1'].map(url);
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const requests = [SHELL,...ASSETS];
    const responses = await Promise.all(requests.map(u=>fetch(u,{cache:'reload'})));
    if(responses.some(r=>!r.ok)) throw Error('Incomplete app files');
    // Avoid installing an inconsistent release while Pages is deploying.
    if(!(await responses[0].clone().text()).includes('name="amc-version" content="'+VERSION+'"')) throw Error('Version mismatch');
    if(!(await responses[1].clone().text()).includes("const APP_VERSION = '"+VERSION+"';")) throw Error('Version mismatch');
    const cache=await caches.open(CACHE);
    await Promise.all(requests.map((u,i)=>cache.put(u,responses[i])));
  })());
});
self.addEventListener('activate', event => {
  event.waitUntil((async()=>{
    await self.clients.claim();
    await Promise.all((await caches.keys()).filter(k=>k.startsWith(CACHE_PREFIX)&&k!==CACHE).map(k=>caches.delete(k)));
  })());
});
self.addEventListener('message',event=>{
  if(event.data==='GET_VERSION'&&event.ports[0])event.ports[0].postMessage(VERSION);
  if(event.data?.type==='ACTIVATE_UPDATE'&&event.data.version===VERSION)event.waitUntil(self.skipWaiting());
});
self.addEventListener('fetch',event=>{
  const r=event.request;
  if(r.method!=='GET')return;
  const u=new URL(r.url);
  if(u.origin!==self.location.origin||!u.href.startsWith(self.registration.scope))return;
  // Never cache version checks or worker scripts.
  if(u.pathname===new URL(url('version.json')).pathname||u.pathname===new URL(url('sw.js')).pathname)return;
  if(r.mode==='navigate'&&(u.pathname===new URL(self.registration.scope).pathname||u.pathname===new URL(SHELL).pathname)){
    event.respondWith((async()=>{const c=await caches.open(CACHE);return (await c.match(SHELL))||fetch(r);})());
  }else if(ASSETS.includes(u.href)){
    event.respondWith((async()=>{const c=await caches.open(CACHE);return (await c.match(r))||fetch(r);})());
  }
});
