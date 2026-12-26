// The Manager System: adds skins, pickaxes, back bling and gliders, and runs the
// Item Shop. Files stay in the browser until something is published.
import * as T from "/vendor/three/three.module.min.js";
import { GLTFLoader } from "/vendor/three/addons/loaders/GLTFLoader.js";
import { Runner, rig } from "./motion.mjs?v=freebuild-143";
import { catalog, cosmetic, restock, wear } from "./catalog.mjs";
import { hang, madeRig } from "./gliders.mjs?v=141";
import { kinds, guess, buildItem } from "./item-intake.mjs?v=143";
import { lineup, picked } from "./lineup.mjs?v=141";
import { read, stand, build, pack, trial, licence, niceName, SkinError } from "./skin-intake.mjs?v=143";
import { repair } from "./skin-repair.mjs?v=2";
import { prepareMade, prepareItem, rarities, madePicture, manage, shop as saleShop } from "./made.mjs?v=3";
const $ = (id) => document.getElementById(id), wait = (ms = 0) => new Promise((r) => setTimeout(r, ms));
const kindOf = () => $("panel").elements.kind?.value ?? "skin";
const rarityOf = () => $("panel").elements.rarity?.value;
const local = ["localhost", "127.0.0.1"].includes(location.hostname);
const allowed = local || await import("../src/control-client.js").then((m) => m.control("ownerStudioAccess")).then((a) => a?.allowed === true).catch(() => false);
if (!allowed) $("gate").textContent = "The Manager System is for Nova's owner and admins. Sign in to Nova with a staff account, then reload this page.";
else { $("gate").hidden = true; $("maker").hidden = false; start(); }

