import {auth,db} from './account-firebase.js';
import {get,onValue,ref} from 'https://www.gstatic.com/firebasejs/10.8.0/firebase-database.js';

// Local game controls read the same protected role used by Nova. No admin key,
// display-name matching, or client-stored role grants are involved.
async function connected(){
  return new Promise(resolve=>{
    let done=false,unsubscribe=()=>{};
    const finish=value=>{if(done)return;done=true;clearTimeout(timer);unsubscribe();resolve(value)};
    const timer=setTimeout(()=>finish(false),5000);
    unsubscribe=onValue(ref(db,'.info/connected'),snapshot=>{if(snapshot.val()===true)finish(true)},()=>finish(false));
    if(done)unsubscribe();
  });
}
export async function scheduleOwnerAccess(){
  await auth.authStateReady();
  const user=auth.currentUser;
  if(!user||user.isAnonymous||!navigator.onLine||!await connected())return {owner:false};
  try{
    const role=await get(ref(db,'novaChatV2/roles/'+user.uid));
    const online=await get(ref(db,'.info/connected'));
    return {owner:auth.currentUser?.uid===user.uid&&online.val()===true&&navigator.onLine&&role.val()==='owner'};
  }catch{return {owner:false}}
}
