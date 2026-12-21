export function watchMessageHistory({api,path,onChange,onError,pageSize=40}){
 let older={},live={},ready=false,hasOlder=false,loading=false,disposed=false,expanded=false;
 const emit=()=>{if(!disposed)onChange({...older,...live},{hasOlder,loading})};
 const stop=api.watch(path,value=>{
  if(disposed)return;
  const keys=Object.keys(value).sort(),first=keys[0];
  if(expanded&&first)for(const [id,message]of Object.entries(live))if(id<first)older[id]=message;
  // Removals inside the current live window must not revive from saved history.
  if(first)for(const id of Object.keys(older))if(id>=first&&!Object.hasOwn(value,id))delete older[id];
  live=value;if(!ready){ready=true;hasOlder=keys.length===pageSize&&typeof api.messagePage==='function'}emit();
 },onError,pageSize);
 return {async loadOlder(){
  if(disposed||loading||!hasOlder)return;const before=Object.keys({...older,...live}).sort()[0];if(!before)return;
  loading=true;emit();try{
   const page=await api.messagePage(path,before,pageSize);if(disposed)return;
   older={...page,...older};expanded=true;hasOlder=Object.keys(page).length===pageSize;
  }catch(error){if(!disposed)onError(error)}finally{loading=false;emit()}
 },dispose(){disposed=true;stop()}};
}