function start() {
  const canvas = $("stage"), view = $("view"), loader = new GLTFLoader();
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.toneMapping = T.ACESFilmicToneMapping;
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(24, 1, .05, 50), pivot = new T.Group();
  const lamps = new T.Group(); scene.add(lamps);
  scene.add(pivot, new T.HemisphereLight(0xe6f4ff, 0xedc2ee, 1.6));
  for (const [c, i, x, y, z] of [[0xfff8dd, 2.25, -3, 5, 5], [0xb1faff, 3, 3, 3, -4], [0x98bcff, .85, 4, 1, 2]]) {
    const l = new T.DirectionalLight(c, i); l.position.set(x, y, z); lamps.add(l);
  }
  const floor = new T.Mesh(new T.CircleGeometry(.5, 48).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .16 }));
  floor.position.y = -.004; scene.add(floor);
  let unfold = 1, model = null, body = null, wing = null, doll = null, player = null, move = "stand", skin = null, original = null, bytes = null, picture = null, draftId = null, shopId = null, selling = false, current = null, job = 0, ready = false, ownPrice = false, tool = null, cache = new Map();

  // ---------- pictures ----------
  // Drawn by the graphics card, so colours under see-through pixels survive.
  const paint = new T.ShaderMaterial({ uniforms: { map: { value: null }, tint: { value: new T.Vector4() } }, depthTest: false, depthWrite: false, blending: T.NoBlending, toneMapped: false,
    vertexShader: "varying vec2 u;void main(){u=vec2(uv.x,uv.y);gl_Position=vec4(position.xy,0.,1.);}",
    fragmentShader: "uniform sampler2D map;uniform vec4 tint;varying vec2 u;void main(){vec4 c=texture2D(map,u);if(tint.w>.5)c.rgb=mix(c.rgb*12.92,1.055*pow(max(c.rgb,vec3(0.)),vec3(1./2.4))-.055,step(.0031308,c.rgb));gl_FragColor=vec4(c.rgb*tint.rgb,c.a);}" });
  const sheet = new T.Scene().add(new T.Mesh(new T.PlaneGeometry(2, 2), paint)); sheet.children[0].frustumCulled = false;
  const toWebp = (c, q) => new Promise((ok, no) => c.toBlob((b) => (b?.type === "image/webp" ? ok(b) : no(new SkinError("This browser can't save WebP pictures. Use Chrome or Edge."))), "image/webp", q));
  const encode = (map, options) => {
    const key = map.source.uuid + JSON.stringify(options);
    if (!cache.has(key)) cache.set(key, shrink(map, options));
    return cache.get(key);
  };
  async function shrink(map, { size, tint = 0xffffff, normal, alpha }) {
    const image = map.image;
    if (!image?.width) throw new SkinError("One of the pictures in this file is missing.");
    const k = Math.min(1, size / Math.max(image.width, image.height)), w = Math.max(1, Math.round(image.width * k)), h = Math.max(1, Math.round(image.height * k));
    const target = new T.WebGLRenderTarget(w, h, { depthBuffer: false }), data = new Uint8Array(w * h * 4), c = new T.Color(tint);
    c.convertLinearToSRGB();
    paint.uniforms.map.value = map; paint.uniforms.tint.value.set(c.r, c.g, c.b, normal ? 0 : 1);
    const before = renderer.getRenderTarget();
    renderer.setRenderTarget(target); renderer.render(sheet, camera); renderer.readRenderTargetPixels(target, 0, 0, w, h, data); renderer.setRenderTarget(before);
    target.dispose(); paint.uniforms.map.value = null;
    // glTF pictures start at the top row, and so does the first row read back here.
    let holes = 0;
    for (let i = 3; i < data.length; i += 4) if (!alpha) data[i] = 255; else if (data[i] < 200) holes++;
    const out = Object.assign(document.createElement("canvas"), { width: w, height: h });
    out.getContext("2d").putImageData(new ImageData(new Uint8ClampedArray(data.buffer), w, h), 0, 0);
    return { bytes: new Uint8Array(await (await toWebp(out, normal ? .9 : .86)).arrayBuffer()), alpha: holes > w * h * .002 };
  }

  // ---------- preview ----------
  let turn = -.3, drag = null, last = performance.now();
  function setMove(name) {
    move = name;
    for (const b of document.querySelectorAll("[data-move]")) b.setAttribute("aria-pressed", b.dataset.move === name);
  }
  // Items are tried on by the starter outfit.
  const wearer = async () => cosmetic(loader, "ramirez");
  const hangs = (item) => hang("made", item, madeRig(!!current?.built.extras?.ride));
  async function put(item) {
    const kind = current.built.kind ?? "skin", [who, axe] = await Promise.all([kind === "skin" ? item : wearer(), kind === "tool" ? item : tool ??= await cosmetic(loader, "ice-breaker")]);
    if (doll) pivot.remove(doll.actor);
    wing = null; doll = rig(who, new T.Group()); doll.wand.add(axe); player = new Runner();
    if (kind === "pack") wear(doll, item);
    if (kind === "glider") { unfold = 0; wing = hangs(item); doll.actor.add(wing.root); player.sky = { open: 1, steep: 0, hold: wing }; }
    if (showsAxe()) doll.drawWand(); else doll.wand.visible = false;
    pivot.add(doll.actor);
  }
  const showsAxe = () => kindOf() === "tool" || (kindOf() !== "glider" && $("axe").getAttribute("aria-pressed") === "true");
  function advance(dt) {
    player.step(dt, { x: 0, z: +(move === "run"), yaw: 0, low: move === "crouch" });
    if (wing) { player.t += dt; unfold = Math.min(1, unfold + dt * 2.4); wing.pose(player.t, Math.max(.02, unfold)); doll.apply(player, dt); doll.actor.position.set(0, 0, 0); doll.wand.visible = false; return; }
    if (move === "swing") doll.swing();
    doll.apply(player, dt);
    doll.actor.position.x = doll.actor.position.z = 0;
    if (!showsAxe()) doll.wand.visible = false;
  }
  function frame(now) {
    requestAnimationFrame(frame);
    const w = view.clientWidth, h = view.clientHeight, dpr = Math.min(2, devicePixelRatio);
    if (!w || !h) return;
    if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) { renderer.setPixelRatio(dpr); renderer.setSize(w, h, false); }
    let left = Math.min(.1, (now - last) / 1000); last = now;
    if (doll) for (; left > .0001; left -= 1 / 120) advance(Math.min(left, 1 / 120));
    camera.aspect = w / h; const d = (wing ? Math.max(4.1, 3.1 / camera.aspect) : Math.max(2.35, 1.5 / camera.aspect)) / 2 / Math.tan(12 * Math.PI / 180);
    // The camera walks around: the body solver only knows bodies that stand straight.
    camera.position.set(-Math.sin(turn) * d, wing ? 1.75 : 1.05, Math.cos(turn) * d); camera.lookAt(0, wing ? 1.5 : .86, 0); camera.updateProjectionMatrix();
    lamps.rotation.y = -turn; floor.visible = !!doll;
    renderer.setClearColor(0, 0); renderer.render(scene, camera);
  }
  requestAnimationFrame(frame);
  canvas.addEventListener("pointerdown", (e) => { drag = e.clientX; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener("pointermove", (e) => { if (drag !== null) { turn += (e.clientX - drag) * .01; drag = e.clientX; } });
  for (const e of ["pointerup", "pointercancel"]) canvas.addEventListener(e, () => (drag = null));

  // The Item Shop picture of an item: all of it, from its best side.
  async function portrait(item, kind) {
    const stage = new T.Scene(), holder = new T.Group(), eye = new T.OrthographicCamera(-1, 1, 1, -1, .01, 40); holder.add(item);
    if (kind === "tool") holder.rotation.set(0, -1.15, -.62, "ZYX"); else holder.rotation.y = kind === "pack" ? Math.PI - .4 : -.55;
    for (const l of [...scene.children, ...lamps.children]) if (l.isLight) stage.add(l.clone());
    stage.add(holder); holder.updateMatrixWorld(true);
    const box = new T.Box3().setFromObject(holder, true), c = box.getCenter(new T.Vector3()), s = box.getSize(new T.Vector3()), r = Math.max(s.x, s.y) * .54;
    Object.assign(eye, { left: -r, right: r, top: r, bottom: -r }); eye.updateProjectionMatrix(); eye.position.set(c.x, c.y + .12 * r, c.z + 12); eye.lookAt(c);
    return shot(stage, eye);
  }
  // The Item Shop picture of a skin: head and chest, standing still, nothing in the hands.
  async function snapshot(model) {
    const one = rig(model, new T.Group()), still = new Runner(), stage = new T.Scene(), eye = new T.PerspectiveCamera(24, 1, .05, 50);
    for (let i = 0; i < 150; i++) { still.step(1 / 120, { x: 0, z: 0, yaw: 0 }); one.apply(still, 1 / 120); }
    one.wand.visible = false; one.actor.position.set(0, 0, 0); one.actor.updateMatrixWorld(true);
    let head; model.traverse((o) => { if (o.isBone && /^head_0\d+$/.test(o.name)) head = o; });
    const box = new T.Box3().setFromObject(model, true), top = box.max.y, y = head.getWorldPosition(new T.Vector3()).y, span = Math.max(.84, (top - y) * 2 + .5), a = -.3, d = span / 2 / Math.tan(12 * Math.PI / 180);
    for (const l of [...scene.children, ...lamps.children]) if (l.isLight) stage.add(l.clone());
    stage.add(one.actor);
    const mid = top + span * .06 - span / 2; eye.position.set(Math.sin(a) * d, mid + .05, Math.cos(a) * d); eye.lookAt(0, mid, 0); eye.updateMatrixWorld();
    return shot(stage, eye);
  }
  async function shot(stage, eye, size = 720) {
    // A separate small canvas keeps the preview from flickering.
    const small = document.createElement("canvas"), r = new T.WebGLRenderer({ canvas: small, alpha: true, antialias: true, preserveDrawingBuffer: true });
    r.setSize(size, size, false); r.toneMapping = T.ACESFilmicToneMapping; r.setClearColor(0, 0); r.render(stage, eye);
    const out = Object.assign(document.createElement("canvas"), { width: 360, height: 360 }), g = out.getContext("2d");
    g.imageSmoothingQuality = "high"; g.drawImage(small, 0, 0, 360, 360);
    r.dispose(); r.forceContextLoss();
    return toWebp(out, .92);
  }

  // ---------- making the skin ----------
  const parse = async (b) => (kindOf() === "skin" ? prepareMade : prepareItem)((await loader.parseAsync(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), "")).scene);
  const mb = (n) => (n / 1e6).toFixed(n < 1e7 ? 1 : 0) + " MB";
  // A pickaxe in a skin's file is a prop. In a pickaxe's file it's the item.
  const isProp = (p) => (kindOf() === "skin" ? p.prop : p.scenery);
  const hidden = () => new Set([...$("parts").querySelectorAll("input:not(:checked)")].map((i) => +i.value));
  const settings = () => ({ turn: +$("turn").value, size: $("size").value / 100, lift: $("lift").value / 100, hidden: hidden(), pose: $("pose").checked, tilt: +$("tilt").value, out: $("out").value / 100, flip: $("flip").checked, ride: $("ride").checked });
  function busy(text) { $("busy").hidden = !text; $("busy").textContent = text ?? ""; }
  // Small enough to load quickly, with smaller pictures only when that's needed.
  async function wrap(built) {
    const made = await pack(built, encode, credit());
    if (made.length < 6e6) return made;
    built.shrunk = true; return pack(built, encode, credit(), 512);
  }
  async function make(first = false) {
    const mine = ++job;
    const kind = kindOf(); ready = false; update(); busy("Building the " + kinds[kind].what + "…"); await wait(30);
    try {
      if (kind !== "skin") return await makeItem(kind, mine, first);
      skin ??= stand(model);
      let tries = 0;
      const best = await repair(settings(), {
        build: async (set) => { if (tries++) { busy("Fixing it…"); await wait(20); } return build(skin, set); },
        test: async (built) => trial(await parse(built.made = await wrap(built))),
      }, !!first);
      best.made = best.built.made;
      if (first === true && skin.rigged && best.result.stretch >= .3) throw new SkinError("I built a skeleton for it, but it still bends badly. Try a model that already has a skeleton.");
      if (mine !== job) return;
      if (first) { $("pose").checked = !!best.set.pose; $("size").value = Math.round(best.set.size * 100); $("lift").value = Math.round(best.set.lift * 100); }
      if (mine !== job) return;
      const [shown, posed] = [await parse(best.made), await parse(best.made)], icon = await snapshot(posed);
      if (mine !== job) return;
      current = best; await put(shown);
      if (mine !== job) return;
      bytes = best.made; URL.revokeObjectURL($("icon").src); picture = icon; $("icon").src = URL.createObjectURL(icon);
      report(best); ready = true; busy();
    } catch (e) { if (mine === job) { if (first === true) return refuse(e); fail(e); } }
    update();
  }
  async function makeItem(kind, mine, first) {
    const built = buildItem(model, kind, settings()), made = built.made = await wrap(built);
    if (mine !== job) return;
    const icon = await portrait(await parse(made), kind), shown = await parse(made);
    if (mine !== job) return;
    const same = current?.built.kind === kind && doll;
    current = { built, made, fixes: [] }; await put(shown);
    if (mine !== job) return;
    if (first || !same) { turn = kind === "pack" ? Math.PI - .45 : kind === "glider" ? -.5 : -.3; setMove("stand"); }
    bytes = made; URL.revokeObjectURL($("icon").src); picture = icon; $("icon").src = URL.createObjectURL(icon);
    reportItem(current); ready = true; busy(); update();
  }
  function reportItem({ built, made }) {
    const list = [], { kind, box } = built, name = kinds[kind].name.toLowerCase(), s = box.getSize(new T.Vector3());
    const say = (ok, good, bad) => list.push(line(ok ? "good" : "warn", ok ? good : bad));
    if (model.recolored) list.push(line("fix", "Fixed: Its colors were stored in the wrong place, so I moved them back."));
    if (built.lighter) list.push(line("fix", "Fixed: Cut it from " + Math.round(built.before / 1000) + "k to " + Math.round(built.triangles / 1000) + "k triangles, so it doesn't slow down matches."));
    if (built.shrunk) list.push(line("fix", "Fixed: Made its pictures smaller, so it loads faster."));
    if (built.lost) list.push(line("fix", "Fixed: A picture in the file was broken, so that part got a plain color."));
    list.push(line("good", "Sized for the game: " + Math.round(Math.max(s.x, s.y, s.z) * 100) + " cm."));
    if (kind === "tool") say(built.grip < .06, "Both hands hold the handle.", "The hands miss the handle a little. Use Turn, Lean or Upside down under Fix how it looks.");
    if (kind === "tool") list.push(line("good", "Swings like the other pickaxes. Press Swing to check the blade faces the right way."));
    if (kind === "pack") say(box.min.z > -.75, "Sits against the back.", "It sticks out far behind the player. Try a smaller size.");
    if (kind === "glider") list.push(line("good", $("ride").checked ? "The player sits on it." : "The player hangs from it."));
    if (kind === "glider") list.push(line("good", "Check that it points the same way as the player. If not, set Turn to 180."));
    say(built.triangles <= 8e4, Math.round(built.triangles / 1000) + "k triangles, light enough for a match.", "This is heavy and can slow down matches.");
    say(made.length < 6e6, "File went from " + mb(original.size) + " to " + mb(made.length) + ".", "Still " + mb(made.length) + ". It will load slowly.");
    const off = model.parts.filter((p) => isProp(p) && hidden().has(p.i));
    if (off.length) list.push(line("warn", "Hidden, because it isn't part of the " + name + ": " + [...new Set(off.map((p) => p.name))].join(", ") + ". Turn it back on under Fix how it looks."));
    $("checks").replaceChildren(...list);
  }
  function refuse(e) {
    if (!(e instanceof SkinError)) console.error(e);
    const name = original.name; home();
    $("dropTitle").textContent = "That one won't work"; $("dropText").textContent = name + ": " + (e instanceof SkinError ? e.message : "Something went wrong. " + e.message);
    $("dropMore").hidden = false;
  }
  function fail(e) {
    if (!(e instanceof SkinError)) console.error(e);
    busy(); $("checks").replaceChildren(line("bad", e instanceof SkinError ? e.message : "Something went wrong with this file: " + e.message));
    if (doll) { pivot.remove(doll.actor); doll = null; }
    bytes = null;
  }
  const line = (kind, text) => Object.assign(document.createElement("li"), { className: kind, textContent: text });
  function report({ built, made, result, fixes }) {
    const list = [], fixed = [...fixes];
    if (skin.rigged) fixed.unshift(skin.trouble ? "Its skeleton couldn't be used, so I built a new one. Watch it run to check the arms and legs." : "It had no skeleton, so I built one. Watch it run to check the arms and legs.");
    if (skin.recolored) fixed.push("Its colors were stored in the wrong place, so I moved them back.");
    if (built.lighter) fixed.push("Cut it from " + Math.round(built.before / 1000) + "k to " + Math.round(built.triangles / 1000) + "k triangles, so it doesn't slow down matches.");
    if (built.shrunk) fixed.push("Made its pictures smaller, so it loads faster.");
    if (built.lost) fixed.push("A picture in the file was broken, so that part got a plain color.");
    if (built.swapped) fixed.push("Left and right were swapped in the file, so I switched them.");
    if (!skin.rigged && built.added.some((k) => !/_01_/.test(k))) fixed.push("Added joints that were missing.");
    for (const text of fixed) list.push(line("fix", "Fixed: " + text));
    const say = (ok, good, bad, kind = "warn") => list.push(line(ok ? "good" : kind, ok ? good : bad));
    say(true, "Skeleton found, facing forward and " + built.height.toFixed(2) + " m tall.");
    say(result.stretch < .2, "Moves without stretching.", "Something still stretches when it moves. Watch it run, then hide that part.");
    say(result.grip < .15, "Hands reach the pickaxe.", "The hands still miss the pickaxe a little. Try another size.");
    say(result.sink < .06, "Feet stay on the floor.", "Something still sinks into the floor. Raise it, or hide that part.");
    say(built.triangles < 9e4, Math.round(built.triangles / 1000) + "k triangles, light enough for a match.", Math.round(built.triangles / 1000) + "k triangles is heavy. It can slow down matches with many players.");
    say(made.length < 6e6, "File went from " + mb(original.size) + " to " + mb(made.length) + ".", "Still " + mb(made.length) + ". It will load slowly.");
    const off = skin.parts.filter((p) => isProp(p) && hidden().has(p.i));
    if (off.length) list.push(line("warn", "Hidden, because it looks like a prop: " + [...new Set(off.map((p) => p.name))].join(", ") + ". Turn it back on under Fix how it looks."));
    if (built.left.length) list.push(line("warn", "Left out, because the file has " + (built.left.length === 1 ? "it" : "them") + " far away from the body: " + built.left.join(", ") + "."));
    const dark = built.groups.filter((g) => !g.material.map && Math.max(...g.material.color.toArray()) < .02).reduce((n, g) => n + g.index.length / 3, 0);
    if (dark > built.triangles * .6) list.push(line("warn", "Most of this model is black, because the file has no colors for it. Another download may have them."));
    $("checks").replaceChildren(...list);
  }
  const credit = () => ({ title: model?.credit.title ?? "", author: $("author").value.trim(), license: $("license").value.trim(), source: $("source").value.trim() });
  function update() {
    const rarity = rarities[rarityOf()] ?? rarities.rare, price = +$("price").value;
    document.documentElement.style.setProperty("--a", rarity.colors[0]); document.documentElement.style.setProperty("--b", rarity.colors[1]);
    $("cardName").textContent = $("name").value.trim() || "Item name"; $("cardPrice").textContent = price ? price.toLocaleString() + " V-Bucks" : "Free";
    for (const [id, unit] of [["turn", "°"], ["tilt", "°"], ["size", "%"], ["lift", " cm"], ["out", " cm"]]) document.querySelector(`output[for=${id}]`).textContent = $(id).value + unit;
    const kind = kindOf(); $("kind").disabled = !!shopId || selling; $("axe").hidden = kind === "tool"; $("moves").hidden = !original || kind === "glider";
    for (const e of document.querySelectorAll("[data-for]")) e.hidden = !e.dataset.for.split(" ").includes(kind);
    $("liftName").textContent = kind === "skin" ? "Height off the floor" : "Higher or lower"; $("size").min = kind === "skin" ? 70 : 40; $("size").max = kind === "skin" ? 130 : 250; $("lift").min = kind === "skin" ? -20 : -80; $("lift").max = kind === "skin" ? 20 : 80;
    const law = licence($("license").value); $("licence").textContent = law.text; $("licence").className = law.ok === false ? "bad" : "";
    $("save").disabled = $("download").disabled = $("publish").disabled = !ready || law.ok === false || selling;
    if (!selling) $("publish").textContent = shopId ? "Update in the shop" : "Publish";
  }
  async function load(file, saved) {
    const mine = ++job;
    ready = false; bytes = null; skin = model = current = null; cache = new Map();
    $("drop").hidden = $("start").hidden = true; $("work").hidden = $("another").hidden = false; $("moves").hidden = true; $("note").textContent = "";
    if (doll) { pivot.remove(doll.actor); doll = null; }
    $("icon").removeAttribute("src"); $("checks").replaceChildren(); busy("Opening " + file.name + "…"); await wait(30);
    original = file; draftId = saved?.id ?? null; shopId = saved?.shopId ?? null; if (shopId) sellers(); ownPrice = !!saved;
    let next;
    try {
      if (file.size > 150e6) throw new SkinError("This file is " + mb(file.size) + ". The limit is 150 MB.");
      next = await read(await file.arrayBuffer(), loader);
    } catch (e) { if (mine === job) refuse(e); return; }
    if (mine !== job) return;
    model = next;
    let kind = saved ? saved.kind ?? "skin" : null;
    if (!kind) { let person = null; try { person = stand(model); } catch (e) { if (!(e instanceof SkinError)) console.warn(e); } kind = guess(model, file.name, !!person); if (kind === "skin") skin = person; }
    $("panel").elements.kind.value = kind;
    const fix = saved?.fix ?? {}, c = saved?.credit ?? model.credit;
    $("name").value = saved?.name ?? niceName(model.credit.title, file.name);
    $("panel").elements.rarity.value = saved?.rarity ?? "rare"; $("price").value = saved?.price ?? rarities.rare.price;
    $("turn").value = fix.turn ?? 0; $("size").value = Math.round((fix.size ?? 1) * 100); $("lift").value = Math.round((fix.lift ?? 0) * 100); $("pose").checked = !!fix.pose; $("tilt").value = fix.tilt ?? 0; $("out").value = Math.round((fix.out ?? 0) * 100); $("flip").checked = !!fix.flip; $("ride").checked = !!fix.ride;
    $("author").value = c.author; $("license").value = c.license; $("source").value = c.source;
    $("parts").replaceChildren(...model.parts.map((p) => {
      const li = document.createElement("li"), label = document.createElement("label"), box = Object.assign(document.createElement("input"), { type: "checkbox", value: p.i, checked: fix.hidden ? !fix.hidden.has(p.i) : !isProp(p) });
      label.append(box, p.name, Object.assign(document.createElement("small"), { textContent: p.triangles.toLocaleString() }));
      li.append(label); return li;
    }));
    update(); await make(!saved);
  }

  // ---------- the shop ----------
  const shop = manage;
  const base64 = (b) => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result.slice(r.result.indexOf(",") + 1)); r.onerror = () => no(r.error); r.readAsDataURL(b); });
  async function patient(op, data) {
    for (let i = 0; ; i++) try { return await shop(op, data); } catch (e) { if (i === 2 || (e.status && e.status < 500)) throw e; await wait(800 * (i + 1)); }
  }
  $("publish").onclick = async () => {
    if ($("publish").disabled || !$("panel").reportValidity()) return;
    const name = $("name").value.trim(), price = +$("price").value, cost = price ? price.toLocaleString() + " V-Bucks" : "free";
    if (!confirm((shopId ? "Update “" + name + "” for everyone (" + cost + ")?" : "Put “" + name + "” in " + (local ? "the test shop on this computer" : "everyone's Item Shop") + " (" + cost + ")?") + " Only publish models you're allowed to use.")) return;
    selling = true; update();
    let helped = "";
    const say = (t) => ($("publish").textContent = $("note").textContent = t);
    try {
      say("Getting it ready…");
      const glb = await finished(), blob = new Blob([glb]), icon = await base64(picture), rarity = rarityOf();
      let sold = null;
      // Problems with an obvious answer get fixed here instead of being handed back.
      for (let round = 0; !sold; round++) try {
        const { upload, parts, part } = await patient("begin", { id: shopId, type: kindOf(), name, price, rarity, credit: credit(), size: glb.length, icon });
        for (let n = 0; n < parts; n++) { say("Uploading " + Math.round(n / parts * 100) + "%"); await patient("part", { upload, n, data: await base64(blob.slice(n * part, (n + 1) * part)) }); }
        say("Putting it in the shop…");
        sold = (await shop("finish", { upload })).skin;
      } catch (e) {
        if (round >= 3) throw e;
        if (/was deleted/.test(e.message) && shopId) { shopId = null; helped = " The old one was deleted, so this is a new one."; }
        else if (/expired|got lost/.test(e.message)) helped = " The upload broke off once, so I sent it again.";
        else if (e.status && e.status < 500) throw e;
        else {
          // The last answer can get lost after the skin was already stored.
          say("Checking the shop…"); await wait(1500);
          sold = (await patient("list")).skins.find((s) => s.size === glb.length && s.name === name && s.price === price && s.rarity === rarity && (!shopId || s.id === shopId) && Math.abs(Date.now() - s.changed) < 120000) ?? null;
          helped = " The connection dropped once, so I checked it for you.";
        }
      }
      shopId = sold.id; await keep().catch(() => {}); drafts(); sellers();
      $("note").textContent = name + (local ? " is in the test shop on this computer." : " is in today's Item Shop. Players see it the next time they open the shop.");
      $("note").textContent += helped;
    } catch (e) { $("note").textContent = "Couldn't publish: " + e.message; }
    selling = false; update();
  };
  async function sellers() {
    $("shop").hidden = false;
    let all;
    try { const now = await shop("list"); all = now.skins; saleShop.saved = now.shop ?? null; onSale(); } catch (e) { $("shopNote").textContent = "Couldn't load the shop: " + e.message; $("noSold").hidden = true; return; }
    // A skin deleted from the shop can be published again as a new one.
    if (shopId && !all.some((s) => s.id === shopId)) { shopId = null; update(); }
    $("noSold").hidden = !!all.length;
    $("sold").replaceChildren(...all.map((s) => {
      const li = document.createElement("li"), text = document.createElement("div"), img = new Image(), r = rarities[s.rarity];
      li.className = s.live ? "" : "out"; li.style.setProperty("--a", r.colors[0]); li.style.setProperty("--b", r.colors[1]);
      img.src = madePicture(s); img.alt = "";
      text.append(Object.assign(document.createElement("b"), { textContent: s.name }), Object.assign(document.createElement("small"), { textContent: s.live ? kinds[s.type ?? "skin"].name + ", " + r.name + ", " + s.price.toLocaleString() + " V-Bucks" : "Not for sale" }));
      const act = (label, run) => { const b = Object.assign(document.createElement("button"), { type: "button", textContent: label }); b.setAttribute("aria-label", label + ": " + s.name); b.onclick = async () => { b.disabled = true; $("shopNote").textContent = ""; try { await run(); await sellers(); } catch (e) { b.disabled = false; $("shopNote").textContent = e.message; } }; return b; };
      li.append(img, text, act(s.live ? "Take out" : "Put back", () => shop("live", { id: s.id, live: !s.live })),
        act("Delete", async () => { if (confirm("Delete “" + s.name + "” for good? Players who bought it lose it and get their V-Bucks back.")) await shop("delete", { id: s.id }); }));
      return li;
    }));
  }

  async function onSale() {
    await restock(true); const saved = saleShop.saved, n = Object.values(lineup(catalog, saved)).flat().length;
    $("shopState").textContent = n + " items today. " + (!picked(saved) ? "Picked at random." : saved.keep ? "Stays until you change it." : "Picked by staff, random again tomorrow.");
  }
  $("editShop").onclick = async () => {
    $("editShop").disabled = true;
    try { await (await import("./shop-edit.mjs?v=141")).editShop({ saved: onSale }); } catch (e) { $("shopNote").textContent = "Couldn't open the shop editor: " + e.message; }
    $("editShop").disabled = false;
  };

  // ---------- drafts ----------
  const store = new Promise((ok, no) => { const r = indexedDB.open("nova-skin-maker", 1); r.onupgradeneeded = () => r.result.createObjectStore("drafts", { keyPath: "id" }); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
  store.catch(() => {});
  const db = async (mode, run) => { const t = (await store).transaction("drafts", mode), r = run(t.objectStore("drafts")); return new Promise((ok, no) => { t.oncomplete = () => ok(r.result); t.onerror = t.onabort = () => no(t.error); }); };
  async function drafts() {
    const all = (await db("readonly", (s) => s.getAll()).catch(() => [])).sort((a, b) => b.at - a.at);
    for (const i of $("drafts").querySelectorAll("img")) URL.revokeObjectURL(i.src);
    $("noDrafts").hidden = !!all.length;
    $("drafts").replaceChildren(...all.map((d) => {
      const li = document.createElement("li"), text = document.createElement("div"), img = new Image(), r = rarities[d.rarity];
      li.style.setProperty("--a", r.colors[0]); li.style.setProperty("--b", r.colors[1]);
      img.src = URL.createObjectURL(d.icon); img.alt = "";
      text.append(Object.assign(document.createElement("b"), { textContent: d.name }), Object.assign(document.createElement("small"), { textContent: kinds[d.kind ?? "skin"].name + ", " + r.name + ", " + d.price.toLocaleString() + " V-Bucks" }));
      const edit = Object.assign(document.createElement("button"), { type: "button", textContent: "Open", onclick: () => load(new File([d.original], d.file), d) });
      const drop = Object.assign(document.createElement("button"), { type: "button", textContent: "Delete" });
      edit.setAttribute("aria-label", "Open " + d.name); drop.setAttribute("aria-label", "Delete " + d.name);
      drop.onclick = async () => { if (confirm("Delete the draft “" + d.name + "”? You can't undo this.")) { await db("readwrite", (s) => s.delete(d.id)); drafts(); } };
      li.append(img, text, edit, drop); return li;
    }));
  }
  // The credit is written into the file, so it always travels with the skin.
  const finished = async () => (bytes = await pack(current.built, encode, credit(), current.built.shrunk ? 512 : 1024));
  async function keep() {
    const glb = await finished(); draftId ??= crypto.randomUUID();
    await db("readwrite", (s) => s.put({ id: draftId, shopId, kind: kindOf(), at: Date.now(), name: $("name").value.trim(), rarity: rarityOf(), price: +$("price").value, credit: credit(), fix: settings(), icon: picture, glb: new Blob([glb], { type: "model/gltf-binary" }), original, file: original.name }));
  }
  $("panel").addEventListener("submit", async (e) => {
    e.preventDefault(); if ($("save").disabled) return;
    $("save").disabled = true; $("note").textContent = "Saving…";
    try {
      await keep();
      $("note").textContent = "Saved in this browser."; drafts();
    } catch (error) { $("note").textContent = error?.name === "QuotaExceededError" ? "This browser is out of space. Delete an old draft and try again." : "Couldn't save: " + error.message; }
    update();
  });
  $("download").onclick = async () => {
    const id = $("name").value.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "skin";
    for (const [blob, end] of [[new Blob([await finished()]), ".glb"], [picture, ".webp"]]) {
      const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(blob), download: id + end }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 10000); await wait(300);
    }
  };

  // ---------- controls ----------
  $("kind").append(...Object.entries(kinds).map(([id, k]) => { const l = document.createElement("label"); l.append(Object.assign(document.createElement("input"), { type: "radio", name: "kind", value: id, checked: id === "skin" }), k.name); return l; }));
  const straight = () => { for (const id of ["turn", "lift", "tilt", "out"]) $(id).value = 0; $("size").value = 100; $("pose").checked = $("flip").checked = $("ride").checked = false; };
  $("kind").addEventListener("change", () => { straight(); for (const i of $("parts").querySelectorAll("input")) i.checked = !model || !isProp(model.parts[i.value]); update(); if (model) make("again"); });
  $("rarity").append(...Object.entries(rarities).map(([id, r]) => {
    const l = document.createElement("label"); l.style.setProperty("--a", r.colors[0]); l.style.setProperty("--b", r.colors[1]);
    l.append(Object.assign(document.createElement("input"), { type: "radio", name: "rarity", value: id, checked: id === "rare" }), r.name); return l;
  }));
  $("price").value = rarities.rare.price;
  $("rarity").addEventListener("change", () => { if (!ownPrice) $("price").value = rarities[rarityOf()].price; update(); });
  $("price").addEventListener("input", () => { ownPrice = true; });
  $("panel").addEventListener("input", (e) => { $("note").textContent = ""; update(); if (e.target.closest("#fixes") && model) { ready = false; update(); clearTimeout(make.later); make.later = setTimeout(make, 350); } });
  $("reset").onclick = () => { straight(); for (const i of $("parts").querySelectorAll("input")) i.checked = !model || !isProp(model.parts[i.value]); if (model) make(true); };
  for (const b of document.querySelectorAll("[data-move]")) b.onclick = () => setMove(b.dataset.move);
  $("axe").onclick = () => { const on = $("axe").getAttribute("aria-pressed") !== "true"; $("axe").setAttribute("aria-pressed", on); if (doll && !wing) { doll.wand.visible = on; if (on) doll.drawWand(); } };
  const home = () => { job++; clearTimeout(make.later); busy(); if (doll) pivot.remove(doll.actor); doll = wing = skin = model = original = current = bytes = null; ready = false; $("dropTitle").textContent = "Drop a model here"; $("dropText").textContent = "A .glb file of a skin, pickaxe, back bling or glider. Or click to choose one."; $("dropMore").hidden = true; $("drop").hidden = $("start").hidden = false; $("work").hidden = $("another").hidden = $("moves").hidden = true; drafts(); sellers(); };
  $("another").onclick = home;
  $("file").onchange = (e) => { const f = e.target.files[0]; e.target.value = ""; if (f) load(f); };
  addEventListener("dragover", (e) => { e.preventDefault(); view.classList.add("over"); });
  addEventListener("dragleave", (e) => { if (!e.relatedTarget) view.classList.remove("over"); });
  addEventListener("drop", (e) => { e.preventDefault(); view.classList.remove("over"); const f = e.dataTransfer.files[0]; if (f) load(f); });
  update(); drafts(); sellers();
}
