// Lobby furniture that isn't part of a match: icon buttons, party spots, the
// news card and the bar along the bottom. Existing controls keep their ids.
const $ = (id) => document.getElementById(id);
const make = (tag, name, text) => { const n = document.createElement(tag); if (name) n.className = name; if (text) n.textContent = text; return n; };
const picture = (d) => { const n = make("span", "ico"); n.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">${d}</svg>`; return n; };
const icons = {
  friends: '<circle cx="8.5" cy="8" r="4"/><path d="M1 20c0-5 3-7.5 7.5-7.5S16 15 16 20z"/><circle cx="17" cy="9" r="3"/><path d="M17.8 20H23c0-4-2-6.500-5.500-6.500-1 0-1.800.2-2.500.6 1.800 1.400 2.800 3.400 2.800 5.900z"/>',
  menu: '<path d="M2 4h20v4H2zM2 10h20v4H2zM2 16h20v4H2z"/>',
  flag: '<path d="M4 2h3v20H4zM8 3h13l-4 5 4 5H8z"/>',
  aim: '<path d="M10.500 1h3v5h-3zM10.500 18h3v5h-3zM1 10.500h5v3H1zM18 10.500h5v3h-5z"/><circle cx="12" cy="12" r="2.600"/>',
};
export const news = [
  { title: "Battle Pass: The Long Heist", line: "30 levels, 4 new outfits and a vault full of gold", art: "url(pass-hero.webp) 50% 30%/cover", open: "battlepass" },
  { title: "Meet Nova's heroes", line: "Originals rotate through the Item Shop", art: "url(keyart.webp) 50% 40%/125%", open: "market" },
  { title: "Stormwake Island", line: "Drop in solo, or with your party", art: "url(mode-solo.jpg) 62% 14%/165%", open: "terrain" },
  { title: "Party up", line: "Bring friends into Duos, Trios and Squads", art: "url(festival.webp) 50% 45%/210%", open: "social" },
];
export const dayOf = (now) => new Date(now).toISOString().slice(0, 10);

export function home() {
  const hall = $("hall"), dialog = $("locker"), calm = matchMedia("(prefers-reduced-motion:reduce)");
  // The backdrop should already be there when the loading screen lifts.
  const scene = new Image(); scene.src = "festival.webp";
  $("hall").querySelector("nav button:disabled").textContent = "Play";
  for (const [id, icon, label] of [["social", "friends", "Friends"], ["display", "menu", "Settings"]]) {
    const b = $(id); b.replaceChildren(picture(icons[icon])); b.setAttribute("aria-label", label); b.title = label; hall.append(b);
  }
  // Season
  const season = hall.querySelector(".season"), fresh = make("button", "fresh", "Battle Pass");
  season.prepend(make("small", "over", "Nova Royale"));
  season.querySelector(".rank").after(fresh);
  fresh.onclick = () => $("battlepass").click();
  for (const [id, icon] of [["sessions", "flag"], ["best", "aim"]]) $(id).parentNode.prepend(picture(icons[icon]));
  // One tag a day, gone once you've looked at the shop.
  let seen; try { seen = localStorage.getItem("royale.shopSeen"); } catch {}
  $("market").classList.toggle("tagged", seen !== dayOf(Date.now()));
  $("market").addEventListener("click", () => { $("market").classList.remove("tagged"); try { localStorage.setItem("royale.shopSeen", dayOf(Date.now())); } catch {} });
  // Empty places next to you
  for (const side of ["left", "right"]) { const b = make("button", "spot " + side, "+"); b.setAttribute("aria-label", "Invite a friend"); b.onclick = () => $("party").click(); hall.append(b); }
  const dock = make("div", "dock"); dock.append($("partyRoster"), $("party")); hall.append(dock);
  // News
  const card = make("div", "news"), show = make("button", "slide"), title = make("b"), line = make("small"), art = make("span", "art"), bars = make("div", "bars");
  show.append(art, title, line); card.append(show, bars);
  let at = 0;
  const turn = (n) => {
    at = (n + news.length) % news.length; const item = news[at];
    title.textContent = item.title; line.textContent = item.line; art.style.background = item.art;
    if (!calm.matches) art.animate?.([{ opacity: .2, transform: "scale(1.06)" }, { opacity: 1, transform: "none" }], { duration: 420, easing: "ease-out" });
    [...bars.children].forEach((b, i) => b.setAttribute("aria-current", String(i === at)));
  };
  news.forEach((item, i) => { const b = make("button"); b.setAttribute("aria-label", "News " + (i + 1) + ": " + item.title); b.onclick = () => turn(i); bars.append(b); });
  show.onclick = () => $(news[at].open).click();
  hall.append(card); turn(0);
  setInterval(() => { if (dialog.open && dialog.classList.contains("lobby") && !document.hidden && !calm.matches && $("drawer").hidden && !card.matches(":hover,:focus-within")) turn(at + 1); }, 6500);
}
