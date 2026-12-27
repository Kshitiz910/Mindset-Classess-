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

const DATA_DIR = path.join(__dirname, "data");
const STATE_FILE = path.join(DATA_DIR, "state.json");

app.use(express.json({ limit: "8mb" }));

const DEFAULT_QS = [
  { q: "Water boils at which temperature (at sea level)?", options: ["50°C", "100°C", "150°C", "200°C"], ans: 1, exp: "At sea level, pure water boils at 100°C." },
  { q: "12 × 8 = ?", options: ["84", "92", "96", "108"], ans: 2, exp: "12 multiplied by 8 equals 96." },
  { q: "Which planet is known as the Red Planet?", options: ["Venus", "Mars", "Jupiter", "Saturn"], ans: 1, exp: "Iron oxide gives Mars its reddish appearance." },
  { q: "Capital city of Bihar is?", options: ["Gaya", "Patna", "Muzaffarpur", "Bhagalpur"], ans: 1, exp: "Patna is the capital of Bihar." },
  { q: "Plants release which gas during photosynthesis?", options: ["Carbon Dioxide", "Nitrogen", "Oxygen", "Hydrogen"], ans: 2, exp: "Photosynthesis releases oxygen." }
];

function hashQuestions(qs) {
  return crypto.createHash("sha1").update(JSON.stringify(qs || [])).digest("hex").slice(0, 10);
}

const configs = {};
for (const cls of CLASSES) {
  configs[cls] = {
    setId: hashQuestions(DEFAULT_QS),
    title: "Sunday Assessment (" + cls + ")",
    subject: "General",
    chapters: "Chapter 1",
    minutes: 5,
    negativeMark: 0,
    shuffle: true,
    showReview: true,
    target_count: 5,
    questions: DEFAULT_QS
  };
}

let notice = "Welcome to Mindset Classes! Next Sunday Test syllabus will be shared in class.";
const results = [];
const enquiries = [];
const progressMap = new Map();

function saveState() {
  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
    const payload = {
      notice,
      configs,
      results,
      enquiries,
      progress: Array.from(progressMap.entries())
    };
    fs.writeFileSync(STATE_FILE, JSON.stringify(payload));
  } catch (e) {
    console.warn("saveState error:", e.message);
  }
}

function loadState() {
  try {
    if (!fs.existsSync(STATE_FILE)) return;
    const raw = JSON.parse(fs.readFileSync(STATE_FILE, "utf8"));
    if (raw.notice) notice = String(raw.notice);
    if (raw.configs) {
      for (const cls of CLASSES) {
        if (raw.configs[cls]) configs[cls] = { ...configs[cls], ...raw.configs[cls] };
      }
    }
    if (Array.isArray(raw.results)) results.push(...raw.results);
    if (Array.isArray(raw.enquiries)) enquiries.push(...raw.enquiries);
    if (Array.isArray(raw.progress)) {
      for (const [k, v] of raw.progress) progressMap.set(k, v);
    }
  } catch (e) {
    console.warn("loadState error:", e.message);
  }
}
loadState();

function parsePlainTextMcqs(raw) {
  const out = [];
  for (const b of String(raw || "").split(/\n\s*\n/)) {
    const lines = b.split(/\r?\n/).map(s => s.trim()).filter(Boolean);
    let q = "", ans = 0, exp = "";
    const options = [];
    for (const l of lines) {
      if (/^q\s*[:.)-]/i.test(l)) q = l.replace(/^q\s*[:.)-]\s*/i, "");
      else if (/^[a-d]\s*[).:-]/i.test(l)) options.push(l.replace(/^[a-d]\s*[).:-]\s*/i, ""));
      else if (/^ans\s*[:=-]/i.test(l)) {
        const v = l.replace(/^ans\s*[:=-]\s*/i, "").toUpperCase();
        const m = { A: 0, B: 1, C: 2, D: 3, "0": 0, "1": 1, "2": 2, "3": 3 };
        if (v in m) ans = m[v];
      } else if (/^exp\s*[:=-]/i.test(l)) {
        exp = l.replace(/^exp\s*[:=-]\s*/i, "");
      }
    }
    if (q && options.length >= 2) out.push({ q, options: options.slice(0, 4), ans, exp });
  }
  return out;
}

function progressKeys(setId, cls, name, deviceId) {
  const n = String(name || "").trim().toLowerCase();
  const d = String(deviceId || "").trim();
  const keys = [];
  if (n) keys.push(`${setId}|${cls}|name:${n}`);
  if (d) keys.push(`${setId}|${cls}|dev:${d}`);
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
  const safeConfigs = {};
  for (const cls of CLASSES) {
    const c = configs[cls];
    safeConfigs[cls] = {
      setId: c.setId,
      title: c.title,
      subject: c.subject || "General",
      chapters: c.chapters || "Chapter 1",
      minutes: c.minutes || 5,
      negativeMark: Number(c.negativeMark || 0),
      shuffle: Boolean(c.shuffle),
      showReview: c.showReview !== false,
      target_count: c.target_count || c.questions.length,
      questions: c.questions
    };
  }
  const leaderboard = results
    .slice()
    .sort((a, b) => (b.pctNum || 0) - (a.pctNum || 0))
    .slice(0, 15)
    .map(r => ({
      name: r.name,
      cls: r.cls,
      subject: r.subject || "General",
      score: r.score,
      pct: r.pct
    }));
  res.json({ notice, configs: safeConfigs, leaderboard });
});

