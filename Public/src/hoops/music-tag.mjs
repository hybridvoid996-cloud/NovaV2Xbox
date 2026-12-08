// "Now playing" tag over a player's head while they listen to Nova Music. A glowing pill in the colours of the album
// cover: the cover spins as a record on the left, the song and artist on the right, little EQ bars bounce and music
// notes float off it. Everyone in the park sees it.
// Song data that crosses the network: {n:title, a:artist, c:['#rrggbb','#rrggbb'], i:'data:image/jpeg;base64,...'|''}.
// The cover is sent as a tiny picture made here, so nobody's game loads outside image links.
import * as THREE from '/vendor/three/three.module.min.js';

const HEX=/^#[0-9a-f]{6}$/i;
const clean=(s,n)=>String(s||'').replace(/[\u0000-\u001f\u007f]/g,'').trim().slice(0,n);

// What Nova Music is playing right now (Nova Hoops runs inside the Nova page). Null when paused or not playing.
export function readNowPlaying(){for(const w of [window.parent,window.top,window]){try{const a=w?.NovaMusic?.activity;if(a&&a.name)return {name:clean(a.name,80),artist:clean(a.artist,60),art:typeof a.art==='string'?a.art:''}}catch{}}return null}
// listen for song changes on the Nova page as well as polling
export function onNowPlayingChange(cb){const off=[];for(const w of new Set([window.parent,window.top])){try{if(w&&w!==window){w.addEventListener('nova-music-activity',cb);off.push(()=>w.removeEventListener('nova-music-activity',cb))}}catch{}}return ()=>off.forEach(f=>f())}

// ---------- colours from the album cover ----------
const hex=(r,g,b)=>'#'+[r,g,b].map(v=>Math.max(0,Math.min(255,Math.round(v))).toString(16).padStart(2,'0')).join('');
function hsl2rgb(h,s,l){const k=n=>(n+h*12)%12,a=s*Math.min(l,1-l),f=n=>l-a*Math.max(-1,Math.min(k(n)-3,9-k(n),1));return [f(0)*255,f(8)*255,f(4)*255]}
function rgb2hsl(r,g,b){r/=255;g/=255;b/=255;const mx=Math.max(r,g,b),mn=Math.min(r,g,b),l=(mx+mn)/2;if(mx===mn)return [0,0,l];const d=mx-mn,s=l>.5?d/(2-mx-mn):d/(mx+mn);let h=mx===r?(g-b)/d+(g<b?6:0):mx===g?(b-r)/d+2:(r-g)/d+4;return [h/6,s,l]}
// make a colour vivid enough to glow but not neon-white
const vivid=([h,s,l])=>hex(...hsl2rgb(h,Math.max(.55,Math.min(1,s*1.25)),Math.max(.42,Math.min(.62,l))));
function hashColors(text){let h=2166136261;for(const ch of text)h=Math.imul(h^ch.charCodeAt(0),16777619);const a=((h>>>0)%360)/360;return [vivid([a,.8,.55]),vivid([(a+.12+((h>>>9)%20)/100)%1,.8,.5])]}
// the two strongest colours in the picture (by how much of it they cover and how colourful they are)
export function paletteOf(img){const c=document.createElement('canvas');c.width=c.height=28;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(img,0,0,28,28);const d=g.getImageData(0,0,28,28).data;
 const bins=new Map();for(let i=0;i<d.length;i+=4){const [h,s,l]=rgb2hsl(d[i],d[i+1],d[i+2]);if(l<.08||l>.95)continue;const b=Math.round(h*18)%18,w=.15+s*(1-Math.abs(l-.5)*1.6);const o=bins.get(b)||{w:0,h:0,s:0,l:0};o.w+=w;o.h+=h*w;o.s+=s*w;o.l+=l*w;bins.set(b,o)}
 const top=[...bins.entries()].sort((a,b)=>b[1].w-a[1].w);if(!top.length)return null;const pick=o=>[o.h/o.w,o.s/o.w,o.l/o.w];
 const first=top[0];let second=top.find(([b])=>{const d=Math.abs(b-first[0]);return Math.min(d,18-d)>=2})||top[1]||first;
 const a=pick(first[1]),b=pick(second[1]);if(second===first)b[0]=(b[0]+.08)%1;return [vivid(a),vivid(b)]}
