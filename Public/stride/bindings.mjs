import { items } from "./loadout.mjs?v=145";
const groups = {
  Movement: {
    KeyW: "Forward",
    KeyS: "Backward",
    KeyA: "Left",
    KeyD: "Right",
    ShiftLeft: "Sprint",
    Space: "Jump",
    KeyC: "Crouch / slide",
    Equal: "Auto run",
    KeyQ: "Walk",
  },
  Tools: {
    Digit1: "Pickaxe",
    KeyE: "Interact / last weapon",
    KeyX: "Next weapon",
    KeyF: "Use item",
    KeyP: "Practice stars",
    ...Object.fromEntries(items.filter((it) => it.code).map((it, i) => [it.code, i < 5 ? "Weapon slot " + (i + 1) : "Backpack " + (i - 4)])),
  },
  Build: {
    KeyB: "Toggle building",
    Digit2: "Wall",
    Digit3: "Floor",
    Digit4: "Ramp",
    Digit5: "Cone",
    KeyG: "Edit / confirm",
    KeyZ: "Undo / reset edit",
    KeyH: "Toggle edit on release",
    KeyT: "Rotate ramp",
  },
  Other: { Tab: "Inventory", KeyO: "Emotes", KeyL: "Mouse capture", KeyM: "Map / change ground", KeyR: "Reset field" },
};
const ids = Object.values(groups).flatMap((g) => Object.keys(g));
const normalize = (key) => (key === "ShiftRight" ? "ShiftLeft" : key);
const allowed =
  /^(Key[A-Z]|Digit\d|ShiftLeft|ControlLeft|Space|Tab|CapsLock|Backquote|Minus|Equal|BracketLeft|BracketRight|Semicolon|Quote|Backslash|Period|Slash|Mouse[345])$/;
const format = (key) =>
  ({
    ShiftLeft: "Left Shift",
    ControlLeft: "Left Ctrl",
    Backquote: "`",
    Minus: "-",
    Equal: "=",
    BracketLeft: "[",
    BracketRight: "]",
    Semicolon: ";",
    Quote: "'",
    Period: ".",
    Slash: "/",
    Backslash: "\\",
    CapsLock: "Caps",
  })[key] ?? key.replace(/^(Key|Digit)/, "");