app.post("/api/notice", (req, res) => {
  notice = String((req.body && req.body.notice) || "").trim() || notice;
  saveState();
  res.json({ ok: true, notice });
});

app.post("/api/configs", (req, res) => {
  const d = req.body || {};
  if (CLASSES.includes(d.cls)) {
    const qs = Array.isArray(d.questions) && d.questions.length
      ? d.questions
      : parsePlainTextMcqs(d.plainText);
    if (qs.length) {
      const prev = configs[d.cls];
      const nextHash = hashQuestions(qs);
      const changed = !prev || prev.setId !== nextHash;
      const setId = changed ? `${nextHash}_${Date.now().toString(36)}` : prev.setId;
      configs[d.cls] = {
        setId,
        title: String(d.title || "Sunday Assessment (" + d.cls + ")"),
        subject: String(d.subject || "General"),
        chapters: String(d.chapters || "Chapter 1"),
        minutes: Number(d.minutes || 5),
        negativeMark: Number(d.negativeMark || 0),
        shuffle: d.shuffle !== false,
        showReview: d.showReview !== false,
        target_count: Number(d.target_count || qs.length),
        questions: qs
      };
      saveState();
    }
  }
  res.json({ ok: true, setId: configs[d.cls] && configs[d.cls].setId });
});

app.post("/api/enquiry", (req, res) => {
  const d = req.body || {};
  if (!d.studentName || !d.phone) {
    return res.status(400).json({ ok: false, error: "Name and phone required" });
  }
  enquiries.unshift({
    studentName: String(d.studentName).trim(),
    cls: String(d.cls || "Class 1").trim(),
    phone: String(d.phone).trim(),
    timing: String(d.timing || "Morning").trim(),
    createdAt: new Date().toISOString()
  });
  saveState();
  res.json({ ok: true });
});

app.get("/api/enquiries", (_req, res) => res.json(enquiries));

app.post("/api/progress/get", (req, res) => {
  const d = req.body || {};
  const cls = String(d.cls || "").trim();
  const cfg = configs[cls];
  const setId = String(d.setId || (cfg && cfg.setId) || "").trim();
  const keys = progressKeys(setId, cls, d.name, d.deviceId);
  let best = null;
  for (const k of keys) {
    const p = progressMap.get(k);
    if (!p) continue;
    if (p.completed) {
      return res.json({
        completed: true,
        nextIdx: p.nextIdx || 0,
        lockedAnswers: p.lockedAnswers || [],
        deadline: p.deadline || 0
      });
    }
    if (!best || (p.nextIdx || 0) > (best.nextIdx || 0)) best = p;
  }
  res.json(best || { completed: false, nextIdx: 0, lockedAnswers: [], deadline: 0 });
});

app.post("/api/progress/save", (req, res) => {
  const d = req.body || {};
  const cls = String(d.cls || "").trim();
  const cfg = configs[cls];
  const setId = String(d.setId || (cfg && cfg.setId) || "").trim();
  const keys = progressKeys(setId, cls, d.name, d.deviceId);
  if (!keys.length) return res.json({ ok: false });
  const entry = {
    completed: Boolean(d.completed),
    nextIdx: Number(d.nextIdx || 0),
    lockedAnswers: Array.isArray(d.lockedAnswers) ? d.lockedAnswers : [],
    deadline: Number(d.deadline || 0)
  };
  for (const k of keys) progressMap.set(k, entry);
  saveState();
  res.json({ ok: true });
});

app.get("/api/results", (_req, res) => res.json(results));

app.post("/api/results", (req, res) => {
  const row = req.body || {};
  const cfg = configs[row.cls];
  const setId = String(row.setId || (cfg && cfg.setId) || "").trim();
  const keys = progressKeys(setId, row.cls, row.name, row.deviceId);

  for (const k of keys) {
    const p = progressMap.get(k);
    if (p && p.completed) return res.status(409).json({ ok: false, duplicate: true });
  }

  const entry = {
    completed: true,
    nextIdx: Number(row.lockedCount || 0),
    lockedAnswers: Array.isArray(row.lockedAnswers) ? row.lockedAnswers : [],
    deadline: Date.now()
  };
  for (const k of keys) progressMap.set(k, entry);

  const savedRow = { ...row, setId, submittedAt: new Date().toISOString() };
  results.unshift(savedRow);
  saveState();
  res.json({
    ok: true,
    showReview: cfg ? cfg.showReview !== false : true,
    questions: cfg ? cfg.questions : []
  });
});

app.delete("/api/results", (_req, res) => {
  results.length = 0;
  progressMap.clear();
  saveState();
  res.json({ ok: true });
});

app.get("/api/backup.json", (_req, res) => {
  res.setHeader("Content-Disposition", "attachment; filename=mindset-backup.json");
  res.json({ notice, configs, results, enquiries });
});

app.get("/export.csv", (_req, res) => {
  const lines = ["name,cls,subject,setId,score,pct,tabSwitches,checksDone,status"].concat(
    results.map(r =>
      [r.name, r.cls, r.subject || "", r.setId, r.score, r.pct, r.tabSwitches || 0, r.checksDone || 0, r.status]
        .map(v => '"' + String(v ?? "").replace(/"/g, '""') + '"')
        .join(",")
    )
  );
  res.type("text/csv")
    .setHeader("Content-Disposition", "attachment; filename=results.csv")
    .send(lines.join("\n"));
});

app.listen(PORT, "0.0.0.0", () => console.log("Running on " + PORT));
