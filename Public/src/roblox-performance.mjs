const KEY='nova-roblox-performance';
export function laptopRenderScale(width,height,dpr=1,low=false){
 const ratio=Number.isFinite(dpr)&&dpr>0?dpr:1;
 return Math.max(.1,Math.min(1,(low?720:960)/Math.max(1,width),(low?405:540)/Math.max(1,height))/ratio);
}
export function performanceURL(href,enabled,{width,height,dpr,low=false}={}){
 const url=new URL(href);
 if(enabled){url.searchParams.set('novaPerformance','1');url.searchParams.set('renderScale',String(laptopRenderScale(width||960,height||540,dpr,low)));if(low)url.searchParams.set('novaQuality','low');else url.searchParams.delete('novaQuality')}
 else{url.searchParams.delete('novaPerformance');url.searchParams.delete('renderScale');url.searchParams.delete('novaQuality')}
 return url;
}
export function mountRobloxPerformance(){
 const url=new URL(location.href);let saved='';try{saved=localStorage.getItem(KEY)||''}catch{}
 const enabled=url.searchParams.has('novaPerformance')?url.searchParams.get('novaPerformance')==='1':['1','low'].includes(saved);
 const low=url.searchParams.get('novaQuality')==='low'||(!url.searchParams.has('novaPerformance')&&saved==='low');
 const dims=()=>({width:innerWidth,height:innerHeight,dpr:devicePixelRatio,low});
 // The stock player reads renderScale when creating its canvas. Set it before
 // the player loads, leaving CSS coordinates and mouse input unchanged.
 if(enabled)history.replaceState(history.state,'',performanceURL(location.href,true,dims()));
 const box=document.createElement('details');box.setAttribute('aria-label','Roblox performance settings');
 box.style.cssText='position:fixed;right:12px;bottom:12px;z-index:2147483646;color:#fff;background:#141416ed;border:1px solid #ffffff30;border-radius:12px;padding:10px 12px;font:12px/1.5 system-ui;max-width:min(280px,calc(100vw - 48px));box-shadow:0 6px 24px #0005';
 const summary=document.createElement('summary');summary.textContent='Performance · '+(enabled?(low?'Low':'Laptop'):'Standard');summary.style.cssText='cursor:pointer;list-style:none;font-weight:600';
 const copy=document.createElement('p');copy.textContent='Laptop mode lowers rendering resolution to reduce graphics load. It can help with stuttering, but cannot fix every freeze. Changing mode reloads the game.';
 const button=document.createElement('button');button.type='button';button.textContent=enabled?'Use standard mode':'Enable laptop mode';button.style.cssText='padding:9px 12px;border:0;border-radius:8px;background:#fff;color:#111;cursor:pointer;font:inherit';
 button.onclick=()=>{try{localStorage.setItem(KEY,enabled?'0':'1')}catch{}button.disabled=true;location.assign(performanceURL(location.href,!enabled,dims()).href)};
 const select=document.createElement('select');select.setAttribute('aria-label','Graphics quality');for(const [value,label]of [['standard','Standard · full resolution'],['laptop','Laptop · up to 960 × 540'],['low','Low · up to 720 × 405']]){const option=document.createElement('option');option.value=value;option.textContent=label;select.append(option)}select.value=enabled?(low?'low':'laptop'):'standard';select.style.cssText='width:100%;padding:9px;background:#242628;color:white;border:1px solid #ffffff25;border-radius:8px;margin:0 0 10px';button.textContent='Apply quality';button.onclick=()=>{const mode=select.value;try{localStorage.setItem(KEY,mode==='standard'?'0':mode==='low'?'low':'1')}catch{}location.assign(performanceURL(location.href,mode!=='standard',{...dims(),low:mode==='low'}).href)};
 const fps=document.createElement('span');fps.textContent='— FPS';fps.title='Browser display frame rate. Roblox’s internal game FPS may differ.';fps.style.cssText='position:fixed;right:12px;top:12px;z-index:2147483645;background:#101214df;color:#c6f1d8;border:1px solid #ffffff20;border-radius:8px;padding:6px 9px;font:600 11px system-ui;pointer-events:none';fps.setAttribute('aria-label','Browser display FPS');document.body.append(fps);
 let raf=0,frames=0,from=performance.now();const tick=now=>{if(document.hidden){frames=0;from=now}else{frames++;if(now-from>=1000){fps.textContent=Math.round(frames*1000/(now-from))+' FPS · display';frames=0;from=now}}raf=requestAnimationFrame(tick)};raf=requestAnimationFrame(tick);
 box.append(summary,copy,select,button);document.body.append(box);
 return {enabled,dispose:()=>{cancelAnimationFrame(raf);fps.remove();box.remove()}};
}
