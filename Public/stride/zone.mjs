// Starfall • ten bays, five moving circles, one survivor.
export const zoneMode = id => id === "zone" || id === "zonePrivate";
export const capacity = 10;
export function zoneSeats(players) {
  const ids = [...new Set(players.map(p=>p.id))].sort().slice(0,capacity);
  const n=ids.length;
  while(ids.length<capacity) ids.push("b"+(ids.length-n));
  return Object.fromEntries(ids.map((id,i)=>[id,i]));
}
export const gateSeconds=5;
export const winsToTakeSet=3;
export function bay(i,round=1) {
  const upper=(i+round-1)%2;
  return {x:(Math.floor(i/2)-2)*4, z:-76, y:(8+upper)*3.05,upper};
}
// Flat building-grid terraces joined by grassy downhill runs.
export const course={halfWidth:42,start:-84,end:164,center:40,mapSize:272};
export const trailX=z=>10*Math.sin((z+68)*.052)+4*Math.sin(z*.103);
export function zoneTerrain(x,z) {
  const ramp=(a,b)=>Math.min(1,Math.max(0,(z-a)/(b-a)));
  const bank=Math.min(1,Math.max(0,(Math.abs(x)-16)/26));
  const hill=(cx,cz,w,d)=>Math.max(0,1-((x-cx)/w)**2-((z-cz)/d)**2)**2;
  return 3.05*(8-2*ramp(-64,-44)-2*ramp(-32,-12)-2*ramp(0,24)-ramp(40,56))
    + bank**2*ramp(-68,-48)*(6+4*Math.cos(z*.094+x*.06))
    + 5*hill(-14,-14,16,22)+4*hill(18,18,18,24)
    + 6*hill(-13,84,19,26)+5*hill(17,106,17,25)+2*hill(-5,134,20,14);
}
export function zoneWalls(box,heightAt=zoneTerrain) {
  const y=bay(0).y, blue=0x1545c9, ice=0x66dfff;
  box(-10,y,-80.2,10,y+6.1,-80,blue);
  const deck=bay(1).y;
  box(-10,deck-.15,-80,10,deck,-72,blue);
  box(-10,y+6.1,-80,10,y+6.27,-72,blue);
  for(let i=0;i<=5;i++){
    const x=i*4-10;
    box(x-.09,y,-80,x+.09,y+6.1,-72,blue);
    box(x-.10,y,-72.05,x+.10,y+6.1,-71.94,ice);
  }
  for(let i=0;i<10;i++){
    const {x,y}=bay(i);
    box(x-1.92,y,-72.12,x+1.92,y+3.05,-72,ice,"gate");
  }
  const {halfWidth:w,start,end}=course;
  for(const x of [-w,w])box(x-.2,0,start,x+.2,96,end,ice,"boundary");
  for(const z of [start,end])box(-w,0,z-.2,w,96,z+.2,ice,"boundary");
  // Shared by the renderer, collision system, bot paths and minimap.
  for(let i=0;i<34;i++){
    const z=-55+i*5.8, x=(i%2?1:-1)*(21+13*Math.sin(i*12.1)**2);
    const y=heightAt(x,z),h=6+3*Math.cos(i*5.2);
    box(x-.32,y-.5,z-.32,x+.32,y+h,z+.32,0x503248,"pine");
  }
  for(const [x,z] of [[-5,-38],[12,32],[-20,52],[3,106]]){
    const y=heightAt(x,z);
    for(const dx of [-5,5])box(x+dx-1,y-3,z-1,x+dx+1,y+7,z+1,0x61638a,"stone");
    box(x-6.5,y+7,z-1.25,x+6.5,y+8.2,z+1.25,0x9996b4,"arch");
  }
  for(const [x,z] of [[16,-46],[-22,-40],[3,-10],[-12,28],[19,66],[-6,112],[16,132],[-15,141]]){
    const y=heightAt(x,z);
    box(x-2,y-2,z-1,x+2,y+1.4,z+1,0x777698,"cover");
  }
}
export function roundResult(state,winner,now){
  const scores={...state.scores};
  if(winner) scores[winner]=(scores[winner]||0)+1;
  return {...state,scores,winner:winner||"",next:now+4500,
    setWon:!!winner && scores[winner]>=winsToTakeSet};
}
export const stormSeconds=132;
export function zoneStorm(seed,t) {
  let from={x:0,z:-42,r:58};
  const sign=seed%2?1:-1;
  // Wait, closing time, next centre, next radius, damage a second.
  const phases=[[10,24,0,-3,48,1],[7,22,sign*8,36,38,2],[6,20,-sign*9,78,28,3],[5,18,sign*10,115,17,5],[4,16,sign*5,146,0,8]];
  for(const [stage,[wait,duration,x,z,r,harm]] of phases.entries()){
    const next={x,z,r};
    if(t<wait+duration){
      const k=Math.max(0,(t-wait)/duration);
      return {x:from.x+(x-from.x)*k,z:from.z+(z-from.z)*k,r:from.r+(r-from.r)*k,
        harm,next,left:t<wait?wait-t:duration+wait-t,closing:t>=wait,stage};
    }
    t-=wait+duration;from=next;
  }
  return {...from,next:from,stage:5,harm:10,left:0,closing:false};
}