export function layout(classic = false) {
  const keys = Object.fromEntries(ids.map(id => [id,id]));
  keys.KeyC="ControlLeft";
  if (!classic) Object.assign(keys, {
    Digit2:"KeyZ", Digit3:"KeyX", Digit4:"KeyC", Digit5:"KeyV", KeyX:"KeyG",
    KeyG:"KeyQ", Digit1:"KeyF", Digit6:"Digit1", Digit7:"Digit2",
    Digit8:"Digit3", Digit9:"Digit4", Digit0:"Digit5",
    KeyQ:"KeyU", KeyZ:"KeyY", KeyF:"KeyI"
  });
  return keys;
}
export function restoreLayout(saved) {
  if (!saved) return layout();
  const previousDefault={...layout(),Digit2:"KeyQ",Digit3:"KeyC",Digit4:"KeyV",Digit5:"KeyG",KeyX:"KeyX",KeyG:"KeyF",Digit1:"KeyZ"};
  // Versioned saves are explicit player choices, even if they match an old preset.
  const explicit=saved.version===2;
  const map={...(explicit?saved.keys:saved)};
  // The inventory key came later. Older saves get a free key for it.
  if(!Object.hasOwn(map,"Tab"))map.Tab=["Tab","KeyO","Backquote","CapsLock",...ids].find(key=>!Object.values(map).includes(key));
  // So did the emote wheel.
  if(!Object.hasOwn(map,"KeyO"))map.KeyO=["KeyO","Quote","Semicolon","Backquote",...ids].find(key=>!Object.values(map).includes(key));
  if(!explicit){
    if(ids.every(id=>map[id]===previousDefault[id]))return layout();
    if(!Object.hasOwn(map,"Equal")){
      const oldQuick={...previousDefault,KeyC:"KeyG",Digit5:"ShiftLeft",ShiftLeft:"CapsLock"};
      const oldClassic={...layout(true),KeyC:"KeyC"};
      const existing=ids.filter(id=>id!=="Equal");
      if(existing.every(id=>map[id]===oldQuick[id]))return layout();
      if(existing.every(id=>map[id]===oldClassic[id]))return layout(true);
      map.Equal=["Equal","Minus","Backquote","CapsLock",...ids].find(key=>!Object.values(map).includes(key));
    }
  }
  return ids.every(id=>allowed.test(map[id])) && new Set(ids.map(id=>map[id])).size===ids.length ? map : layout();
}
let currentBindings;
export function bindings() {
  if(currentBindings)return currentBindings;
  const store = "nova.stride.bindings.v1",
    menu = document.querySelector("#options"),
    list = document.querySelector("#bindList");
  let map = {},
    active = null;
  try {
    const saved = JSON.parse(localStorage.getItem(store));
    map = restoreLayout(saved);
  } catch {}
  function reset() {
    map = layout();
  }
  if (!map.KeyW) reset();
  for (const button of menu.querySelectorAll("[data-layout]")) {
    button.onclick = () => {
      active = null;
      map = layout(button.dataset.layout === "classic");
      refresh(true);
    };
  }
  const name = (id) => format(map[id] ?? id);
  const translate = (key) =>
    ids.find((id) => map[id] === normalize(key)) ??
    (ids.includes(normalize(key)) ? null : key);
  function refresh(save = false) {
    if (save)
      try {
        localStorage.setItem(store, JSON.stringify({version:2,keys:map}));
      } catch {
        document.querySelector("#saveStatus").textContent = "Session only";
      }
    document.querySelectorAll("[data-bind]").forEach((el) => {
      el.textContent = name(el.dataset.bind);
    });
    document
      .querySelector("#wand")
      .setAttribute("aria-keyshortcuts", name("Digit1"));
    if (!document.pointerLockElement) {
      document.querySelector("#look").textContent =
        name("KeyL") + " · Capture mouse";
      document.querySelector("#aimHint").textContent =
        name("KeyL") + " capture mouse";
    }
    document.querySelector("#release").dataset.key = name("KeyH");
    document.querySelector("#release").title =
      name("KeyH") + " · Switch confirmation mode";
    document.querySelector("#info").title = "Settings and controls (comma)";
    for (const button of list.querySelectorAll("button")) {
      button.classList.toggle("listening", active === button);
      if (active === button) button.textContent = "Press key";
    }
  }
  for (const [group, entries] of Object.entries(groups)) {
    const box = document.createElement("fieldset");
    box.innerHTML = "<legend>" + group + "</legend>";
    for (const [code, label] of Object.entries(entries)) {
      const row = document.createElement("div"),
        button = document.createElement("button");
      row.textContent = label;
      button.dataset.bind = code;
      button.setAttribute("aria-label", "Rebind " + label);
      button.onclick = () => {
        active = active === button ? null : button;
        refresh();
      };
      row.append(button);
      box.append(row);
    }
    list.append(box);
  }
  function assign(code) {
    const id = active.dataset.bind,
      used = translate(code);
    if (used && ids.includes(used)) map[used] = map[id];
    map[id] = normalize(code);
    active = null;
    refresh(true);
  }
  window.addEventListener(
    "keydown",
    (e) => {
      if (!menu.open || !active) return;
      e.stopImmediatePropagation();
      e.preventDefault();
      if (e.code === "Escape") {
        active = null;
        refresh();
        return;
      }
      if (!e.repeat && allowed.test(normalize(e.code))) assign(e.code);
    },
    true,
  );
  window.addEventListener(
    "mousedown",
    (e) => {
      if (
        menu.open &&
        active &&
        e.button >= 1 &&
        e.button !== 2 &&
        e.button <= 4
      ) {
        e.preventDefault();
        assign("Mouse" + (e.button === 1 ? 3 : e.button + 1));
      }
    },
    true,
  );
  menu.addEventListener("close", () => {
    active = null;
    refresh();
  });
  menu.addEventListener("focusin", (e) => {
    if (active && e.target !== active) {
      active = null;
      refresh();
    }
  });
  refresh();
  return currentBindings = {
    name,
    translate,
    refresh,
    reset() {
      active = null;
      reset();
      refresh(true);
    },
  };
}
