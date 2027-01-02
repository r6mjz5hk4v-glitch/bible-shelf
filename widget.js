// Bible Shelf widget for Scriptable: last story finished, next story, and a ring cut into the books of the section.
const API = "https://api.github.com/repos/r6mjz5hk4v-glitch/bible-shelf-log/contents/progress.json";
const SECTIONS = [["Law", "#FF8A66", [50, 40, 27, 36, 34]], ["History", "#6CC1F5", [24, 21, 4, 31, 24, 22, 25, 29, 36, 10, 13, 10]], ["Wisdom", "#FFCB57", [42, 150, 31, 12, 8]], ["Major Prophets", "#BDA5FF", [66, 52, 5, 48, 12]], ["Minor Prophets", "#57D6BD", [14, 3, 9, 1, 4, 7, 3, 3, 3, 2, 14, 4]], ["Gospels", "#FF9AB8", [28, 16, 24, 21, 28]], ["Paul's Letters", "#9CDB74", [16, 16, 13, 6, 6, 4, 4, 5, 3, 6, 4, 3, 1]], ["Final Books", "#A3B6FF", [13, 5, 5, 3, 5, 1, 1, 1, 22]]];
const START = "2027-01-01", WEEKLY = 12;
const NIGHTS = 5, INK = new Color("#F6F2EA"), GRAY = new Color("#B9B4AA"), SUN = new Color("#F3C883"), PACE = new Color("#FFFFFF");
const GROUND = new Color("#0C0C0E");
const sum = a => a.reduce((x, y) => x + y, 0), sysFont = (s, w) => w === "bold" ? Font.boldSystemFont(s) : w === "semibold" ? Font.semiboldSystemFont(s) : Font.systemFont(s);
const iso = d => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);

// Widget sizes in points by screen height: small, medium width, large height.
const SIZES = { 956: [170, 364, 382], 932: [170, 364, 382], 926: [170, 364, 382], 896: [169, 360, 379], 874: [162, 342, 358], 852: [158, 338, 354], 844: [158, 338, 354], 812: [155, 329, 345], 736: [157, 348, 351], 667: [148, 321, 324], 568: [141, 292, 311] };
function sizes() {
  const s = Device.screenSize(), h = Math.round(Math.max(s.width, s.height)), w = Math.min(s.width, s.height);
  return SIZES[h] || (Device.isPad() ? [155, 329, 345] : [Math.round(w * 0.4), Math.round(w * 0.85), Math.round(w * 0.89)]);
}

function openLink(link) {
  const m = /join=([\w-]+)/.exec(link || "");
  if (!m) throw new Error("No family link in the script");
  const s = m[1].replace(/-/g, "+").replace(/_/g, "/");
  return JSON.parse(Data.fromBase64String(s + "=".repeat((4 - s.length % 4) % 4)).toRawString());
}
// The newest reading, or the last copy kept on the phone.
async function load(link) {
  const fm = FileManager.local(), file = fm.joinPath(fm.libraryDirectory(), "bible-shelf-reading.json");
  let kept = null, error = "";
  try { if (fm.fileExists(file)) kept = JSON.parse(fm.readString(file)); } catch (e) {}
  try {
    const r = new Request(API); r.timeoutInterval = 10;
    r.headers = { Authorization: "Bearer " + openLink(link).t, Accept: "application/vnd.github.raw+json", "Cache-Control": "no-cache" };
    const text = await r.loadString(), code = r.response.statusCode;
    if (code !== 200) throw new Error(code === 401 ? "New link needed" : "GitHub said " + code);
    const all = JSON.parse(text); kept = { at: Date.now(), summary: all.summary || {}, plan: all.plan || null };
    fm.writeString(file, JSON.stringify(kept));
  } catch (e) { error = String(e.message || e); }
  if (!kept) throw new Error(error || "No reading yet");
  return { ...kept, stale: Date.now() - kept.at > 6 * 3600000, error };
}
// Where the plan would be today, reading in Bible order: 12 chapters a week from the start, or the pace the family has set since.
function paceAt(now, plan) {
  const p = plan || {}, [y, m, d] = String(p.at || p.d || START).split("-").map(Number), days = Math.round((Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) - Date.UTC(y, m - 1, d)) / 86400000);
  let g = (+p.n || 0) + Math.max(0, days) * (+p.w || WEEKLY) / 7;
  for (let k = 0; k < SECTIONS.length; k++) for (let i = 0; i < SECTIONS[k][2].length; i++) { const n = SECTIONS[k][2][i]; if (g < n || (k === 7 && i === SECTIONS[k][2].length - 1)) return { k, i, p: Math.min(1, g / n) }; g -= n; }
}
function facts(o) {
  const d = o.summary || {}, now = new Date(), sunday = addDays(now, -now.getDay());
  const days = {}; for (const x of d.days || []) { const [k, n] = String(x).split(" "); days[k] = +n || 0; }
  let k = 0; const read = d.books || [], goal = paceAt(now, o.plan), all = read.length === 66 && read.every(x => x >= 100);
  return {
    done: d.done || "Nothing yet", next: d.next || "Creation", section: Math.min(7, d.section || 0), stale: o.stale, days, now,
    nights: Array.from({ length: 7 }, (_, i) => iso(addDays(sunday, i))).filter(x => days[x]).length,
    streak: (d.streakWeek || "") >= iso(addDays(sunday, -7)) ? d.streak || 0 : 0,
    sections: SECTIONS.map(([name, hex, books], n) => { const p = books.map(() => Math.min(100, read[k++] || 0) / 100); return { name, hex, books, p, pace: goal.k === n && !all ? goal : null, done: p.filter(x => x === 1).length }; }),
  };
}

