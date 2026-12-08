// Network failures must never be mistaken for an expired Roblox credential.
// Injected into the existing host so the engine and its cookie jar stay intact.
export async function validateRobloxSessionCandidate(value,manual,{savedSession,storeSession,forgetSession,check,previousManual}){
 const previous=savedSession();
 storeSession(value,manual);
 try{
  const status=await check();
  if(status===200)return true;
  if(status!==401)throw Error('Roblox could not verify the connection right now. Your saved session has been kept. Please retry.');
  if(previous&&previous!==value)storeSession(previous,previousManual);
  else forgetSession();
  return false;
 }catch(error){
  if(previous)storeSession(previous,previousManual);else forgetSession();
  throw error;
 }
}
export function patchRobloxSessionValidation(source){
 const old='async function trySession(value, manual) {\n  storeSession(value, manual);\n  if (await sessionAccepted()) return true;\n  forgetSession();\n  return false;\n}';
 const replacement=`${validateRobloxSessionCandidate.toString()}\nasync function trySession(value, manual) {
  return validateRobloxSessionCandidate(value,manual,{savedSession,storeSession,forgetSession,previousManual:localStorage.getItem(MANUAL_KEY)==='1',check:async()=>{const result=await upstream({url:SESSION_CHECK,method:'GET',headers:[],body:null});return result.status}});
}`;
 const original=source.includes(old)?old:old.replaceAll('\n','\r\n');
 return source.replace(original,replacement).replace('catch{forgetSession();error.textContent=', 'catch{error.textContent=');
}
