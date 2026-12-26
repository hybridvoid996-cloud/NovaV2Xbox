import * as T from "/vendor/three/three.module.min.js";

export const edge = 64;
// The battle royale island brings its own ground, so it only borrows the sky.
export function island(scene, open = false) {
  let seed = 129;
  const rand = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  // Layers of seamless, progressively finer clouds across the stars.
  const noise = new T.DataTexture(
    Uint8Array.from({ length: 256 * 256 }, () => rand() * 256),
    256,
    256,
    T.RedFormat,
  );
  noise.wrapS = noise.wrapT = T.RepeatWrapping;
  noise.magFilter = noise.minFilter = T.LinearFilter;
  noise.needsUpdate = true;
  const sky = new T.Mesh(
    new T.SphereGeometry(170, 64, 32),
    new T.ShaderMaterial({
      uniforms: { noiseMap: { value: noise }, daylight: { value: true }, open: { value: open } },
      side: T.BackSide,
      depthWrite: false,
      vertexShader: `
      varying vec3 v;
      void main(){ v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }
    `,
      fragmentShader: `
      varying vec3 v;
      uniform sampler2D noiseMap;
      uniform bool daylight;
      uniform bool open;
      float clouds(vec2 p){
        float n=0.;float a=.5;
        for(int i=0;i<7;i++){ n+=a*texture2D(noiseMap,p).r; p=mat2(1.78,-1.01,1.01,1.78)*p; a*=.513;}
        return n;
      }
      void main(){
        vec3 d=normalize(v);
        if(daylight) {
          float y=max(0.,d.y);
          vec3 horizon=vec3(.49,.87,1.);
          vec3 blue=mix(horizon,vec3(.014,.34,.97),smoothstep(.0,.34,y));
          blue=mix(blue,vec3(.038,.105,.68),smoothstep(.28,1.,y));
          vec2 plane=d.xz/(.18+y);
          float puff=clouds(plane*.023+vec2(.113,.68));
          float bank=smoothstep(.48,.76,puff)*smoothstep(.01,.21,y);
          blue=mix(blue,mix(vec3(.49,.69,1.),vec3(1.,.98,.97),smoothstep(.53,.71,puff)),bank);
          float sun=max(0.,dot(d,normalize(vec3(-19.,31.,-13.))));
          blue+=vec3(1.,.92,.71)*(.42*pow(sun,18.)+smoothstep(.999,.9996,sun));
          gl_FragColor=vec4(mix(open?horizon:vec3(.016,.31,.55),blue,smoothstep(-.145,.0,d.y)),1.);
          #include <colorspace_fragment>
          return;
        }
        vec2 p=vec2(d.x+.53*d.z,d.y+.25*d.z);
        float n=clouds(p*.023);
        float filaments=clouds(p*.048+vec2(n*.024,.135));
        float band=abs(d.x-.65*d.y+.22*d.z+.55*(n-.5));
        float w=exp(-band*7.6)*smoothstep(.28,.8,.62*filaments+.38*n);
        vec3 color=vec3(.0007,.0004,.002)+vec3(.002,.0006,.009)*n;
        color+=mix(vec3(.015,.005,.56),vec3(.45,.003,.68),smoothstep(.24,.7,n))*w;
        color+=vec3(.24,.065,.88)*w*w+vec3(.006,.001,.013)*exp(-abs(d.y)*11.);
        gl_FragColor=vec4(color,1.);
        #include <colorspace_fragment>
      }
    `,
    }),
  );
  const points = [],
    colors = [];
  for (let i = 0; i < 7500; i++) {
    const y = rand() * 1.15 - 0.15,
      r = Math.sqrt(1 - y * y),
      a = rand() * Math.PI * 2,
      s = 0.08 + rand() ** 5;
    points.push(r * Math.sin(a) * 149, y * 149, r * Math.cos(a) * 149);
    colors.push(0.79 * s, 0.7 * s, s);
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(points, 3));
  geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  const stars = new T.Points(
    geo,
    new T.PointsMaterial({
      size: 1.35,
      sizeAttenuation: false,
      vertexColors: true,
      fog: false,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  );
  sky.renderOrder = -2;
  stars.renderOrder = -1;
  scene.add(sky, stars);
  scene.fog = new T.FogExp2(0x352f56, 0.007);
  const sun = new T.DirectionalLight(0xffedd4, 2.03);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1536, 1536);
  Object.assign(sun.shadow.camera, {
    left: -14,
    right: 14,
    top: 14,
    bottom: -14,
    near: 1,
    far: 100,
  });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.normalBias = 0.009;
  sun.shadow.bias = -0.00016;
  const rim = new T.DirectionalLight(0x9981ff, 2.1);
  rim.position.set(3, 4, 7);
  scene.add(
    sun,
    sun.target,
    rim,
    new T.HemisphereLight(0xd2e7ff, 0xbaa1be, 1.52),
  );
  const tile = document.createElement("canvas");
  tile.width = tile.height = 1024;
  const ctx = tile.getContext("2d");
  ctx.fillStyle = "#48965e";
  ctx.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 2100; i++) {
    const x = rand() * 1024,
      y = rand() * 1024,
      r = 4 + rand() * 55;
    ctx.fillStyle = i % 2 ? "#b7d75f08" : "#1547390c";
    for (const u of [x, x < 512 ? x + 1024 : x - 1024])
      for (const v of [y, y < 512 ? y + 1024 : y - 1024]) {
        ctx.beginPath();
        ctx.ellipse(u, v, r, r * 0.54, -0.46, 0, Math.PI * 2);
        ctx.fill();
      }
  }
  for (let i = 0; i < 57000; i++) {
    const x = rand() * 1024,
      y = rand() * 1024;
    ctx.fillStyle = ["#153f3247", "#c9ea7a38", "#b6df6244", "#34744377"][i % 4];
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + rand() * 7 - 3, y + rand() * 9);
    ctx.lineTo(x + 2, y - 2);
    ctx.fill();
  }
  // Align subtle mowing stripes with the four-unit placement grid.
  ctx.fillStyle="#e1ffa411";
  ctx.fillRect(0,0,512,512);
  ctx.fillRect(512,512,512,512);
  ctx.fillStyle="#ecffcd35";
  for (const x of [0,512]) for(const y of [256,768]){
    ctx.fillRect(x-9,y-1,18,2);
    ctx.fillRect(x-1,y-9,2,18);
  }
  const tex = new T.CanvasTexture(tile);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.repeat.set(16, 16);
  const ground = new T.Mesh(
    new T.PlaneGeometry(2 * edge, 2 * edge),
    new T.MeshLambertMaterial({ map: tex }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);
  // Two by two slabs per repeat. Grain stays fixed in the world as the
  // player moves, and mipmaps prevent shimmer in the distance.
  const stone = document.createElement("canvas");
  stone.width = stone.height = 512;
  const surface = stone.getContext("2d");
  const image = surface.createImageData(512, 512);
  let seedStone = 1623;
  for (let i = 0; i < image.data.length; i += 4) {
    const x = (i >> 2) & 511,
      y = i >> 11;
    const seam = Math.min(x % 256, y % 256);
    seedStone = (Math.imul(1664525, seedStone) + 1013904223) >>> 0;
    const value =
      59 +
      ((x ^ y) >> 8) * 7 +
      (seedStone / 4294967296 - 0.5) * 31 +
      (seam === 0 ? -11 : seam < 3 ? 6 : 0);
    image.data[i] = value;
    image.data[i + 1] = value + 1;
    image.data[i + 2] = value + 6;
    image.data[i + 3] = 255;
  }
  surface.putImageData(image, 0, 0);
  const concrete = new T.CanvasTexture(stone);
  concrete.colorSpace = T.SRGBColorSpace;
  concrete.wrapS = concrete.wrapT = T.RepeatWrapping;
  concrete.repeat.set(32, 32);
  concrete.anisotropy = 4;
  let lawn = true;
  const slab = new T.Mesh(
    new T.BoxGeometry(edge * 2, 1.6, edge * 2),
    new T.MeshStandardMaterial({ color: 0x32412a }),
  );
  slab.position.y = -0.81;
  scene.add(slab);

  // Two continuous, faceted ridgelines outside the playable square.
  // They share one mesh and remain clear of the playable area at every height.
  const ridges = new T.BufferGeometry(),
    verts = [],
    shades = [];
  const path = (i, layer, row) => {
    const a = (i * Math.PI) / 96,
      f = layer * 8.7;
    const r = 96 + layer * 21 + row * 8 + 4 * Math.sin(a * 11 + f + row * 0.7);
    const peak =
      9 +
      layer * 13 +
      6 * Math.sin(a * 5 + f) +
      4 * Math.sin(a * 17 + f) +
      2 * Math.cos(a * 27 + f);
    const y = [-12, peak * 0.48, peak * 0.82, peak][row];
    const color = new T.Color(
      (layer
        ? [0x447fc3, 0x5684cc, 0x85afe0, 0xf3fbff]
        : [0x167769, 0x348a74, 0x49698b, 0x859ac4])[row],
    );
    return { x: r * Math.cos(a), y, z: r * Math.sin(a), color };
  };
  for (let layer = 0; layer < 2; layer++)
    for (let i = 0; i < 192; i++)
      for (let j = 0; j < 3; j++) {
        const a = path(i, layer, j),
          b = path(i + 1, layer, j),
          c = path(i, layer, j + 1),
          d = path(i + 1, layer, j + 1);
        for (const tri of [
          [a, b, c],
          [c, b, d],
        ]) {
          const light = 0.78 + 0.32 * rand();
          for (const p of tri) {
            verts.push(p.x, p.y, p.z);
            shades.push(
              p.color.r * light,
              p.color.g * light,
              p.color.b * light,
            );
          }
        }
      }
  ridges.setAttribute("position", new T.Float32BufferAttribute(verts, 3));
  ridges.setAttribute("color", new T.Float32BufferAttribute(shades, 3));
  const hills = new T.Mesh(
    ridges,
    new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }),
  );
  const sea = new T.Mesh(
    new T.CircleGeometry(119, 96),
    new T.MeshBasicMaterial({ color: 0x118dc7 }),
  );
  sea.rotation.x = -Math.PI / 2;
  sea.position.y = -3;
  scene.add(hills, sea);
  // Put stands of firs on the shore beyond the build boundary. All
  // crowns and trunks use one instanced draw, with no collision objects.
  const trees = new T.InstancedMesh(
    new T.CylinderGeometry(0.06, 1, 1, 7),
    new T.MeshLambertMaterial({ flatShading: true }),
    4 * 4 * 72,
  );
  const pose = new T.Object3D();
  let count = 0;
  for (let side = 0; side < 4; side++) {
    for (let i = 0; i < 72; i++) {
      const t = (i + rand()) / 72,
        patch = Math.sin(18 * t + side) + 0.62 * Math.cos(34 * t);
      if (patch < -0.25) continue;
      const a = (side * Math.PI) / 2,
        u = (t - 0.5) * 132,
        v = 68 + rand() * 6;
      const h = (3.5 + rand() * 6) * (0.74 + 0.32 * patch);
      for (let j = 0; j < 4; j++) {
        const size = h * (0.25 - 0.037 * j);
        pose.position.set(
          u * Math.cos(a) + v * Math.sin(a),
          j ? h * (0.18 + j * 0.197) : -0.69,
          v * Math.cos(a) - u * Math.sin(a),
        );
        pose.scale.set(j ? size : 0.3, j ? h * 0.45 : h + 2, j ? size : 0.3);
        pose.rotation.y = i * 0.7 + j * 0.4;
        pose.updateMatrix();
        trees.setMatrixAt(count, pose.matrix);
        trees.setColorAt(
          count++,
          new T.Color(
            [0x644044, 0x15505a, 0x166661, 0x329768][j],
          ).multiplyScalar(0.73 + rand() * 0.36),
        );
      }
    }
  }
  trees.count = count;
  scene.add(trees);
  if (open) {
    for (const part of [ground, slab, hills, sea, trees]) part.removeFromParent();
    Object.assign(sun.shadow.camera, { left: -36, right: 36, top: 36, bottom: -36, far: 190 });
    sun.shadow.camera.updateProjectionMatrix();
    sun.shadow.normalBias = 0.05;
  }
  function setLight() {
    sky.material.uniforms.daylight.value = lawn;
    stars.visible = !lawn;
    hills.visible = sea.visible = trees.visible = lawn;
    scene.fog.color.set(lawn ? 0x99d4ff : 0x352f56);
    // Let the sea melt into the horizon.
    if (open) scene.fog.color.setRGB(0.49, 0.87, 1);
    scene.fog.density = lawn ? 0.0084 : 0.007;
    rim.color.set(lawn ? 0x89cdff : 0x9981ff);
    sun.intensity = lawn ? 2.55 : 2.03;
    // The big island gets a warmer sun and a bright, saturated sky.
    if (open) { sun.color.set(0xfff0c9); sun.intensity = 2.8; rim.intensity = 0.7; }
  }
  setLight();

  // Recycle a single patch around the player, retaining world-space roots.
  const grass = new T.BufferGeometry(),
    pos = [],
    paint = [],
    bases = [];
  for (let i = 0; i < 18000; i++) {
    const x = rand() * 20,
      z = rand() * 20,
      a = rand() * Math.PI * 2;
    const green = 0.85 + rand() * 0.47;
    for (let j = 0; j < 3; j++) {
      const angle = a + j * 2.1,
        u = Math.cos(angle),
        v = Math.sin(angle);
      const h = 0.035 + rand() ** 2 * 0.09,
        b = 0.009 + rand() * 0.017;
      pos.push(
        -b * u,
        0,
        -b * v,
        b * u,
        0,
        b * v,
        h * v * 0.64,
        h,
        -h * u * 0.64,
      );
      for (let k = 0; k < 3; k++) bases.push(x, z);
      paint.push(
        0.037,
        0.138,
        0.049,
        0.048,
        0.19,
        0.05,
        0.21 * green,
        0.46 * green,
        0.074 * green,
      );
    }
  }
  grass.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  grass.setAttribute("color", new T.Float32BufferAttribute(paint, 3));
  grass.setAttribute("base", new T.Float32BufferAttribute(bases, 2));
  const normals = new Float32Array(pos.length);
  for (let i = 1; i < normals.length; i += 3) normals[i] = 1;
  grass.setAttribute("normal", new T.BufferAttribute(normals, 3));
  const clock = { value: 0 },
    center = { value: new T.Vector2() };
  const cover = new T.DataTexture(new Uint8Array(64 * 64), 64, 64, T.RedFormat);
  cover.needsUpdate = true;
  const mat = new T.MeshLambertMaterial({
    vertexColors: true,
    side: T.DoubleSide,
  });
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, {
      time: clock,
      center,
      cover: { value: cover },
    });
    shader.vertexShader =
      "attribute vec2 base; uniform vec2 center; uniform float time; uniform sampler2D cover;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        `
      vec2 rel=mod(base-center+10.,20.)-10.;
      vec2 root=rel+center;
      float size=(1.-smoothstep(5.,10.,length(rel)))*step(max(abs(root.x),abs(root.y)),63.95);
      size*=1.-texture2D(cover,root/128.+.5).r;
      vec3 transformed=position*size;
      transformed.x+=transformed.y*(.24*sin(root.x*1.4+root.y*.5+time*2.)+.15);
      transformed.xz+=root;
    `,
      );
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <normal_fragment_begin>",
      T.ShaderChunk.normal_fragment_begin.replace(
        "normal *= faceDirection;",
        "",
      ),
    );
  };
  const blades = new T.Mesh(grass, mat);
  blades.receiveShadow = true;
  blades.frustumCulled = false;
  if (!open) scene.add(blades);
  let version = -1, plain = false;
  const update = (runner, camera, builds) => {
    if (!open && !plain && lawn && runner.pos.y < 12 && version !== builds.version) {
      version = builds.version;
      builds.groundCover(cover.image.data);
      cover.needsUpdate = true;
    }
    const { x, y, z } = runner.pos;
    sky.position.copy(camera.position);
    stars.position.copy(camera.position);
    center.value.set(x, z);
    clock.value = runner.t;
    blades.visible = lawn && y < 12;
    const sx = Math.round(x * 4) / 4,
      sz = Math.round(z * 4) / 4;
    sun.target.position.set(sx, y, sz);
    if (open) sun.position.set(sx - 46, y + 75, sz - 31);
    else sun.position.set(sx - 19, y + 31, sz - 13);
  };
  const fullTrees=trees.count;
  let haze=1,thin=0;
  function air(){scene.fog.density=(thin || (open ? 0.0013 : lawn ? 0.0084 : 0.007))*haze}
  update.quality = ({view,shadows,effects}) => {
    const count = grass.attributes.position.count;
    grass.setDrawRange(0,3*Math.floor(count*{Low:.12,Medium:.38,High:.75,Epic:1}[effects]/3));
    haze={Near:open?2.6:1.8,Medium:open?1.6:1.3,Far:1}[view];air();
    trees.count=Math.floor(fullTrees*{Near:0,Medium:.5,Far:1}[view]);
    sun.castShadow=shadows!=="Off";
    const size={Off:512,Medium:768,High:1024,Epic:1536}[shadows];
    if(sun.shadow.mapSize.x!==size){
      sun.shadow.mapSize.set(size,size);
      sun.shadow.map?.dispose();
      sun.shadow.map=null;
    }
  };
  // Arenas bring their own floor. They only want the sky and the sunlight.
  update.bare = (day, density) => {
    for (const part of [ground, slab, hills, sea, trees, blades]) part.removeFromParent();
    // Stars belong behind everything an arena puts in the sky.
    stars.material.transparent = false; stars.material.needsUpdate = true;
    lawn = day; plain = true; setLight(); thin = density; air();
  };
  update.toggleFloor = () => {
    lawn = !lawn;
    setLight();air();
    ground.material.map = lawn ? tex : concrete;
    slab.material.color.set(lawn ? 0x32412a : 0x272633);
    return lawn;
  };
  return update;
}
