// Reuse the published activity record when only its heartbeat/progress advanced.
export function presenceHeartbeat(previous,next){
 if(!previous)return null;
 const stable=value=>{const {updatedAt,music,...rest}=value;const {position,updatedAt:musicAt,...track}=music||{};return {...rest,music:music?track:null}};
 if(JSON.stringify(stable(previous))!==JSON.stringify(stable(next)))return null;
 if(previous.music){
  const a=previous.music,b=next.music;
  if([a.position,b.position,a.updatedAt,b.updatedAt].every(Number.isFinite)){
   if(Math.abs(b.position-a.position-(b.updatedAt-a.updatedAt)/1000)>2)return null;
  }else if(a.position!==b.position||a.updatedAt!==b.updatedAt)return null;
 }
 return {updatedAt:next.updatedAt};
}
