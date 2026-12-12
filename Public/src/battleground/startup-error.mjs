export function fighterStartupError(stage,error){
 const detail=String(error?.message||'Unknown startup error').replace(/https?:\/\/[^\s)]+/g,'[game file]').replace(/[\r\n]+/g,' ').slice(0,180);
 return 'Could not finish “'+String(stage||'Starting the game')+'”. '+detail;
}
