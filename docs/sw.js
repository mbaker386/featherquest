const version="3215844cf95ceb";
const files=[
  "app.js",
  "art/birds-0.webp",
  "art/birds-1.webp",
  "art/birds-2.webp",
  "art/birds-3.webp",
  "art/birds-4.webp",
  "art/birds-5.webp",
  "art/chicks-0.webp",
  "art/chicks-1.webp",
  "art/chicks-2.webp",
  "art/chicks-3.webp",
  "art/chicks-4.webp",
  "art/chicks-5.webp",
  "art/icon-180.png",
  "art/icon-192.png",
  "art/icon-512.png",
  "art/items-0.webp",
  "art/items-1.webp",
  "art/items-2.webp",
  "art/items-3.webp",
  "art/jungle.webp",
  "art/logo.webp",
  "art/nests-0.webp",
  "art/nests-1.webp",
  "art/nests-2.webp",
  "art/nests-3.webp",
  "art/nests-4.webp",
  "art/nests-5.webp",
  "art/toucan.webp",
  "art/worlds-0.webp",
  "art/worlds-1.webp",
  "art/worlds-2.webp",
  "art/worlds-3.webp",
  "art/worlds-4.webp",
  "art/worlds-5.webp",
  "calls/a001.mp3",
  "calls/a002.mp3",
  "calls/a004.mp3",
  "calls/a005.mp3",
  "calls/a007.mp3",
  "calls/a008.mp3",
  "calls/a009.mp3",
  "calls/a105.mp3",
  "calls/a111.mp3",
  "calls/a120.mp3",
  "calls/a131.mp3",
  "calls/a132.mp3",
  "calls/a135.mp3",
  "calls/a201.mp3",
  "calls/a202.mp3",
  "calls/a203.mp3",
  "calls/a207.mp3",
  "calls/a208.mp3",
  "calls/a209.mp3",
  "calls/a302.mp3",
  "calls/a314.mp3",
  "calls/a316.mp3",
  "calls/a317.mp3",
  "calls/a321.mp3",
  "calls/a328.mp3",
  "calls/a400.mp3",
  "calls/a402.mp3",
  "calls/a403.mp3",
  "calls/a404.mp3",
  "calls/a406.mp3",
  "calls/a407.mp3",
  "calls/a501.mp3",
  "calls/a503.mp3",
  "calls/a504.mp3",
  "calls/a507.mp3",
  "calls/a509.mp3",
  "calls/barred.mp3",
  "calls/duck.mp3",
  "calls/falcon.mp3",
  "calls/fish-eagle.mp3",
  "calls/hawk.mp3",
  "calls/hoopoe.mp3",
  "calls/hornbill.mp3",
  "calls/oropendola.mp3",
  "calls/ptarmigan.mp3",
  "calls/quetzal.mp3",
  "calls/solitaire.mp3",
  "calls/toucan.mp3",
  "field-guide.js",
  "fonts/400.woff",
  "fonts/700.woff",
  "fonts/OFL-Baloo.txt",
  "fonts/OFL-Nunito.txt",
  "fonts/title.woff",
  "index.html",
  "manifest.webmanifest",
  "miss.mp3",
  "photos.js",
  "questions.js",
  "reward.mp3",
  "style.css"
];

const root=self.registration.scope;
const prefix='featherquest:'+root+':';
const cacheID=prefix+version;
self.addEventListener('install',e=>e.waitUntil((async()=>{
  const cache=await caches.open(cacheID);
  for(let i=0;i<files.length;i+=6){
    await cache.addAll(files.slice(i,i+6).map(f=>new Request(new URL(f,root),{cache:'reload'})));
  }
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  for(const k of await caches.keys()) if(k.startsWith(prefix) && k!==cacheID) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('message',e=>{
  if(e.data==='ready') e.waitUntil((async()=>{
    const cache=await caches.open(cacheID);
    e.ports[0].postMessage((await cache.keys()).length===files.length);
  })());
});
// Safari may begin media playback with a small Range probe, even offline.
async function partial(content,range){
  const bytes=await content.arrayBuffer(), length=bytes.byteLength;
  const match=/^bytes=([0-9]*)-([0-9]*)$/.exec(range);
  if(!match) return new Response(bytes,{headers:content.headers});
  const start=match[1]?Number(match[1]):Math.max(0,length-Number(match[2]));
  const end=match[1] && match[2]?Math.min(Number(match[2]),length-1):length-1;
  if(start>end || start>=length) return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+length}});
  return new Response(bytes.slice(start,end+1),{status:206,headers:{
    'Content-Range':'bytes '+start+'-'+end+'/'+length, 'Content-Length':String(end-start+1),
    'Content-Type':content.headers.get('Content-Type')||'audio/mpeg','Accept-Ranges':'bytes'
  }});
}
self.addEventListener('fetch',e=>{
  const req=e.request;
  if(req.method!=='GET' || !req.url.startsWith(root)) return;
  const name=req.url.slice(root.length).split(/[?#]/)[0] || 'index.html';
  if(!files.includes(name)) return;
  e.respondWith((async()=>{
    const cache=await caches.open(cacheID);
    const content=await cache.match(new URL(name,root));
    if(!content) return fetch(req);
    const range=req.headers.get('Range');
    return range?partial(content,range):content;
  })());
});