function canvas(w, h) { const c = new DrawContext(); c.size = new Size(w, h); c.opaque = false; c.respectScreenScale = true; return c; }
function slice(c, mid, r0, r1, a, b, color) {
  const n = Math.max(2, Math.ceil((b - a) * 90)), pt = (r, t) => new Point(mid + r * Math.sin(t * 2 * Math.PI), mid - r * Math.cos(t * 2 * Math.PI)), p = new Path();
  p.move(pt(r1, a)); for (let i = 1; i <= n; i++) p.addLine(pt(r1, a + (b - a) * i / n));
  for (let i = n; i >= 0; i--) p.addLine(pt(r0, a + (b - a) * i / n)); p.closeSubpath();
  c.addPath(p); c.setFillColor(color); c.fillPath();
}
// One slice per book, pale until it is read, then filled by the share that is read.
function ring(s, size, w, lines) {
  const c = canvas(size, size), n = s.books.length, gap = Math.min(0.03, 0.3 / n), free = 1 - gap * n, all = sum(s.books);
  let at = gap / 2, line = null;
  s.books.forEach((k, i) => { const len = k / all * free; slice(c, size / 2, size / 2 - w - 2, size / 2 - 2, at, at + len, new Color(s.hex, 0.36)); if (s.p[i]) slice(c, size / 2, size / 2 - w - 2, size / 2 - 2, at, at + Math.max(0.006, len * s.p[i]), new Color(s.hex)); if (s.pace && s.pace.i === i) line = s.pace.p ? at + len * s.pace.p : at - gap / 2; at += len + gap; });
  if (line !== null) { const e = 0.8 / (2 * Math.PI * (size / 2 - w / 2)); slice(c, size / 2, size / 2 - w - 4, size / 2, line - e, line + e, PACE); }
  c.setTextAlignedCenter();
  const tall = sum(lines.map(l => l.size * 1.22)); let y = (size - tall) / 2;
  for (const l of lines) { c.setFont(sysFont(l.size, l.weight)); c.setTextColor(l.color); c.drawTextInRect(l.text, new Rect(w, y, size - 2 * w, l.size * 1.3)); y += l.size * 1.22; }
  return c.getImage();
}
function center(s, size) {
  const names = s.name.includes(" ") ? s.name.split(" ") : [s.name];
  return [...names.map(text => ({ text, size, weight: "semibold", color: INK })), { text: s.done + " of " + s.books.length, size, color: GRAY }];
}
// Blocks in a row, one per book: 1 section as a line, or all 8 as the strip of the whole Bible.
function blocks(parts, w, h, gap, wide) {
  const c = canvas(w, h), all = sum(parts.map(s => sum(s.books))), free = w - gap * sum(parts.map(s => s.books.length - 1)) - wide * (parts.length - 1);
  let x = 0;
  for (const s of parts) s.books.forEach((k, i) => {
    const a = k / all * free; c.setFillColor(new Color(s.hex, 0.36)); c.fillRect(new Rect(x, 0, a, h));
    if (s.p[i]) { c.setFillColor(new Color(s.hex)); c.fillRect(new Rect(x, 0, Math.max(1, a * s.p[i]), h)); }
    x += a + (i < s.books.length - 1 ? gap : wide);
  });
  return c.getImage();
}