function loadImg(src,cors){return new Promise(res=>{const i=new Image();if(cors)i.crossOrigin='anonymous';i.decoding='async';i.onload=()=>res(i);i.onerror=()=>res(null);i.src=src;setTimeout(()=>res(null),6000)})}
// a small copy of the cover we can send to everyone (null if the picture won't let us read it)
function thumbOf(img){try{const c=document.createElement('canvas');c.width=c.height=40;c.getContext('2d').drawImage(img,0,0,40,40);const u=c.toDataURL('image/jpeg',.72);return u.length<5000?u:''}catch{return ''}}
const SONGS=new Map();
// turns what Nova Music says into the song data we send: {n,a,c,i}
export async function songData(np){if(!np)return null;const key=np.name+'|'+np.artist+'|'+np.art;if(SONGS.has(key))return SONGS.get(key);
 let c=null,i='';if(np.art){let img=await loadImg(np.art,true);if(img){try{c=paletteOf(img);i=thumbOf(img)}catch{c=null;i=''}}}
 const out={n:np.name,a:np.artist,c:c||hashColors(np.name+np.artist),i};SONGS.set(key,out);if(SONGS.size>30)SONGS.delete(SONGS.keys().next().value);return out}
// check song data from another player before drawing it
export function cleanSong(m){if(!m||typeof m!=='object')return null;const n=clean(m.n,80);if(!n)return null;const c=Array.isArray(m.c)?m.c.filter(x=>typeof x==='string'&&HEX.test(x)).slice(0,2):[];
 const i=typeof m.i==='string'&&m.i.length<6000&&/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(m.i)?m.i:'';return {n,a:clean(m.a,60),c:c.length===2?c:hashColors(n),i}}

// ---------- the tag ----------
let SOFT=null,NOTE=null;
const soft=()=>SOFT||=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d'),gr=g.createRadialGradient(64,64,0,64,64,64);gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(.35,'rgba(255,255,255,.35)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(0,0,128,128);return new THREE.CanvasTexture(c)})();
const note=()=>NOTE||=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d');g.fillStyle='#fff';g.shadowColor='#fff';g.shadowBlur=6;g.font='900 48px system-ui,"Segoe UI Symbol"';g.textAlign='center';g.textBaseline='middle';g.fillText('♪',30,34);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t})();

const W=1024,H=256;
function fitText(g,text,max){if(g.measureText(text).width<=max)return text;let s=text;while(s.length>1&&g.measureText(s+'…').width>max)s=s.slice(0,-1);return s+'…'}
function draw(g,t,song,cover){const [c1,c2]=song.c;g.clearRect(0,0,W,H);
 const x0=26,y0=34,pw=W-52,ph=H-68,r=ph/2;
 // glowing pill in the album colours, darkened so the words stay readable
 g.save();g.shadowColor=c1;g.shadowBlur=36;const bg=g.createLinearGradient(x0,0,x0+pw,0);const sh=(Math.sin(t*.8)+1)/2;bg.addColorStop(0,c1);bg.addColorStop(.45+sh*.2,c2);bg.addColorStop(1,c1);g.fillStyle=bg;g.beginPath();g.roundRect(x0,y0,pw,ph,r);g.fill();g.restore();
 const dk=g.createLinearGradient(0,y0,0,y0+ph);dk.addColorStop(0,'rgba(8,6,14,.28)');dk.addColorStop(1,'rgba(8,6,14,.6)');g.fillStyle=dk;g.beginPath();g.roundRect(x0,y0,pw,ph,r);g.fill();
 // light sweeping across
 const sx=x0+((t*.35)%1.4-.2)*pw;const sw=g.createLinearGradient(sx-120,0,sx+120,0);sw.addColorStop(0,'rgba(255,255,255,0)');sw.addColorStop(.5,'rgba(255,255,255,.16)');sw.addColorStop(1,'rgba(255,255,255,0)');g.save();g.beginPath();g.roundRect(x0,y0,pw,ph,r);g.clip();g.fillStyle=sw;g.fillRect(x0,y0,pw,ph);g.restore();
 g.lineWidth=4;const rim=g.createLinearGradient(x0,0,x0+pw,0);rim.addColorStop(0,c2);rim.addColorStop(.5,'rgba(255,255,255,.9)');rim.addColorStop(1,c1);g.strokeStyle=rim;g.beginPath();g.roundRect(x0,y0,pw,ph,r);g.stroke();
 // the record: cover art in the middle of a spinning vinyl
 const cx=x0+r,cy=y0+r,rr=r-14;g.save();g.translate(cx,cy);g.rotate(t*1.6);g.fillStyle='#09090c';g.beginPath();g.arc(0,0,rr,0,Math.PI*2);g.fill();
 g.strokeStyle='rgba(255,255,255,.08)';g.lineWidth=2;for(let k=rr-6;k>rr*.72;k-=7){g.beginPath();g.arc(0,0,k,0,Math.PI*2);g.stroke()}
 g.save();g.beginPath();g.arc(0,0,rr*.7,0,Math.PI*2);g.clip();if(cover)g.drawImage(cover,-rr*.7,-rr*.7,rr*1.4,rr*1.4);else{const lb=g.createLinearGradient(-rr,0,rr,0);lb.addColorStop(0,c1);lb.addColorStop(1,c2);g.fillStyle=lb;g.fillRect(-rr,-rr,rr*2,rr*2)}g.restore();
 g.fillStyle='#09090c';g.beginPath();g.arc(0,0,6,0,Math.PI*2);g.fill();g.strokeStyle='rgba(255,255,255,.25)';g.lineWidth=3;g.beginPath();g.arc(0,0,rr*.7,0,Math.PI*2);g.stroke();g.restore();
 // EQ bars on the right
 const bx=x0+pw-r-34,by=cy+30;for(let i=0;i<5;i++){const hgt=16+Math.abs(Math.sin(t*(5+i*1.7)+i*1.3))*52;const bg2=g.createLinearGradient(0,by-hgt,0,by);bg2.addColorStop(0,'#fff');bg2.addColorStop(1,i%2?c2:c1);g.fillStyle=bg2;g.beginPath();g.roundRect(bx+i*15-30,by-hgt,10,hgt,4);g.fill()}
 // words
 const tx=x0+r*2+10,tw=bx-60-tx;g.textBaseline='alphabetic';g.textAlign='left';
 g.fillStyle='rgba(255,255,255,.72)';g.font='800 26px system-ui,sans-serif';g.fillText('♪  NOW PLAYING',tx,y0+48);
 g.fillStyle='#fff';g.font='900 50px system-ui,sans-serif';g.shadowColor='rgba(0,0,0,.5)';g.shadowBlur=8;g.fillText(fitText(g,song.n,tw),tx,y0+104);
 g.shadowBlur=0;g.fillStyle='rgba(255,255,255,.82)';g.font='600 32px system-ui,sans-serif';g.fillText(fitText(g,song.a||'Nova Music',tw),tx,y0+148)}

