// Repeated parent mixer broadcasts must not undo a user's player adjustment.
export function createMovieVolumeState(initial=1){
 let value=initial,lastParent;
 const clamp=v=>Math.max(0,Math.min(1,Number(v)));
 return {get value(){return value},local(v){if(Number.isFinite(Number(v)))value=clamp(v);return value},parent(v){if(!Number.isFinite(Number(v)))return false;const next=clamp(v);if(next===lastParent)return false;lastParent=next;value=next;return true}};
}
