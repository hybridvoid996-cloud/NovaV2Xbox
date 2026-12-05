// Smooth movement for players we only hear about over the network.
// Updates arrive every ~60-150 ms and a little uneven, so drawing the last known spot looks jerky.
// Instead we keep the player moving along their last known speed until the next update
// (capped, so a dropped update doesn't send them sliding off), and ease toward that guess.
const now=()=>performance.now();
// call when an update arrives: o is the state we keep for that player, x/z the new position,
// vx/vz their speed if the sender included it (otherwise it is worked out from the last two updates)
export function heard(o,x,z,vx,vz){const t=now();
 if(o.nt!=null&&x===o.nx&&z===o.nz&&vx==null){o.nt=t;o.nvx=o.nvz=0;return}
 if(vx==null||vz==null){if(o.nt!=null){const dt=Math.max(.03,(t-o.nt)/1000);const ex=(x-o.nx)/dt,ez=(z-o.nz)/dt;
   // ignore teleports (respawn, joining a court)
   if(Math.hypot(ex,ez)>14){vx=vz=0}else{vx=(o.nvx||0)*.35+ex*.65;vz=(o.nvz||0)*.35+ez*.65}}else vx=vz=0}
 o.nx=x;o.nz=z;o.nvx=vx;o.nvz=vz;o.nt=t}
// where to draw them this frame: moves pos (a {x,z} object) toward the predicted spot; returns their speed
export function follow(o,pos,dt,lead=.25){if(o.nt==null)return 0;const age=Math.min(lead,(now()-o.nt)/1000);
 const gx=o.nx+o.nvx*age,gz=o.nz+o.nvz*age,dx=gx-pos.x,dz=gz-pos.z;
 if(dx*dx+dz*dz>36){pos.x=gx;pos.z=gz}else{const k=1-Math.exp(-dt*14);pos.x+=dx*k;pos.z+=dz*k}
 // stopped sending (left, lagging): slow to a stop instead of drifting
 return age>=lead?0:Math.hypot(o.nvx,o.nvz)}
