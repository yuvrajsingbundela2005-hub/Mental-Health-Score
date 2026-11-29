/* Mind Signal – frontend for POST http://127.0.0.1:8000/predict */
const API_URL = "const API_URL =  "https://mental-health-score-1-mooz.onrender.com/predict";
const TIMEOUT_MS = 20000;
const SCORE_MAX = 10; // display scale only (0–10, higher = better). Change if your target differs.
const BANDS = [
  { min: 7,  label: "Signal: strong",   note: "Your habits point to a well-supported, resilient baseline. Keep it up." },
  { min: 5,  label: "Signal: steady",   note: "A balanced picture with room to grow. Sleep and activity are great levers." },
  { min: -1, label: "Signal: strained", note: "Your habits suggest some strain. Small changes help, and talking to someone you trust matters." },
];
const NUMS = { // names + types mirror the studentData model
  age: { label: "Age", int: true, min: 10, max: 100 },
  avg_daily_usage_hours: { label: "Screen time", int: false, min: 0, max: 24 },
  daily_unlocks: { label: "Phone unlocks", int: true, min: 0 },
  study_hours: { label: "Study hours", int: false, min: 0, max: 24 },
  physical_actrivity_hours: { label: "Physical activity", int: false, min: 0, max: 24 },
  sleep_hours_per_night: { label: "Sleep", int: false, min: 0, max: 24 },
};
const SELECTS = ["gender", "academic_level", "most_used_plateform", "purpose_of_use", "stress_level"];
const COUNTRIES = ["India","USA","UK","Canada","Australia","Germany","Mexico","Turkey","France","Brazil","China","Japan","South Korea","Italy","Spain","Russia","Pakistan","Bangladesh","Nepal","Sri Lanka","UAE","Saudi Arabia","Egypt","Nigeria","South Africa","Indonesia","Malaysia","Singapore","Philippines","Vietnam","Thailand","Netherlands","Sweden","Norway","Denmark","Ireland","Switzerland","Argentina","Chile","Colombia","Other"];

const $ = (id) => document.getElementById(id);
const form = $("form"), panel = $("panel"), btn = $("submit");
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
$("countries").innerHTML = COUNTRIES.map((c) => `<option value="${c}">`).join("");

/* ---------- gauge geometry: 240° arc, gap at the bottom ---------- */
const CX = 100, CY = 100, R = 80, A0 = 150, SWEEP = 240;
const pt = (deg, r = R) => [CX + r * Math.cos((deg * Math.PI) / 180), CY + r * Math.sin((deg * Math.PI) / 180)];
const [sx, sy] = pt(A0), [ex, ey] = pt(A0 + SWEEP);
const d = `M ${sx.toFixed(2)} ${sy.toFixed(2)} A ${R} ${R} 0 1 1 ${ex.toFixed(2)} ${ey.toFixed(2)}`;
$("track").setAttribute("d", d); $("fill").setAttribute("d", d);
$("ticks").innerHTML = Array.from({ length: 25 }, (_, i) => {
  const a = A0 + (SWEEP * i) / 24, long = i % 4 === 0;
  const [x1, y1] = pt(a, 93), [x2, y2] = pt(a, long ? 102 : 98);
  return `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" style="--d:${(i * 0.09).toFixed(2)}s"/>`;
}).join("");

function setGauge(frac) {
  $("fill").style.strokeDashoffset = 100 * (1 - frac);
  const [x, y] = pt(A0 + SWEEP * frac);
  $("dot").setAttribute("cx", x); $("dot").setAttribute("cy", y);
}
const setState = (s) => { panel.dataset.state = s; };

