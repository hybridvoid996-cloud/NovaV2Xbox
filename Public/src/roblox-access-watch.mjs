export async function watchRobloxAccess(change){
 const [{auth,db},{onValue,ref},{control}]=await Promise.all([import('./account-firebase.js'),import('https://www.gstatic.com/firebasejs/10.8.0/firebase-database.js'),import('./control-client.js')]);
 let stops=[],revision=0,timer;const clear=()=>{clearInterval(timer);revision++;stops.forEach(stop=>stop());stops=[]};
 const authStop=auth.onAuthStateChanged(user=>{
  clear();change(false);if(!user)return;
  let running=false,again=false;const check=async()=>{if(auth.currentUser?.uid!==user.uid)return;if(running){again=true;return}running=true;const current=++revision;try{const status=await control('robloxAccessStatus');if(current===revision&&auth.currentUser?.uid===user.uid)change(status.allowed===true,{...status,uid:user.uid})}catch{if(current===revision)change(false)}finally{running=false;if(again){again=false;void check()}}};
  timer=setInterval(check,30000);const visible=()=>{if(!document.hidden)void check()};document.addEventListener('visibilitychange',visible);stops.push(()=>document.removeEventListener('visibilitychange',visible));void check();
  stops.push(onValue(ref(db,'novaControl/robloxAvailability'),check,()=>{}));
  stops.push(...['novaChatV2/roles/','novaChatV2/staffAccess/','novaControl/siteBans/'].map(base=>onValue(ref(db,base+user.uid),check,check)));
 });
 return ()=>{clear();authStop()};
}
