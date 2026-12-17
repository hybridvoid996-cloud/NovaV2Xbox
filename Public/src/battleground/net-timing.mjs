// Crowd size may reduce idle updates, but never the cadence of a moving attack.
export function stateInterval(peers, combat) {
 return combat ? 50 : peers < 3 ? 50 : peers < 7 ? 75 : 100;
}
// Firebase's event ring can deliver different slots out of order. A high-water
// mark loses earlier hits when a later position/move event arrives first.
export function eventReceipt(limit=64) {
 const seen=new Set();let highest=0;
 return sequence=>{
  if(!Number.isSafeInteger(sequence)||sequence<1||seen.has(sequence)||sequence<=highest-limit)return false;
  highest=Math.max(highest,sequence);seen.add(sequence);
  for(const old of seen)if(old<=highest-limit)seen.delete(old);
  return true;
 };
}