/* ---------- validation ---------- */
function collect() {
  const data = new FormData(form), payload = {}, errors = {};
  for (const [n, r] of Object.entries(NUMS)) {
    const raw = (data.get(n) ?? "").toString().trim();
    if (!raw) { errors[n] = `${r.label} is required.`; continue; }
    const v = Number(raw);
    if (!Number.isFinite(v)) errors[n] = "Enter a valid number.";
    else if (r.int && !Number.isInteger(v)) errors[n] = "Enter a whole number.";
    else if (v < r.min) errors[n] = `Must be at least ${r.min}.`;
    else if (r.max !== undefined && v > r.max) errors[n] = `Must be at most ${r.max}.`;
    else payload[n] = v;
  }
  const country = (data.get("country") || "").trim();
  if (!country) errors.country = "Country is required."; else payload.country = country;
  for (const n of SELECTS) { // never trim: " Instagram" has a leading space
    const v = data.get(n);
    if (!v) errors[n] = "Please choose an option."; else payload[n] = v;
  }
  return { payload, errors };
}
const wrap = (n) => form.querySelector(`.err[data-for="${n}"]`)?.closest(".field");
function setErr(n, msg) {
  const w = wrap(n); if (!w) return false;
  w.querySelector(".err").textContent = msg;
  w.classList.remove("bad"); void w.offsetWidth; w.classList.add("bad");
  return true;
}
function clearErrs() {
  form.querySelectorAll(".err").forEach((e) => (e.textContent = ""));
  form.querySelectorAll(".bad").forEach((f) => f.classList.remove("bad"));
  $("alert").hidden = true;
}
function focusFirstBad() {
  const f = form.querySelector(".field.bad"); if (!f) return;
  f.scrollIntoView({ behavior: "smooth", block: "center" });
  f.querySelector("input,select")?.focus({ preventScroll: true });
}
form.addEventListener("input", (e) => {
  const w = e.target.name && wrap(e.target.name);
  if (w?.classList.contains("bad")) { w.classList.remove("bad"); w.querySelector(".err").textContent = ""; }
});

/* ---------- result animation ---------- */
function showResult(score) {
  const frac = Math.max(0, Math.min(score / SCORE_MAX, 1));
  const band = BANDS.find((b) => score >= b.min);
  $("verdict").textContent = band.label; $("vnote").textContent = band.note;
  setGauge(0); $("num").textContent = "0.00";
  $("dot").style.opacity = 1;
  setState("result");
  if (reduce) { setGauge(frac); $("num").textContent = score.toFixed(2); return; }
  const t0 = performance.now(), DUR = 1700;
  (function tick(now) {
    const t = Math.min((now - t0) / DUR, 1), e = 1 - Math.pow(1 - t, 3);
    setGauge(frac * e); $("num").textContent = (score * e).toFixed(2);
    if (t < 1) requestAnimationFrame(tick);
  })(t0);
}
function showError(title, text) { $("etitle").textContent = title; $("etext").textContent = text; setState("error"); }
function resetPanel() { $("fill").style.strokeDashoffset = 100; $("dot").style.opacity = 0; setState("idle"); }
function setLoading(on) { btn.disabled = on; btn.classList.toggle("loading", on); $("btntxt").textContent = on ? "Reading…" : "Read my signal"; }
const toPanel = () => { if (matchMedia("(max-width:900px)").matches) panel.scrollIntoView({ behavior: "smooth", block: "start" }); };

/* ---------- submit ---------- */
form.addEventListener("submit", async (e) => {
  e.preventDefault(); clearErrs();
  const { payload, errors } = collect();
  const keys = Object.keys(errors);
  if (keys.length) {
    keys.forEach((n) => setErr(n, errors[n]));
    $("alert").textContent = "Please complete the highlighted fields."; $("alert").hidden = false;
    focusFirstBad(); return;
  }
  setLoading(true); $("dot").style.opacity = 0; setState("loading"); toPanel();
  const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(API_URL, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload), signal: ctl.signal });
    if (res.status === 422) {
      const body = await res.json().catch(() => null);
      resetPanel();
      const items = Array.isArray(body?.detail) ? body.detail : [], miss = [];
      items.forEach((it) => { const n = it.loc?.[it.loc.length - 1]; if (!setErr(n, it.msg || "Invalid value")) miss.push(`${n}: ${it.msg}`); });
      $("alert").textContent = "The server rejected some values. Please fix the highlighted fields." + (miss.length ? "\n" + miss.join("\n") : "");
      $("alert").hidden = false; focusFirstBad(); return;
    }
    if (!res.ok) {
      const body = await res.json().catch(() => null);
      const det = typeof body?.detail === "string" ? body.detail : "";
      showError(res.status >= 500 ? "Server error" : "Request failed", `HTTP ${res.status}${det ? "\n" + det : ""}\nCheck the uvicorn terminal for details.`); return;
    }
    const data = await res.json();
    const score = Number(data.prediction_mental_health_score);
    if (!Number.isFinite(score)) return showError("Unexpected response", "The reply had no numeric prediction_mental_health_score.");
    showResult(score);
  } catch (err) {
    err.name === "AbortError"
      ? showError("Request timed out", "The API took too long to reply. Is the server running?")
      : showError("Can't reach the API", `No reply from ${API_URL}.\nMake sure uvicorn is running:\nuvicorn main:app --port 8000 --reload`);
  } finally { clearTimeout(timer); setLoading(false); }
});

$("retry").onclick = () => form.requestSubmit();
$("again").onclick = () => { form.reset(); clearErrs(); resetPanel(); scrollTo({ top: 0, behavior: "smooth" }); };
