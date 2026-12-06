export async function watchRobloxAccess(change){
 const [{auth,db},{onValue,ref},{control}]=await Promise.all([import('./account-firebase.js'),import('https://www.gstatic.com/firebasejs/10.8.0/firebase-database.js'),import('./control-client.js')]);
 let stops=[],revision=0;const clear=()=>{revision++;stops.forEach(stop=>stop());stops=[]};
 const authStop=auth.onAuthStateChanged(user=>{
  clear();change(false);if(!user)return;
  const check=async()=>{change(false);const current=++revision;try{await control('robloxAccess');if(current===revision&&auth.currentUser?.uid===user.uid)change(true)}catch{if(current===revision)change(false)}};
  stops=['novaChatV2/roles/','novaChatV2/staffAccess/','novaControl/siteBans/'].map(base=>onValue(ref(db,base+user.uid),check,check));
 });
 return ()=>{clear();authStop()};
}
