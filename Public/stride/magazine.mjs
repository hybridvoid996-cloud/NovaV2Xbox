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
  hunting:[1,18.5,1.52,"M0 -17V-4 M0 4V17 M-17 0H-4 M4 0H17 M0 -10A10 10 0 1 1 -.01 -10"],
  sidekick:[14,46,1.05,"M0 -10V-5 M0 5V10 M-10 0H-5 M5 0H10"],
  drumline:[24,36,1.5,"M-12 -7V7 M12 -7V7 M0 -12V-6 M0 6V12"],
  pathfinder:[8,22,1.7,"M0 -15V-5 M0 5V15 M-15 0H-5 M5 0H15"],
  whirlwind:[90,47,2.6,"M-16 -9V9 M16 -9V9 M-9 -16H9 M-9 16H9"],
  skyrail:[3,19,2.1,"M-14 -14L-5 -5 M14 -14L5 -5 M-14 14L-5 5 M14 14L5 5"],
  doorknocker:[2,51,1.7,"M-15 -6A16 16 0 0 1 15 -6 M-15 6A16 16 0 0 0 15 6"],
  longhorn:[6,39,1.9,"M0 -13L-3 -7H3Z M-13 0H-6 M6 0H13 M0 7V12"],
  nightcap:[28,52,1.35,"M-13 0A13 13 0 0 1 0 -13 M13 0A13 13 0 0 1 0 13"],
  thornbow:[1,33,1.2,"M0 -14V-4 M-9 9L-3 3 M9 9L3 3"],
  sunspear:[36,35,1.3,"M0 -15V-7 M0 7V15 M-15 0H-7 M7 0H15 M-10 -10L-7 -7 M10 -10L7 -7 M-10 10L-7 7 M10 10L7 7"],
  kingsroar:[6,38,1.65,"M-17 -10L-12 -15 M17 -10L12 -15 M-17 10L-12 15 M17 10L12 15 M-19 0H-13 M13 0H19"],
  rattletrap:[24,44.5,1.5,"M-12 -4L-6 0 -12 5 M12 -5L6 0 12 4 M0 -13V-7 M1 8V13"],
  switchback:[8,31,1.7,"M0 -14L-3 -9H3Z M0 14L-3 9H3Z M-14 0H-7 M7 0H14"],
  ironside:[60,38.5,3.1,"M-17 0H-8 M8 0H17 M0 8V16 M-11 -11A15 15 0 0 1 11 -11"],
  cloudburst:[6,45.5,2.6,"M-15 -9V9 M15 -9V9 M-5 6H5 M-4 11H4 M-3 16H3"],
  haymaker:[12,43.5,2.3,"M-17 -7A18 18 0 0 1 -7 -17 M17 -7A18 18 0 0 0 7 -17 M-17 7A18 18 0 0 0 -7 17 M17 7A18 18 0 0 1 7 17"],
  skyhammer:[1,40.5,2.6,"M0 -19L-6 -13H6Z M-17 -4V-14H-9 M17 -4V-14H9 M-17 4V14H-9 M17 4V14H9"],
  stormcaller:[40,36.5,1.5,"M2 -16L-3 -9H3L-2 -4 M-16 0H-8 M8 0H16 M0 8V15"],
  // Movement gear: how many uses you carry.
  boinger:[6,48,.9,"M-11 5A11 11 0 0 0 11 5 M0 -9V-3 M-3 -6H3"],
  anchorline:[8,49,1.1,"M0 -14V-7 M0 7V14 M0 -7A7 7 0 1 1 -.01 -7"],
  skyplate:[2,50,1.2,"M-12 7L0 13 12 7 M-12 0L0 6 12 0 M0 -12V-2"],
  thunderegg:[8,48.5,.9,"M0 -13C7 -13 10 2 10 5A10 10 0 0 1 -10 5C-10 2 -7 -13 0 -13"],
  splashflask:[6,47.5,.9,"M-4 -13H4 M-3 -13V-6 M3 -13V-6 M0 13A9 9 0 1 1 .01 13"],
  emberlamp:[3,50.5,1.2,"M-9 13H9 M-7 13V-3L0 -10 7 -3V13"],
  galehorn:[10,49.5,.9,"M-14 -5H4A5 5 0 1 0 -1 -10 M-14 1H11 M-14 7H2A4 4 0 1 1 -2 11"]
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
