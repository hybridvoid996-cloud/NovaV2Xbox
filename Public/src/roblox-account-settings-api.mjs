export function createAccountSettingsAPI(upstream,userId){
 let csrf='';
 const routes={displayName:['https://users.roblox.com/v1/users/'+userId+'/display-names','PATCH'],description:['https://users.roblox.com/v1/description','POST'],theme:['https://accountsettings.roblox.com/v1/themes/1/'+userId,'PATCH']};
 return async function save(name,value){
  const route=routes[name];if(!route)throw Error('This setting is not supported in Nova.');
  const body=name==='displayName'?{newDisplayName:value}:name==='description'?{description:value}:{themeType:value};
  const send=()=>upstream({url:route[0],method:route[1],headers:[['content-type','application/json'],...(csrf?[['x-csrf-token',csrf]]:[])],body:new TextEncoder().encode(JSON.stringify(body)).buffer});
  let response=await send();const header=n=>response.headers?.find(([k])=>k.toLowerCase()===n)?.[1];
  if(response.status===403&&!header('rblx-challenge-id')&&header('x-csrf-token')){csrf=header('x-csrf-token');response=await send()}
  if(header('rblx-challenge-id'))throw Error('Roblox requires verification for this change. Complete it in Roblox before retrying.');
  let data;try{data=JSON.parse(new TextDecoder().decode(response.body))}catch{}
  if(response.status>=400||data?.success===false)throw Error(response.status===401?'Your Roblox connection expired. Reconnect your account.':data?.errors?.[0]?.message||'Roblox could not save this setting (HTTP '+response.status+').');return data;
 };
}
