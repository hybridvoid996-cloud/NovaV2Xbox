export function waitForQueueAdmission(){
 if(window.NovaQueue?.canEnter?.())return Promise.resolve();
 return new Promise(resolve=>{const check=()=>{if(window.NovaQueue?.canEnter?.()){removeEventListener('nova-queue-state',check);resolve()}};addEventListener('nova-queue-state',check);check()});
}
