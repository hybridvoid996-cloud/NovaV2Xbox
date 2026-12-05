export const appearanceKeys=['nova_wallpaper','nova_wallpaper_poster','nova_wallpaper_is_video','nova_grad','nova_cloak_title','nova_cloak_icon'];
// Older database rules reject external wallpapers. The existing private account
// backup accepts these preferences and restores them through account-data.js.
export async function syncAppearance({values,writePreferences,writeBackup}){
 try{await writePreferences(values);return {backup:false}}
 catch(error){
  if(!/permission.denied/i.test(String(error.code||error.message||'')))throw error;
  await writeBackup(appearanceKeys.map(key=>({key,value:values[key]??null})));
  return {backup:true};
 }
}
export function appearanceSaveError(error){
 const code=String(error?.code||'');
 if(/permission.denied/i.test(code+' '+error?.message))return 'Saved on this device. Your account’s current database rules rejected the background.';
 if(/quota|resource.exhausted/i.test(code+' '+error?.message))return 'Saved on this device. Account storage has reached its current limit.';
 if(/network|offline|unavailable/i.test(code+' '+error?.message))return 'Saved on this device. Account saving could not connect; try again when you’re online.';
 return 'Saved on this device. Account saving failed'+(code?' ('+code+')':'')+'. Your local background is safe.';
}
