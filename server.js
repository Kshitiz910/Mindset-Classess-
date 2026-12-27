const express = require("express");
const fs = require("fs");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 10000;
const TEACHER_PASS = "MINDSET CLASSES";
const CLASSES = ["Class 1","Class 2","Class 3","Class 4","Class 5","Class 6","Class 7","Class 8","Class 9","Class 10"];

app.use(express.json({ limit: "6mb" }));

const DEFAULT_QS = [
  { q: "Water boils at which temperature (at sea level)?", options: ["50°C","100°C","150°C","200°C"], ans: 1 },
  { q: "12 × 8 = ?", options: ["84","92","96","108"], ans: 2 },
  { q: "Which planet is known as the Red Planet?", options: ["Venus","Mars","Jupiter","Saturn"], ans: 1 },
  { q: "Capital city of Bihar is?", options: ["Gaya","Patna","Muzaffarpur","Bhagalpur"], ans: 1 },
  { q: "Plants release which gas during photosynthesis?", options: ["Carbon Dioxide","Nitrogen","Oxygen","Hydrogen"], ans: 2 }
];

const configs = {};
for (const cls of CLASSES) {
  configs[cls] = { title: "Sunday Assessment (" + cls + ")", chapters: "Chapter 1", minutes: 5, target_count: 5, questions: DEFAULT_QS };
}
const results = [];
const attemptKeys = new Set();

function parsePlainTextMcqs(raw) {
  const out = [];
  for (const b of String(raw || "").split(/\n\s*\n/)) {
    const lines = b.split(/\r?\n/).map(s => s.trim()).filter(Boolean);
    let q = "", ans = 0;
    const options = [];
    for (const l of lines) {
      if (/^q\s*[:.)-]/i.test(l)) q = l.replace(/^q\s*[:.)-]\s*/i, "");
      else if (/^[a-d]\s*[).:-]/i.test(l)) options.push(l.replace(/^[a-d]\s*[).:-]\s*/i, ""));
      else if (/^ans\s*[:=-]/i.test(l)) {
        const v = l.replace(/^ans\s*[:=-]\s*/i, "").toUpperCase();
        const m = { A:0, B:1, C:2, D:3, "0":0, "1":1, "2":2, "3":3 };
        if (v in m) ans = m[v];
      }
    }
    if (q && options.length >= 2) out.push({ q, options: options.slice(0, 4), ans });
  }
  return out;
}

app.get("/", (_req, res) => res.sendFile(path.join(__dirname, "public", "index.html")));
app.get("/galaxy.jpg", (_req, res) => { const p = path.join(__dirname, "galaxy.jpg"); return fs.existsSync(p) ? res.sendFile(p) : res.status(404).end(); });
app.get("/logo.png", (_req, res) => { const p = path.join(__dirname, "logo.png"); return fs.existsSync(p) ? res.sendFile(p) : res.status(404).end(); });
app.post("/api/auth", (req, res) => res.json({ ok: String((req.body && req.body.password) || "").trim() === TEACHER_PASS }));
app.get("/api/configs", (_req, res) => res.json(configs));
app.post("/api/configs", (req, res) => {
  const d = req.body || {};
  if (CLASSES.includes(d.cls)) {
    const qs = Array.isArray(d.questions) && d.questions.length ? d.questions : parsePlainTextMcqs(d.plainText);
    if (qs.length) configs[d.cls] = { title: String(d.title || "Sunday Assessment (" + d.cls + ")"), chapters: "Chapter 1", minutes: Number(d.minutes || 5), target_count: Number(d.target_count || qs.length), questions: qs };
  }
  res.json({ ok: true });
});
app.get("/api/results", (_req, res) => res.json(results));
app.post("/api/results", (req, res) => {
  const row = req.body || {};
  const nKey = String(row.name || "").trim().toLowerCase() + "|" + String(row.cls || "").trim();
  const dKey = String(row.deviceId || "").trim() + "|" + String(row.cls || "").trim();
  if ((nKey !== "|" && attemptKeys.has(nKey)) || (dKey !== "|" && attemptKeys.has(dKey))) return res.status(409).json({ ok: false, duplicate: true });
  if (nKey !== "|") attemptKeys.add(nKey);
  if (dKey !== "|") attemptKeys.add(dKey);
  results.unshift(row);
  res.json({ ok: true });
});
app.delete("/api/results", (_req, res) => { results.length = 0; attemptKeys.clear(); res.json({ ok: true }); });
app.get("/export.csv", (_req, res) => {
  const lines = ["name,cls,score,pct,faceAlerts,checksDone,status"].concat(
    results.map(r => [r.name,r.cls,r.score,r.pct,r.faceAlerts ?? 0,r.checksDone ?? 0,r.status].map(v => '"' + String(v ?? "").replace(/"/g,'""') + '"').join(","))
  );
  res.type("text/csv").setHeader("Content-Disposition","attachment; filename=results.csv").send(lines.join("\n"));
});
app.listen(PORT, "0.0.0.0", () => console.log("Running on " + PORT));