export function makeMusicTag(){const group=new THREE.Group();
 const c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d');const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=4;
 const plate=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,transparent:true,depthWrite:false,fog:false,toneMapped:false}));plate.scale.set(2.6,.65,1);plate.renderOrder=5;group.add(plate);
 const glow=new THREE.Sprite(new THREE.SpriteMaterial({map:soft(),color:0xffffff,transparent:true,opacity:.4,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));glow.scale.set(3.6,1.4,1);glow.renderOrder=4;group.add(glow);
 const notes=[];for(let i=0;i<3;i++){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:note(),transparent:true,depthWrite:false,fog:false,opacity:0}));s.scale.setScalar(.3);s.userData.ph=i/3;group.add(s);notes.push(s)}
 let song=null,key='',cover=null,last=-1,born=-1;const col1=new THREE.Color(),col2=new THREE.Color();
 return {group,
  set(s){const k=s?s.n+'|'+s.a+'|'+s.c.join()+'|'+s.i.length:'';if(k===key)return;key=k;song=s;cover=null;last=-1;born=-1;if(!s)return;col1.set(s.c[0]);col2.set(s.c[1]);glow.material.color.copy(col1);notes.forEach((n,i)=>n.material.color.copy(i%2?col2:col1));
   if(s.i){const img=new Image();img.onload=()=>{if(song===s){cover=img;last=-1}};img.src=s.i}},
  tick(t,y){group.visible=!!song;if(!song)return;if(born<0)born=t;const pop=Math.min(1,(t-born)/.35),s=pop<1?pop*(1+.25*Math.sin(pop*Math.PI)):1;
   group.position.y=y+Math.sin(t*2)*.05;plate.scale.set(2.6*s,.65*s,1);glow.material.opacity=(.28+.12*Math.sin(t*3))*s;
   notes.forEach(n=>{const k=(t*.45+n.userData.ph)%1;n.position.set(1.15+Math.sin(k*6+n.userData.ph*9)*.18,.1+k*.9,0);n.material.opacity=Math.sin(k*Math.PI)*.9*s;n.material.rotation=Math.sin(k*5)*.4});
   // redraw ~12 times a second for the spinning record and bars
   if(t-last>.08){last=t;draw(g,t,song,cover);tex.needsUpdate=true}},
  dispose(){group.parent?.remove(group);tex.dispose();plate.material.dispose();glow.material.dispose();for(const n of notes)n.material.dispose()}}}
