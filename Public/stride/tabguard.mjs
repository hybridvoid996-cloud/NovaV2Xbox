// Crouch is Ctrl and forward is W, and together they are the browser's shortcut
// for closing the tab. A page only gets those keys while it is fullscreen, so
// the game goes fullscreen when it takes the mouse. In a window, the browser at
// least asks before it closes the match.
const saved = "royale.window";
// Everything next to Ctrl that browsers use, and Escape so it only frees the mouse
// (holding Escape still leaves fullscreen). Alt, Tab and the Windows key are left alone.
export const taken = ["ControlLeft", "ControlRight", "Escape", ...[..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"].map((k) => "Key" + k), ...[..."1234567890"].map((k) => "Digit" + k)];
export function tabGuard({ win = window, crouch = () => "ControlLeft", playing = () => true } = {}) {
  const doc = win.document;
  // Nova shows the game in a frame, and only the page around it may take keys.
  const around = () => { try { return win.top.document ? win.top : win; } catch { return win; } };
  const keyboard = () => around().navigator?.keyboard;
  const able = () => !!keyboard()?.lock && !!doc.documentElement.requestFullscreen;
  const whole = () => !!(doc.fullscreenElement || around().document.fullscreenElement);
  let choice = null, armed = false;
  try { choice = win.localStorage.getItem(saved); } catch {}
  const wanted = () => choice ? choice === "full" : able() && /^Control/.test(crouch());
  // The keys belong to the game for as long as it fills the screen.
  const settle = async () => { try { if (whole()) await keyboard()?.lock?.(taken); else keyboard()?.unlock?.(); } catch {} };
  const ask = (e) => { e.preventDefault(); e.returnValue = "Leave the match?"; };
  // The question is only there while Ctrl is down, so every normal way out stays quick.
  const arm = (on) => { if (on === armed) return; armed = on; win[on ? "addEventListener" : "removeEventListener"]("beforeunload", ask); };
  win.addEventListener("keydown", (e) => arm((e.ctrlKey || /^Control/.test(e.code)) && playing()), true);
  win.addEventListener("keyup", (e) => { if (!e.ctrlKey) arm(false); }, true);
  win.addEventListener("blur", () => arm(false));
  win.addEventListener("pagehide", () => { try { keyboard()?.unlock?.(); } catch {} });
  doc.addEventListener("fullscreenchange", settle);
  async function enter() { if (!whole()) await doc.documentElement.requestFullscreen({ navigationUI: "hide" }); await settle(); }
  return {
    get wanted() { return wanted(); }, get armed() { return armed; },
    // The game took the mouse.
    async captured() { if (whole()) return settle(); if (wanted()) try { await enter(); } catch {} },
    // From the settings, and remembered from then on.
    async choose(full) { choice = full ? "full" : "window"; try { win.localStorage.setItem(saved, choice); } catch {} if (full) await enter(); else if (doc.fullscreenElement) await doc.exitFullscreen(); },
  };
}
let one = null;
export const guard = (options) => one ??= tabGuard(options);
