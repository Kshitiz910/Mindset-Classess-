const express = require("express");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const app = express();
const PORT = process.env.PORT || 10000;
const TEACHER_PASS = process.env.TEACHER_PASS || "67126712";
const CLASSES = [
  "Class 1", "Class 2", "Class 3", "Class 4", "Class 5",
  "Class 6", "Class 7", "Class 8", "Class 9", "Class 10"
];

app.use(express.json({ limit: "6mb" }));

const DEFAULT_QS = [
  { q: "Water boils at which temperature (at sea level)?", options: ["50°C", "100°C", "150°C", "200°C"], ans: 1 },
  { q: "12 × 8 = ?", options: ["84", "92", "96", "108"], ans: 2 },
  { q: "Which planet is known as the Red Planet?", options: ["Venus", "Mars", "Jupiter", "Saturn"], ans: 1 },
  { q: "Capital city of Bihar is?", options: ["Gaya", "Patna", "Muzaffarpur", "Bhagalpur"], ans: 1 },
  { q: "Plants release which gas during photosynthesis?", options: ["Carbon Dioxide", "Nitrogen", "Oxygen", "Hydrogen"], ans: 2 }
];

function makeSetId(qs) {
  const h = crypto.createHash("sha1").update(JSON.stringify(qs || [])).digest("hex").slice(0, 8);
  return h + "_" + Date.now().toString(36);
}

const configs = {};
for (const cls of CLASSES) {
  configs[cls] = {
    setId: "init_" + cls.replace(/\s+/g, ""),
    title: "Sunday Assessment (" + cls + ")",
    minutes: 5,
    questions: DEFAULT_QS
  };
}

let notice = "Welcome to Mindset Classes!";
const results = [];
const enquiries = [];
const progressMap = new Map();

function pKey(setId, cls, name, devId) {
  const keys = [];
  const n = String(name || "").trim().toLowerCase();
  const d = String(devId || "").trim();
  if (n) keys.push(setId + "|" + cls + "|n:" + n);
  if (d) keys.push(setId + "|" + cls + "|d:" + d);
  return keys;
}

app.get("/", (_req, res) => res.sendFile(path.join(__dirname, "public", "index.html")));

app.get("/galaxy.jpg", (_req, res) => {
  const p = path.join(__dirname, "galaxy.jpg");
  return fs.existsSync(p) ? res.sendFile(p) : res.status(404).end();
});

app.get("/logo.png", (_req, res) => {
  const p = path.join(__dirname, "logo.png");
  return fs.existsSync(p) ? res.sendFile(p) : res.status(404).end();
});

app.post("/api/auth", (req, res) => {
  const ok = String((req.body && req.body.password) || "").trim() === TEACHER_PASS;
  res.json({ ok });
});

app.get("/api/portal", (_req, res) => {
  const leaderboard = results
    .slice()
    .sort((a, b) => (b.pctNum || 0) - (a.pctNum || 0))
    .slice(0, 15)
    .map(r => ({ name: r.name, cls: r.cls, score: r.score, pct: r.pct }));
  res.json({ notice, configs, leaderboard });
});

app.post("/api/notice", (req, res) => {
  const txt = String((req.body && req.body.notice) || "").trim();
  if (txt) notice = txt;
  res.json({ ok: true, notice });
});

app.post("/api/configs", (req, res) => {
  const d = req.body || {};
  if (!CLASSES.includes(d.cls)) return res.status(400).json({ ok: false });
  const qs = Array.isArray(d.questions) ? d.questions.filter(x => x && x.q && Array.isArray(x.options) && x.options.length >= 2) : [];
  if (!qs.length) return res.status(400).json({ ok: false, error: "Invalid questions" });
  configs[d.cls] = {
    setId: makeSetId(qs),
    title: String(d.title || "Sunday Assessment (" + d.cls + ")"),
    minutes: Math.max(1, Number(d.minutes || 5)),
    questions: qs
  };
  res.json({ ok: true, setId: configs[d.cls].setId });
});