const text = (at, s, size, weight, color, lines = 1) => { const t = at.addText(String(s)); t.font = sysFont(size, weight); t.textColor = color; t.lineLimit = lines; t.minimumScaleFactor = 0.8; return t; };
const image = (at, img, w, h) => { const i = at.addImage(img); i.imageSize = new Size(w, h); i.resizable = true; return i; };
function stories(at, v, big, w) {
  const col = at.addStack(); col.layoutVertically(); col.size = new Size(w, 0);
  text(col, v.stale ? "Not synced" : "Just finished", 13, v.stale ? "semibold" : "", v.stale ? SUN : GRAY);
  text(col, v.done, 15, "semibold", INK); col.addSpacer(5);
  text(col, "Up next", 13, "", GRAY); text(col, v.next, big, "bold", SUN, 2);
}
function head(at, v, size, big, w) {
  const row = at.addStack(); row.topAlignContent(); stories(row, v, big, w - size - 12); row.addSpacer(12);
  const s = v.sections[v.section]; image(row, ring(s, size, Math.round(size * 0.14), center(s, 13)), size, size);
}
function dots(at, v) {
  const row = at.addStack(); row.centerAlignContent();
  const c = canvas(75, 11); for (let i = 0; i < NIGHTS; i++) { c.setFillColor(i < v.nights ? SUN : new Color("#FFFFFF", 0.22)); c.fillEllipse(new Rect(i * 16, 0, 11, 11)); }
  image(row, c.getImage(), 75, 11); row.addSpacer(6); text(row, v.nights + (v.nights === 1 ? " night" : " nights") + " this week", 13, "", GRAY); row.addSpacer();
  if (v.streak) text(row, v.streak + "-week streak", 13, "", GRAY);
}
function sectionLines(at, v, w, space) {
  v.sections.forEach((s, i) => { const row = at.addStack(); row.centerAlignContent(); const n = row.addStack(); n.size = new Size(116, 18); n.centerAlignContent(); text(n, s.name, 15, "", INK); n.addSpacer(); row.addSpacer(8); image(row, blocks([s], w - 124, 10, 1.5, 0), w - 124, 10); if (i < 7) at.addSpacer(space); });
}

function build(v, family) {
  const w = new ListWidget(), [small, wide] = sizes(), s = v.sections[v.section];
  w.backgroundColor = GROUND; w.url = URLScheme.forRunningScript();
  const soon = new Date(Date.now() + 15 * 60000), midnight = addDays(v.now, 1); w.refreshAfterDate = soon < midnight ? soon : midnight;
  if (family === "accessoryInline") { text(w, v.next, 13, "", INK); return w; }
  if (family === "accessoryRectangular") { text(w, "Bible, up next", 13, "", INK); text(w, v.next, 16, "semibold", INK, 2); return w; }
  if (family === "accessoryCircular") {
    w.addAccessoryWidgetBackground = true; const c = canvas(58, 58);
    slice(c, 29, 23, 28, 0, 0.9999, new Color("#FFFFFF", 0.3)); if (v.nights) slice(c, 29, 23, 28, 0, Math.min(0.9999, v.nights / NIGHTS), INK);
    c.setTextAlignedCenter(); c.setFont(sysFont(22, "semibold")); c.setTextColor(INK); c.drawTextInRect(String(v.nights), new Rect(0, 15, 58, 28));
    const i = w.addImage(c.getImage()); i.centerAlignImage(); return w;
  }
  w.setPadding(18, 18, 18, 18);
  if (family === "small") {
    const W = small - 36, R = Math.min(66, W - 60), row = w.addStack(); row.centerAlignContent();
    image(row, ring(s, R, Math.round(R * 0.16), [{ text: s.done + "/" + s.books.length, size: R > 58 ? 15 : 13, weight: "semibold", color: INK }]), R, R); row.addSpacer(6);
    const col = row.addStack(); col.layoutVertically(); col.size = new Size(W - R - 6, 0); text(col, s.name, /Prophets/.test(s.name) ? 12 : 13, "semibold", INK, s.name.includes(" ") ? 2 : 1); text(col, "books", 13, "", GRAY);
    w.addSpacer(); text(w, v.stale ? "Not synced" : "Up next", 13, v.stale ? "semibold" : "", v.stale ? SUN : GRAY); text(w, v.next, 17, "bold", SUN, 2);
    return w;
  }
  const W = wide - 36;
  if (family === "large" || family === "extraLarge") { head(w, v, 104, 20, W); w.addSpacer(); sectionLines(w, v, W, 4); w.addSpacer(); dots(w, v); return w; }
  head(w, v, 98, 17, W); w.addSpacer(); image(w, blocks(v.sections, W, 9, 1, 3), W, 9);
  return w;
}
function trouble(message) {
  const w = new ListWidget(); w.backgroundColor = GROUND; w.url = URLScheme.forRunningScript(); w.refreshAfterDate = new Date(Date.now() + 15 * 60000);
  text(w, "Bible Shelf", 15, "semibold", INK); w.addSpacer(4); text(w, message, 13, "", SUN, 4); return w;
}

