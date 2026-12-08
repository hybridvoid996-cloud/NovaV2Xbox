// Standing A-frame signs that advertise the bundles. Drawn once (no per-frame cost) and unlit.
import * as THREE from '/vendor/three/three.module.min.js';
import {BUNDLES} from './xmas-shop.mjs?v=2';

const short=n=>n>=1e6?(n/1e6).toFixed(n%1e6?1:0)+'M':n>=1e3?Math.round(n/1e3)+'K':String(n);
function fit(x,text,max,size,weight='900',family='"Barlow Condensed",system-ui'){let s=size;x.font=weight+' '+s+'px '+family;while(x.measureText(text).width>max&&s>10){s-=2;x.font=weight+' '+s+'px '+family}}

function face(b,names){const c=document.createElement('canvas');c.width=512;c.height=720;const x=c.getContext('2d'),w=512,h=720;
 const bg=x.createLinearGradient(0,0,0,h);bg.addColorStop(0,'#16213a');bg.addColorStop(1,'#080c16');x.fillStyle=bg;x.fillRect(0,0,w,h);
 // candy stripe border
 x.save();x.beginPath();x.rect(0,0,w,h);x.rect(18,18,w-36,h-36);x.clip('evenodd');for(let i=-h;i<w+h;i+=36){x.fillStyle=(i/36&1)?'#e5404b':'#f4f6fb';x.beginPath();x.moveTo(i,0);x.lineTo(i+18,0);x.lineTo(i+18-h,h);x.lineTo(i-h,h);x.fill()}x.restore();
 // snow
 for(let i=0;i<60;i++){const sx=30+((i*97)%452),sy=30+((i*151)%660),r=1+(i%3);x.fillStyle='rgba(255,255,255,'+(.15+(i%4)*.08)+')';x.beginPath();x.arc(sx,sy,r,0,7);x.fill()}
 x.textAlign='center';x.textBaseline='alphabetic';
 x.fillStyle='#8be0b4';x.font='800 26px system-ui';x.fillText((b.tag||'BUNDLE').toUpperCase(),w/2,84);
 x.fillStyle='#ffffff';fit(x,b.name.toUpperCase(),440,86,'italic 900');x.fillText(b.name.toUpperCase(),w/2,170);
 x.fillStyle='#ff8a92';x.font='800 30px system-ui';x.fillText(b.items.length+' ITEMS IN ONE',w/2,218);
 x.fillStyle='rgba(255,255,255,.82)';x.font='600 25px system-ui';names.slice(0,7).forEach((n,i)=>{x.fillText(n,w/2,276+i*38)});
 x.fillStyle='#e5404b';x.beginPath();x.roundRect(86,548,340,74,14);x.fill();x.fillStyle='#fff';x.font='900 44px system-ui';x.fillText(short(b.price)+' COINS',w/2,600);
 x.fillStyle='#c9d8f2';x.font='800 21px system-ui';x.fillText('MAIN MENU  →  SHOP  →  BUNDLES',w/2,672);
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t}

// spots: [[x,z,facingAngle]]; nameOf(id) → item name
export function buildBundleSigns(scene,park,spots,nameOf=id=>id){const b=BUNDLES[0];if(!b)return [];
 const tex=face(b,b.items.map(nameOf)),mat=new THREE.MeshBasicMaterial({map:tex,toneMapped:false}),back=new THREE.MeshBasicMaterial({color:0x1a2236});
 const frameM=new THREE.MeshLambertMaterial({color:0x2a1d16}),panel=new THREE.PlaneGeometry(1.5,2.1),leg=new THREE.BoxGeometry(.07,2.3,.07);
 return spots.map(([x,z,ry])=>{const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=ry;
  for(const s of [1,-1]){const p=new THREE.Group();p.position.set(0,1.1,0);p.rotation.x=-s*.22;
   const f=new THREE.Mesh(panel,mat);f.position.z=s*.24;if(s<0)f.rotation.y=Math.PI;p.add(f);
   const bk=new THREE.Mesh(panel,back);bk.position.z=s*.235;if(s>0)bk.rotation.y=Math.PI;p.add(bk);
   for(const lx of [-.76,.76]){const l=new THREE.Mesh(leg,frameM);l.position.set(lx,-.02,s*.24);p.add(l)}g.add(p)}
  scene.add(g);park.addCircle?.(x,z,.8);return g})}
