{ // Two views, one page: the wall (#) and a project (#id). Browser Back, Esc and the arrows all work.
const $ = id => document.getElementById(id), root = document.documentElement;
const src = n => `img/${n}.webp`, by = Object.fromEntries(PROJECTS.map(p => [p.id, p]));
let current = null, wallY = 0, running = null;

$("wall").innerHTML = PROJECTS.map((p, n) => `<article class="tile ${p.size}" id="t-${p.id}" style="background:${p.color};color:${p.ink}">
 <div class="cap"><h2><a id="a-${p.id}" href="#${p.id}">${p.name}</a></h2><p>${p.pitch}</p><p class="st">${p.status}</p></div>
 <div class="pic${p.phones ? " two" : ""}">${(p.phones || [p.shot]).map(s => `<img src="${src(s)}" alt=""${n > 3 ? ' loading="lazy" decoding="async"' : ""}>`).join("")}</div></article>`).join("");
$("list").insertAdjacentHTML("beforeend", PROJECTS.map(p => `<button id="l-${p.id}">${p.name}</button>`).join(""));

function fill(p) {
  $("stage").setAttribute("aria-label", p.name);
  $("frame").className = p.phones ? "two" : "";
  $("frame").style.background = p.color;
  $("frame").innerHTML = p.phones ? p.phones.map(s => `<img src="${src(s)}" alt="${p.name} phone screen">`).join("")
    : `<img class="main" src="${src(p.shot)}" alt="${p.name} screenshot">` + (p.phone ? `<img class="ph" src="${src(p.phone)}" alt="${p.name} on a phone">` : "");
  $("info").innerHTML = `<div class="head"><div><h2 id="ttl" tabindex="-1">${p.name}</h2><p>${p.pitch}</p></div>
   ${p.url ? `<a class="go" href="${p.url}" target="_blank" rel="noopener">${p.link}<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 12 12 4M5.500 4H12v6.500"/></svg></a>` : `<p class="note">${p.note}</p>`}</div>
   <div class="story">${p.story.map(([h, t], i) => `<section style="--i:${i + 1}"><h3>${h}</h3><p>${t}</p></section>`).join("")}</div>
   <dl class="facts" style="--i:4"><div><dt>Status</dt><dd>${p.status}</dd></div><div><dt>My role</dt><dd>Designed and directed by me, built with AI agents</dd></div><div><dt>Built with</dt><dd>${p.stack}</dd></div></dl>`;
  $("stage").scrollTop = 0;
}
function mark(id, jump) {
  const b = $("l-" + id), m = $("mark"), row = getComputedStyle($("list")).flexDirection === "row";
  for (const x of $("list").querySelectorAll("button")) x === b ? x.setAttribute("aria-current", "true") : x.removeAttribute("aria-current");
  if (jump) m.style.transition = "none";
  m.style.transform = row ? `translateX(${b.offsetLeft}px)` : `translateY(${b.offsetTop}px)`;
  m.style.width = row ? b.offsetWidth + "px" : "";
  if (jump) { m.offsetWidth; m.style.transition = ""; }
  if (row) $("list").scrollTo({ left: b.offsetLeft - 60, behavior: jump || calm() ? "auto" : "smooth" });
}
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const tag = (id, on) => { // lend the shared names to one tile while it moves
  const t = $("t-" + id); t.style.viewTransitionName = on ? "card" : ""; t.querySelector(".pic").style.viewTransitionName = on ? "shot" : ""; };
const ready = p => Promise.race([Promise.all([...(p.phones || [p.shot]), p.phone].filter(Boolean).map(s => { const i = new Image(); i.src = src(s); return i.decode().catch(() => {}); })), new Promise(r => setTimeout(r, 400))]);

async function show(id) {
  const next = by[id] ? id : null, prev = current;
  if (next === prev) return;
  current = next;
  document.title = (next ? by[next].name + ", " : "") + "Marco Rubio, projects";
  if (next) await ready(by[next]);
  if (current !== next) return;            // a newer click won
  running?.skipTransition();
  if (prev && next) return swap(prev, next);
  const opening = !!next, id2 = next || prev;
  if (opening) { wallY = scrollY; tag(id2, true); }
  const change = () => {
    if (opening) { tag(id2, false); fill(by[next]); }
    $("home").hidden = $("wall").hidden = opening; $("view").hidden = $("stage").hidden = !opening; $("view").classList.toggle("on", opening); root.classList.toggle("open", opening);
    if (opening) { mark(next, true); scrollTo(0, 0); }
    else {
      scrollTo(0, wallY);
      const r = $("t-" + prev).getBoundingClientRect();   // the project may have changed since: bring its tile into view
      if (r.top < 0 || r.top > innerHeight * .6) scrollTo(0, scrollY + r.top - innerHeight * .15);
      tag(prev, true);
    }
  };
  const end = () => { opening ? $("ttl")?.focus({ preventScroll: true }) : (tag(prev, false), $("a-" + prev).focus({ preventScroll: true })); };
  if (!document.startViewTransition || calm()) { change(); return end(); }
  const t = running = document.startViewTransition(change);
  t.ready.catch(() => {});
  t.finished.finally(() => { if (running === t) running = null; end(); });
}
// Project to project: the new one arrives from the side you are moving toward.
function swap(a, b) {
  const down = PROJECTS.indexOf(by[b]) > PROJECTS.indexOf(by[a]), old = $("frame").cloneNode(true);
  mark(b); $("say").textContent = by[b].name;
  if (calm()) return fill(by[b]);
  old.removeAttribute("id"); old.classList.add("ghost");
  const f = $("frame"), h = f.offsetHeight, { gap, paddingTop } = getComputedStyle(f); fill(by[b]);
  const box = { position: "absolute", inset: "0", height: "100%" };
  const wrap = document.createElement("div"); Object.assign(wrap.style, box, { background: old.style.background, zIndex: 0 });
  wrap.className = "ghost"; wrap.append(...old.childNodes);
  for (const i of wrap.querySelectorAll("img")) { i.style.animation = "none"; if (!i.classList.contains("ph")) Object.assign(i.style, i.classList.contains("main") ? { width: "100%", height: "100%", objectFit: "cover", objectPosition: "center top" } : {}); }
  if (old.classList.contains("two")) Object.assign(wrap.style, { display: "flex", justifyContent: "center", gap, paddingTop });
  const d = down ? 1 : -1, o = { duration: 460, easing: "cubic-bezier(.3,.85,.25,1)", fill: "both" };
  const holder = document.createElement("div"); Object.assign(holder.style, { ...box, zIndex: 2, overflow: "hidden", pointerEvents: "none" }); holder.append(wrap);
  f.append(holder);
  holder.animate([{ clipPath: "inset(0)" }, { clipPath: d > 0 ? "inset(0 0 100% 0)" : "inset(100% 0 0 0)" }], o).finished.catch(() => {}).then(() => holder.remove());
  wrap.animate([{ transform: "none" }, { transform: `translateY(${-d * 18}%)` }], o);
  for (const i of f.querySelectorAll(":scope > img:not(.ph)")) i.animate([{ transform: `translateY(${d * h * .18}px)` }, { transform: "none" }], { ...o, fill: "backwards" });
}

// Opening adds one history entry; switching projects reuses it; closing goes back through it.
let closing = false;
const go = id => { history.pushState({ in: true }, "", "#" + id); show(id); };
const flip = id => { if (closing) return; history.replaceState(history.state, "", "#" + id); show(id); };
const close = () => {
  if (closing || !current) return;
  if (history.state?.in) { closing = true; history.back(); }
  else { history.replaceState(null, "", location.pathname + location.search); show(null); }   // came straight to a project
};
const step = d => flip(PROJECTS[(PROJECTS.indexOf(by[current]) + d + PROJECTS.length) % PROJECTS.length].id);
$("wall").addEventListener("click", e => { const a = e.target.closest(".tile a");
  if (a && !e.metaKey && !e.ctrlKey && !e.shiftKey) { e.preventDefault(); go(a.id.slice(2)); } });
$("list").addEventListener("click", e => { const b = e.target.closest("button"); if (b) flip(b.id.slice(2)); });
$("tocontact").addEventListener("click", e => { e.preventDefault(); $("contact").scrollIntoView({ behavior: calm() ? "auto" : "smooth" }); $("contact").focus({ preventScroll: true }); });
$("back").addEventListener("click", close);
addEventListener("popstate", () => { closing = false; show(location.hash.slice(1)); });
addEventListener("keydown", e => { if (!current || e.metaKey || e.ctrlKey || e.altKey) return;
  const inList = $("side").contains(document.activeElement);   // up and down scroll the page unless you are in the list
  const d = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: inList && 1, ArrowUp: inList && -1 }[e.key];
  if (e.key === "Escape") close(); else if (d) { e.preventDefault(); step(d); } });
addEventListener("resize", () => current && mark(current, true));
if (location.hash.length > 1) show(location.hash.slice(1));
}