module.exports.run = async link => {
  if (config.runsInWidget || config.runsInAccessoryWidget) {
    let w; try { w = build(facts(await load(link)), config.widgetFamily || "medium"); } catch (e) { w = trouble(String(e.message || e)); }
    Script.setWidget(w); return;
  }
  await openApp(link);
};

// A tap on the widget opens the whole app here, already signed in. Something is on screen before anything is downloaded,
// and nothing keeps running while the app is open: the app knocks with a bibleshelf: address when it needs this script.
const wait = ms => new Promise(done => Timer.schedule(ms, false, done));
const within = (job, ms) => Promise.race([job.catch(() => null), wait(ms).then(() => null)]);
const page = inner => `<!DOCTYPE html><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><style>:root{color-scheme:dark}html,body{height:100%;margin:0;background:#0c0c0e;color:#f6f2ea;font:17px/1.45 -apple-system,sans-serif}body{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:20px;padding:0 32px;box-sizing:border-box;text-align:center}p{margin:0}a{background:#f3c883;color:#1c1407;font-weight:600;text-decoration:none;padding:14px 28px;border-radius:12px}</style>${inner}`;
const TRIES = [12000, 20000];
async function openApp(link) {
  const view = new WebView(), times = openings(), began = Date.now(), site = link.split("#")[0]; let open = true, busy = false;
  const at = step => times.add(step, Date.now() - began);
  const load = async () => {
    if (busy) return; busy = true;
    try {
      for (let n = 0; n < TRIES.length && open; n++) {
        const limit = Date.now() + TRIES[n]; let failed = false;
        // A retry gets an address of its own, or the phone would take it for the page it already has.
        view.loadURL((n ? link.replace("#", "?again=" + n + "#") : link) + "&w=1").catch(() => { failed = true; });
        while (open && !failed && Date.now() < limit) {
          await wait(250);
          if (await within(view.evaluateJavaScript("!!window.__t"), 2000) === true) return at("ready");
        }
        at(failed ? "failed" : "slow");
      }
      if (open) { await view.loadHTML(page("<p>Bible Shelf could not load. Check your connection.</p><a href=\"bibleshelf://again\">Try again</a>"), "about:blank"); at("gave up"); }
    } catch (e) { at("error"); } finally { busy = false; }
  };
  const answer = async what => {
    if (what === "again") { await view.loadHTML(page("<p>Opening Bible Shelf</p>"), "about:blank"); return load(); }
    // Only the app itself gets an answer.
    if (await view.evaluateJavaScript("location.origin+location.pathname") !== site) return;
    if (what === "topup") return void Safari.open("https://elevenlabs.io/app/subscription/api");
    if (what === "key" && openLink(link).k) {
      const key = Keychain.contains("elevenlabs_api_key") ? Keychain.get("elevenlabs_api_key") : "";
      await view.evaluateJavaScript("window.shelfWants='';window.shelfKey&&window.shelfKey(" + JSON.stringify(key) + ");0");
    }
    if (what === "times") await view.evaluateJavaScript("window.shelfTimes&&window.shelfTimes(" + JSON.stringify(times.list) + ");0");
  };
  view.shouldAllowRequest = r => {
    const m = /^bibleshelf:\/\/(\w+)/i.exec(r.url || ""); if (!m) return true;
    wait(10).then(() => answer(m[1].toLowerCase())).catch(() => {}); return false;
  };
  at("tapped");
  await within(view.loadHTML(page("<p>Opening Bible Shelf</p>"), "about:blank"), 1500);
  const closed = view.present(true); at("shown");
  load(); await closed; open = false; at("closed");
}
// When each step of the last 15 openings happened, kept on this phone only.
function openings() {
  const fm = FileManager.local(), file = fm.joinPath(fm.libraryDirectory(), "bible-shelf-openings.json"); let list = [];
  try { if (fm.fileExists(file)) list = JSON.parse(fm.readString(file)); } catch (e) {}
  const now = { at: Date.now(), steps: [] }; list = [...(Array.isArray(list) ? list : []), now].slice(-15);
  return { list, add(step, ms) { now.steps.push([step, ms]); try { fm.writeString(file, JSON.stringify(list)); } catch (e) {} } };
}
module.exports.test = { build, facts, openLink, load };
