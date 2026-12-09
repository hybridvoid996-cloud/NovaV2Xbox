const KEY='nova-roblox-performance';
export function laptopRenderScale(width,height,dpr=1){
 const ratio=Number.isFinite(dpr)&&dpr>0?dpr:1;
 return Math.max(.1,Math.min(1,960/Math.max(1,width),540/Math.max(1,height))/ratio);
}
export function performanceURL(href,enabled,{width,height,dpr}={}){
 const url=new URL(href);
 if(enabled){url.searchParams.set('novaPerformance','1');url.searchParams.set('renderScale',String(laptopRenderScale(width||960,height||540,dpr)))}
 else{url.searchParams.delete('novaPerformance');url.searchParams.delete('renderScale')}
 return url;
}
export function mountRobloxPerformance(){
 const url=new URL(location.href);let saved=false;try{saved=localStorage.getItem(KEY)==='1'}catch{}
 const enabled=url.searchParams.has('novaPerformance')?url.searchParams.get('novaPerformance')==='1':saved;
 const dims=()=>({width:innerWidth,height:innerHeight,dpr:devicePixelRatio});
 // The stock player reads renderScale when creating its canvas. Set it before
 // the player loads, leaving CSS coordinates and mouse input unchanged.
 if(enabled)history.replaceState(history.state,'',performanceURL(location.href,true,dims()));
 const box=document.createElement('details');box.setAttribute('aria-label','Roblox performance settings');
 box.style.cssText='position:fixed;right:12px;bottom:12px;z-index:2147483646;color:#fff;background:#141416ed;border:1px solid #ffffff30;border-radius:12px;padding:10px 12px;font:12px/1.5 system-ui;max-width:min(280px,calc(100vw - 48px));box-shadow:0 6px 24px #0005';
 const summary=document.createElement('summary');summary.textContent='Performance: '+(enabled?'Laptop':'Standard');summary.style.cursor='pointer';
 const copy=document.createElement('p');copy.textContent='Laptop mode lowers rendering resolution to reduce graphics load. It can help with stuttering, but cannot fix every freeze. Changing mode reloads the game.';
 const button=document.createElement('button');button.type='button';button.textContent=enabled?'Use standard mode':'Enable laptop mode';button.style.cssText='padding:9px 12px;border:0;border-radius:8px;background:#fff;color:#111;cursor:pointer;font:inherit';
 button.onclick=()=>{try{localStorage.setItem(KEY,enabled?'0':'1')}catch{}button.disabled=true;location.assign(performanceURL(location.href,!enabled,dims()).href)};
 box.append(summary,copy,button);document.body.append(box);
 return {enabled,dispose:()=>box.remove()};
}