app.post("/api/enquiry", (req, res) => {
  const d = req.body || {};
  if (!d.studentName || !d.phone) return res.status(400).json({ ok: false });
  enquiries.unshift({
    studentName: String(d.studentName).trim(),
    cls: String(d.cls || "Class 1").trim(),
    phone: String(d.phone).trim(),
    timing: String(d.timing || "Morning").trim()
  });
  res.json({ ok: true });
});

app.get("/api/enquiries", (_req, res) => res.json(enquiries));

app.post("/api/progress/get", (req, res) => {
  const d = req.body || {};
  const cls = String(d.cls || "");
  const setId = String(d.setId || (configs[cls] && configs[cls].setId) || "");
  const keys = pKey(setId, cls, d.name, d.deviceId);
  let best = null;
  for (const k of keys) {
    const p = progressMap.get(k);
    if (!p) continue;
    if (p.completed) {
      return res.json({
        completed: true,
        lockedSet: true,
        nextIdx: p.nextIdx || 0,
        lockedAnswers: p.lockedAnswers || [],
        deadline: p.deadline || 0,
        score: p.score || "",
        pct: p.pct || ""
      });
    }
    if (!best || (p.nextIdx || 0) > (best.nextIdx || 0)) best = p;
  }
  res.json(best || { completed: false, lockedSet: false, nextIdx: 0, lockedAnswers: [], deadline: 0 });
});

app.post("/api/progress/save", (req, res) => {
  const d = req.body || {};
  const cls = String(d.cls || "");
  const setId = String(d.setId || (configs[cls] && configs[cls].setId) || "");
  const keys = pKey(setId, cls, d.name, d.deviceId);
  if (!keys.length) return res.json({ ok: false });
  for (const k of keys) {
    const existing = progressMap.get(k);
    if (existing && existing.completed) return res.json({ ok: true, lockedSet: true });
  }
  const entry = {
    completed: Boolean(d.completed),
    nextIdx: Number(d.nextIdx || 0),
    lockedAnswers: Array.isArray(d.lockedAnswers) ? d.lockedAnswers : [],
    deadline: Number(d.deadline || 0)
  };
  for (const k of keys) progressMap.set(k, entry);
  res.json({ ok: true });
});

app.get("/api/results", (_req, res) => res.json(results));

app.post("/api/results", (req, res) => {
  const row = req.body || {};
  const cls = String(row.cls || "");
  const setId = String(row.setId || (configs[cls] && configs[cls].setId) || "");
  const keys = pKey(setId, cls, row.name, row.deviceId);
  for (const k of keys) {
    const p = progressMap.get(k);
    if (p && p.completed) return res.status(409).json({ ok: false, duplicate: true, lockedSet: true });
  }
  const entry = {
    completed: true,
    nextIdx: Number(row.lockedCount || 0),
    lockedAnswers: Array.isArray(row.lockedAnswers) ? row.lockedAnswers : [],
    deadline: Date.now(),
    score: String(row.score || "0/0"),
    pct: String(row.pct || "0%")
  };
  for (const k of keys) progressMap.set(k, entry);
  results.unshift({
    name: String(row.name || "Student"),
    cls,
    setId,
    photo: row.photo || "",
    lastCheckPhoto: row.lastCheckPhoto || row.photo || "",
    checksDone: Number(row.checksDone || 0),
    tabSwitches: Number(row.tabSwitches || 0),
    score: String(row.score || "0/0"),
    pct: String(row.pct || "0%"),
    pctNum: Number(row.pctNum || 0),
    status: String(row.status || "Submitted")
  });
  res.json({ ok: true });
});

app.delete("/api/results", (_req, res) => {
  results.length = 0;
  progressMap.clear();
  res.json({ ok: true });
});

app.get("/export.csv", (_req, res) => {
  const lines = ["name,cls,setId,score,pct,checksDone,tabSwitches,status"].concat(
    results.map(r => [r.name, r.cls, r.setId, r.score, r.pct, r.checksDone || 0, r.tabSwitches || 0, r.status].map(v => '"' + String(v ?? "").replace(/"/g, '""') + '"').join(","))
  );
  res.type("text/csv").setHeader("Content-Disposition", "attachment; filename=results.csv").send(lines.join("\n"));
});

app.listen(PORT, "0.0.0.0", () => console.log("Running on " + PORT));
