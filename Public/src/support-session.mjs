export async function recoveryPersistence(auth,sdk){
 try{await sdk.setPersistence(auth,sdk.browserLocalPersistence)}
 catch(error){if(!/storage|persist|quota|unsupported/i.test(String(error.code||'')+' '+String(error.message||'')))throw error;await sdk.setPersistence(auth,sdk.browserSessionPersistence)}
}
export function cacheRecoveredIdentity(user,storage,session,now=Date.now()){
 const apply=(target,op,key,value)=>{try{target[op](key,value)}catch{}};
 apply(storage,'setItem','nova_user',user.uid);apply(storage,'setItem','nova_account_version','2');
 for(const key of ['nova_username','nova-login-handoff-signed-out','nova-support-room-v1'])apply(storage,'removeItem',key);
 for(const key of ['nova-support-room-v1','nova-adding-account','nova-login-main-unavailable','nova-login-failed-at','nova-login-handoff-attempted'])apply(session,'removeItem',key);
 apply(session,'setItem','nova-manual-account-once','true');
 apply(session,'setItem','nova-account-arrival',String(now));
}
