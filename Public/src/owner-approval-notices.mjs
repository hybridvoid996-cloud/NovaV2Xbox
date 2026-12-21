// One lightweight check while the owner's Nova page is visible.
export function startApprovalNotices({uid,request,open}) {
 if(!uid||window.__novaApprovalNotices)return;
 window.__novaApprovalNotices=true;
 const key='nova-approval-notices:'+uid;
 let seen;try{seen=new Set(JSON.parse(localStorage.getItem(key)||'[]'))}catch{seen=new Set()}
 let busy=false,notice;
 async function check(){
  if(busy||document.hidden)return;busy=true;
  try{
   const data=await request('accountApprovalAdmin');
   const fresh=(data.requests||[]).filter(p=>!seen.has(p.uid+':'+p.requestedAt));
   if(!fresh.length)return;
   for(const p of fresh)seen.add(p.uid+':'+p.requestedAt);
   try{localStorage.setItem(key,JSON.stringify([...seen].slice(-500)))}catch{}
   notice?.remove();notice=document.createElement('aside');notice.setAttribute('role','status');
   notice.style.cssText='position:fixed;top:16px;left:16px;z-index:2147483000;width:310px;max-width:calc(100vw - 32px);box-sizing:border-box;padding:16px;background:#0b0b0e;color:#fff;border:1px solid #ffffff25;border-radius:14px;box-shadow:0 12px 40px #0007;font:14px/1.45 system-ui';
   const title=document.createElement('strong'),copy=document.createElement('p'),button=document.createElement('button'),close=document.createElement('button');
   title.textContent='Account approval request';
   copy.textContent=fresh.length===1?fresh[0].name+' is waiting for your approval.':fresh.length+' people are waiting for your approval.';
   copy.style.cssText='margin:8px 20px 12px 0;color:#d0d0d6;overflow-wrap:anywhere';
   button.textContent='Review accounts';button.style.cssText='border:0;border-radius:8px;background:#f4f4f5;color:#111;padding:9px 12px;font:600 13px system-ui;cursor:pointer';
   button.onclick=()=>{notice.remove();open()};
   close.textContent='×';close.setAttribute('aria-label','Dismiss approval notification');close.style.cssText='position:absolute;right:10px;top:8px;border:0;background:none;color:#bbb;font-size:22px;cursor:pointer';close.onclick=()=>notice.remove();
   notice.append(title,copy,button,close);document.body.append(notice);
   if(!matchMedia('(prefers-reduced-motion: reduce)').matches)notice.animate([{opacity:0,transform:'translate(-12px,-8px)'},{opacity:1,transform:'none'}],{duration:220,easing:'ease-out'});
  }catch{/* Keep Nova usable during a temporary connection failure. */}finally{busy=false}
 }
 check();const timer=setInterval(check,20000);
 document.addEventListener('visibilitychange',check);
 window.addEventListener('pagehide',()=>{clearInterval(timer);document.removeEventListener('visibilitychange',check)},{once:true});
}
