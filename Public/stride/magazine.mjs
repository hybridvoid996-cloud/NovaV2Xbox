import * as T from "/vendor/three/three.module.min.js";

// Build Lab tuning: capacity, zoomed vertical FOV, animation time, reticle.
const styles={
  scar:[30,37,1.35,"M0 -14V-6 M0 6V14 M-14 0H-6 M6 0H14"],
  twin:[20,41,1.05,"M-12 -6V6 M12 -6V6 M-16 0H-7 M7 0H16"],
  stinger:[30,42,1.22,"M-13 -5L-6 0 -13 5 M13 -5L6 0 13 5 M0 7V13"],
  thunder:[8,45,1.68,"M-9 -17H-18V-8 M18 -8V-17H9 M-18 8V17H-9 M9 17H18V8"],
  tac:[8,44,1.42,"M-11 -13H-20V13H-11 M11 -13H20V13H11 M0 -17V-11 M0 11V17"],
  havoc:[6,43,1.6,"M-10 -14L-19 0 -10 14 M10 -14L19 0 10 14 M-5 -15H5 M-5 15H5"],
  legendary:[5,40,1.75,"M-7 -14A16 16 0 0 0 -7 14 M7 14A16 16 0 0 0 7 -14 M0 -20V-11 M0 11V20"],
  hunting:[1,29,1.52,"M0 -17V-4 M0 4V17 M-17 0H-4 M4 0H17 M0 -10A10 10 0 1 1 -.01 -10"]
};

export function magazine(id){
  const [capacity,fov,duration,path]=styles[id];
  return {
    capacity,fov,path,seconds:duration,ammo:capacity,progress:0,
    reload(){
      if(this.ammo<capacity && !this.progress && (!this.reserve || this.reserve()>0))this.progress=.001;
    },
    tick(dt){
      if(!this.progress)return;
      this.progress+=dt/duration;
      // Battle royale draws from the ammo you carry. Other modes never run out.
      if(this.progress>=1){this.ammo=this.draw?this.ammo+this.draw(capacity-this.ammo):capacity;this.progress=0;}
    }
  };
}

// The supplied meshes use different vertical offsets. Measure the center
// of the leading edge in the normalized prop's local space once on load.
export function flashPoint(shape){
  const box=new T.Box3(),v=new T.Vector3();
  for(const part of shape.children){
    const points=part.geometry.attributes.position;
    for(let i=0;i<points.count;i++){
      v.fromBufferAttribute(points,i);
      if(v.z>=.496)box.expandByPoint(v);
    }
  }
  const center=box.getCenter(v);
  center.z=.501;
  return center.multiply(shape.scale);
}
