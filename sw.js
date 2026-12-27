const CACHE_NAME="la-reference-shell-v7";
const APP_SHELL=[
  "/",
  "/index.html",
  "/style.css",
  "/app.js",
  "/support-fees.js",
  "/manifest.webmanifest",
  "/icons/icon.svg"
];

self.addEventListener("install",event=>{
  event.waitUntil((async()=>{
    const cache=await caches.open(CACHE_NAME);
    await Promise.allSettled(APP_SHELL.map(async url=>{
      const response=await fetch(url,{cache:"reload"});
      if(response.ok)await cache.put(url,response);
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate",event=>{
  event.waitUntil((async()=>{
    const keys=await caches.keys();
    await Promise.all(keys.filter(key=>key.startsWith("la-reference-shell-")&&key!==CACHE_NAME).map(key=>caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch",event=>{
  const req=event.request;
  const url=new URL(req.url);
  if(req.method!=="GET"||url.origin!==self.location.origin||url.pathname.startsWith("/functions/"))return;
  if(req.mode==="navigate"){
    event.respondWith(fetch(req).then(res=>{
      if(res.ok){const copy=res.clone();caches.open(CACHE_NAME).then(cache=>cache.put("/index.html",copy));}
      return res;
    }).catch(async()=>{
      const cache=await caches.open(CACHE_NAME);
      return (await cache.match("/index.html"))||Response.error();
    }));
    return;
  }
  event.respondWith((async()=>{
    const cache=await caches.open(CACHE_NAME);
    const cached=await cache.match(req,{ignoreSearch:true});
    if(cached){
      event.waitUntil(fetch(req).then(res=>{
        if(res.ok)return cache.put(url.pathname,res.clone());
      }).catch(()=>{}));
      return cached;
    }
    try{
      const res=await fetch(req);
      if(res.ok)cache.put(url.pathname,res.clone()).catch(()=>{});
      return res;
    }catch(_){return Response.error();}
  })());
});