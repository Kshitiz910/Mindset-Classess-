const express = require("express");
const fs = require("fs");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 10000;
const TEACHER_PASS = "67126712";

app.use(express.json({ limit: "2mb" }));

const state = {
  cfg: {
    title: "Sunday Assessment (Class 1 to 10)",
    chapters: "Chapter 1",
    minutes: 5,
    target_count: 5,
    questions: [
      {
        q: "Water boils at which temperature (at sea level)?",
        options: ["50°C", "100°C", "150°C", "200°C"],
        ans: 1,
      },
      {
        q: "12 × 8 = ?",
        options: ["84", "92", "96", "108"],
        ans: 2,
      },
      {
        q: "Which planet is known as the Red Planet?",
        options: ["Venus", "Mars", "Jupiter", "Saturn"],
        ans: 1,
      },
      {
        q: "Capital city of Bihar is?",
        options: ["Gaya", "Patna", "Muzaffarpur", "Bhagalpur"],
        ans: 1,
      },
      {
        q: "Plants release which gas during photosynthesis?",
        options: ["Carbon Dioxide", "Nitrogen", "Oxygen", "Hydrogen"],
        ans: 2,
      },
    ],
  },
  results: [],
};

const HTML_PAGE = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Mindset Classes</title>
  <style>
    * { box-sizing: border-box; }
    html, body {
      margin: 0; padding: 0; min-height: 100%; color: #fff;
      font-family: system-ui, -apple-system, sans-serif; background: #050716;
    }
    body {
      background:
        linear-gradient(180deg, rgba(5,8,24,0.48), rgba(5,8,24,0.68)),
        url("/galaxy.jpg") center/cover no-repeat;
    }
    .wrap { max-width: 760px; margin: 0 auto; padding: 12px 14px 36px; }
    .card {
      background: rgba(10, 16, 42, 0.72);
      border: 1px solid rgba(186, 230, 253, 0.32);
      border-radius: 18px; padding: 16px; margin-bottom: 12px;
    }
    .title {
      margin: 0; font-size: clamp(20px, 6.2vw, 34px); font-weight: 900;
      line-height: 1.1; text-transform: uppercase; white-space: nowrap;
      background: linear-gradient(90deg, #fff, #7dd3fc 50%, #4ade80);
      -webkit-background-clip: text; -webkit-text-fill-color: transparent;
    }
    .tag { margin: 5px 0 2px; color: #facc15; font-weight: 800; font-size: 15px; }
    .addr { margin: 0; color: #e2e8f0; font-size: 13px; }
    .tabs { display: flex; gap: 8px; margin-bottom: 12px; }
    .tab {
      flex: 1; padding: 10px; border-radius: 12px;
      border: 1px solid rgba(186,230,253,0.3); background: rgba(8,13,34,0.7);
      color: #fff; font-weight: 800; cursor: pointer;
    }
    .tab.active { background: #0284c7; border-color: #7dd3fc; }
    .stats { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-top: 10px; }
    .stat {
      background: rgba(5,9,26,0.75); border: 1px solid rgba(186,230,253,0.25);
      border-radius: 12px; padding: 12px;
    }
    .stat small { color: #cbd5e1; text-transform: uppercase; font-size: 11px; }
    .stat b { display: block; color: #7dd3fc; font-size: 22px; margin-top: 2px; }
    label { display: block; font-size: 13px; font-weight: 700; margin: 10px 0 4px; color: #e2e8f0; }
    input, select, textarea {
      width: 100%; padding: 10px 12px; border-radius: 10px;
      border: 1px solid rgba(186,230,253,0.3); background: rgba(5,9,26,0.85); color: #fff;
    }
    .row2 { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
    .btn {
      width: 100%; margin-top: 12px; padding: 12px; border: 0; border-radius: 12px;
      background: #16a34a; color: #fff; font-weight: 800; font-size: 15px; cursor: pointer;
    }
    .btn.sec { background: #334155; }
    .q-box {
      padding: 12px; border-radius: 12px; background: rgba(5,9,26,0.65);
      border: 1px solid rgba(186,230,253,0.2); margin-bottom: 10px;
    }
    .opt { display: flex; align-items: center; gap: 8px; padding: 6px 0; cursor: pointer; }
    .opt input { width: auto; }
    .msg { padding: 10px 12px; border-radius: 10px; margin-top: 10px; font-weight: 700; }
    .ok { background: rgba(22,163,74,0.25); border: 1px solid #4ade80; }
    .err { background: rgba(220,38,38,0.25); border: 1px solid #f87171; }
    .timer {
      position: sticky; top: 8px; z-index: 5; background: #0f172a;
      border: 1px solid #38bdf8; border-radius: 12px; padding: 10px 14px;
      font-weight: 900; margin-bottom: 10px;
    }
    table { width: 100%; border-collapse: collapse; font-size: 13px; margin-top: 10px; }
    th, td { border: 1px solid rgba(186,230,253,0.25); padding: 8px; text-align: left; }
    .hide { display: none; }
    .mc-footer {
      margin-top: 18px;
      padding: 16px;
      border-radius: 18px;
      text-align: center;
      background: linear-gradient(135deg, rgba(12, 24, 58, 0.78), rgba(15, 118, 110, 0.28));
      border: 1px solid rgba(125, 211, 252, 0.35);
      box-shadow: 0 10px 30px rgba(0, 0, 0, 0.35);
    }
    .mc-footer-quote {
      margin: 0;
      font-size: 14.5px;
      font-weight: 800;
      letter-spacing: 0.2px;
      background: linear-gradient(90deg, #facc15, #7dd3fc, #4ade80);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
    }
    .mc-footer-sub {
      margin: 6px 0 10px;
      font-size: 12.5px;
      color: #e2e8f0;
    }
    .mc-badges {
      display: flex;
      flex-wrap: wrap;
      justify-content: center;
      gap: 6px;
    }
    .mc-badge {
      font-size: 11px;
      font-weight: 700;
      color: #bae6fd;
      padding: 4px 10px;
      border-radius: 999px;
      background: rgba(5, 9, 26, 0.75);
      border: 1px solid rgba(125, 211, 252, 0.28);
    }
  </style>
</head>
<body>
  <div class="wrap">
    <div class="card">
      <h1 class="title">Mindset Classes</h1>
      <p class="tag">A revolution of a child mind.</p>
      <p class="addr">Masjid Chowk, Nakhas Road, Hajipur, Vaishali</p>
    </div>

    <div class="tabs">
      <button class="tab active" id="tabStudent" onclick="switchTab('student')">Student Test</button>
      <button class="tab" id="tabTeacher" onclick="switchTab('teacher')">Teacher Panel</button>
    </div>

    <div id="studentView">
      <div class="card">
        <h3 id="testTitle" style="margin:0;">Sunday Assessment (Class 1 to 10)</h3>
        <div class="stats">
          <div class="stat"><small>Total Questions</small><b id="qCount">5</b></div>
          <div class="stat"><small>Question Type</small><b>MCQ</b></div>
        </div>

        <div id="startBox">
          <label>Student Name</label>
          <input id="stuName" placeholder="Enter student name" />
          <label>Class</label>
          <select id="stuClass">
            <option>Class 1</option><option>Class 2</option><option>Class 3</option><option>Class 4</option>
            <option>Class 5</option><option>Class 6</option><option>Class 7</option><option>Class 8</option>
            <option>Class 9</option><option>Class 10</option>
          </select>
          <button class="btn" onclick="startTest()">Start Test</button>
        </div>

        <div id="resultBox" class="msg ok hide"></div>
      </div>

      <div id="examBox" class="hide">
        <div class="timer" id="timerText">Time Left: 05:00</div>
        <div id="questionsList"></div>
        <button class="btn" onclick="submitTest(false)">Submit Test</button>
      </div>
    </div>

    <div id="teacherView" class="hide">
      <div class="card" id="lockBox">
        <h3 style="margin:0 0 8px;">Teacher Panel Lock</h3>
        <label>Password</label>
        <input id="teacherPass" type="password" placeholder="Enter password" />
        <button class="btn" onclick="unlockTeacher()">Unlock Panel</button>
        <div id="lockMsg" class="msg err hide">Wrong password.</div>
      </div>

      <div class="card hide" id="panelBox">
        <div class="row2" style="align-items:center;">
          <h3 style="margin:0;">Teacher Panel</h3>
          <button class="btn sec" style="margin:0;" onclick="lockTeacher()">Lock</button>
        </div>
        <label>Test Title</label>
        <input id="cfgTitle" />
        <div class="row2">
          <div><label>Total Questions</label><input id="cfgCount" type="number" min="1" max="200" /></div>
          <div><label>Time Limit (Minutes)</label><input id="cfgMinutes" type="number" min="1" max="240" /></div>
        </div>
        <label>Chapters</label>
        <input id="cfgChapters" />
        <label>Questions JSON</label>
        <textarea id="cfgJson" rows="10"></textarea>
        <button class="btn" onclick="saveCfg()">Save &amp; Publish</button>
        <div id="cfgMsg" class="msg hide"></div>

        <h3 style="margin-top:20px;">Student Results</h3>
        <div id="resultsWrap"></div>
        <div class="row2">
          <a class="btn sec" style="text-align:center;text-decoration:none;line-height:1.4;" href="/export.csv">Export CSV</a>
          <button class="btn sec" onclick="clearResults()">Clear Results</button>
        </div>
      </div>
    </div>

    <footer class="mc-footer">
      <p class="mc-footer-quote">Sharp minds today, bright futures tomorrow.</p>
      <p class="mc-footer-sub"><strong>Mindset Classes</strong> — Masjid Chowk, Nakhas Road, Hajipur, Vaishali</p>
      <div class="mc-badges">
        <span class="mc-badge">Concept Clarity</span>
        <span class="mc-badge">Weekly Discipline</span>
        <span class="mc-badge">Class 1–10</span>
      </div>
    </footer>
  </div>

<script>
let CFG = null, unlocked = false, timerId = null, deadline = 0, activeQs = [];

function switchTab(t) {
  document.getElementById('tabStudent').classList.toggle('active', t === 'student');
  document.getElementById('tabTeacher').classList.toggle('active', t === 'teacher');
  document.getElementById('studentView').classList.toggle('hide', t !== 'student');
  document.getElementById('teacherView').classList.toggle('hide', t !== 'teacher');
  if (t === 'teacher' && unlocked) loadResults();
}

async function loadCfg() {
  const res = await fetch('/api/config');
  CFG = await res.json();
  document.getElementById('testTitle').textContent = CFG.title;
  activeQs = CFG.questions.slice(0, Math.max(1, Number(CFG.target_count || 5)));
  document.getElementById('qCount').textContent = activeQs.length;
  document.getElementById('cfgTitle').value = CFG.title;
  document.getElementById('cfgCount').value = CFG.target_count;
  document.getElementById('cfgMinutes').value = CFG.minutes;
  document.getElementById('cfgChapters').value = CFG.chapters;
  document.getElementById('cfgJson').value = JSON.stringify(CFG.questions, null, 2);
}

function startTest() {
  const name = document.getElementById('stuName').value.trim();
  if (!name) return alert('Enter student name.');
  document.getElementById('resultBox').classList.add('hide');
  document.getElementById('startBox').classList.add('hide');
  document.getElementById('examBox').classList.remove('hide');

  const wrap = document.getElementById('questionsList');
  wrap.innerHTML = '';
  activeQs.forEach((item, i) => {
    const div = document.createElement('div');
    div.className = 'q-box';
    div.innerHTML =
      '<div style="font-weight:800;margin-bottom:6px;">Q' + (i + 1) + '. ' + item.q + '</div>' +
      item.options
        .map((opt, oi) =>
          '<label class="opt"><input type="radio" name="q_' + i + '" value="' + oi + '"><span>' + opt + '</span></label>'
        )
        .join('');
    wrap.appendChild(div);
  });

  deadline = Date.now() + Math.max(1, Number(CFG.minutes || 5)) * 60000;
  clearInterval(timerId);
  timerId = setInterval(() => {
    const left = Math.max(0, Math.floor((deadline - Date.now()) / 1000));
    const m = String(Math.floor(left / 60)).padStart(2, '0');
    const s = String(left % 60).padStart(2, '0');
    document.getElementById('timerText').textContent = 'Time Left: ' + m + ':' + s;
    if (left <= 0) {
      clearInterval(timerId);
      submitTest(true);
    }
  }, 1000);
}

async function submitTest(auto) {
  clearInterval(timerId);
  const name = document.getElementById('stuName').value.trim() || 'Student';
  const cls = document.getElementById('stuClass').value;
  let correct = 0;
  activeQs.forEach((item, i) => {
    const checked = document.querySelector('input[name="q_' + i + '"]:checked');
    if (checked && Number(checked.value) === Number(item.ans)) correct++;
  });
  const total = activeQs.length || 1;
  const pct = Math.round((correct / total) * 100);
  const totalSec = Math.max(1, Number(CFG.minutes || 5)) * 60;
  const leftSec = Math.max(0, Math.floor((deadline - Date.now()) / 1000));
  const usedSec = Math.min(totalSec, Math.max(1, totalSec - leftSec));
  const row = {
    name,
    cls,
    chapters: CFG.chapters,
    score: correct + '/' + total,
    pct: pct + '%',
    used: Math.floor(usedSec / 60) + 'm ' + (usedSec % 60) + 's',
    status: auto ? 'Time Over - Auto Submitted' : 'Submitted',
  };
  await fetch('/api/results', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(row),
  });
  document.getElementById('examBox').classList.add('hide');
  document.getElementById('startBox').classList.remove('hide');
  const box = document.getElementById('resultBox');
  box.textContent =
    'Result: ' + row.name + ' (' + row.cls + ') — Score: ' + row.score + ' (' + row.pct + ') — Time: ' + row.used + ' — ' + row.status;
  box.classList.remove('hide');
}

function unlockTeacher() {
  const pw = document.getElementById('teacherPass').value.trim();
  const msg = document.getElementById('lockMsg');
  if (pw === "${TEACHER_PASS}") {
    unlocked = true;
    msg.classList.add('hide');
    document.getElementById('lockBox').classList.add('hide');
    document.getElementById('panelBox').classList.remove('hide');
    loadResults();
  } else {
    msg.classList.remove('hide');
  }
}

function lockTeacher() {
  unlocked = false;
  document.getElementById('teacherPass').value = '';
  document.getElementById('panelBox').classList.add('hide');
  document.getElementById('lockBox').classList.remove('hide');
}

async function saveCfg() {
  const msg = document.getElementById('cfgMsg');
  let parsed;
  try {
    parsed = JSON.parse(document.getElementById('cfgJson').value);
  } catch (e) {
    msg.className = 'msg err';
    msg.textContent = 'Invalid JSON: ' + e.message;
    msg.classList.remove('hide');
    return;
  }
  const payload = {
    title: document.getElementById('cfgTitle').value.trim() || 'Sunday Assessment (Class 1 to 10)',
    target_count: Number(document.getElementById('cfgCount').value || 5),
    minutes: Number(document.getElementById('cfgMinutes').value || 5),
    chapters: document.getElementById('cfgChapters').value.trim() || 'Chapter 1',
    questions: parsed,
  };
  const res = await fetch('/api/config', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (res.ok) {
    msg.className = 'msg ok';
    msg.textContent = 'Published!';
    msg.classList.remove('hide');
    await loadCfg();
  }
}

async function loadResults() {
  const rows = await (await fetch('/api/results')).json();
  const wrap = document.getElementById('resultsWrap');
  if (!rows.length) {
    wrap.innerHTML = '<p style="color:#cbd5e1;">No results yet.</p>';
    return;
  }
  wrap.innerHTML =
    '<table><tr><th>Name</th><th>Class</th><th>Score</th><th>%</th><th>Time</th><th>Status</th></tr>' +
    rows
      .map(
        (r) =>
          '<tr><td>' +
          r.name +
          '</td><td>' +
          r.cls +
          '</td><td>' +
          r.score +
          '</td><td>' +
          r.pct +
          '</td><td>' +
          r.used +
          '</td><td>' +
          r.status +
          '</td></tr>'
      )
      .join('') +
    '</table>';
}

async function clearResults() {
  await fetch('/api/results', { method: 'DELETE' });
  loadResults();
}

loadCfg();
</script>
</body>
</html>
`.replace("${TEACHER_PASS}", TEACHER_PASS);

app.get("/", (_req, res) => {
  res.type("html").send(HTML_PAGE);
});

app.get("/galaxy.jpg", (_req, res) => {
  const imgPath = path.join(__dirname, "galaxy.jpg");
  if (fs.existsSync(imgPath)) {
    return res.sendFile(imgPath);
  }
  return res.status(404).end();
});

app.get("/api/config", (_req, res) => {
  res.json(state.cfg);
});

app.post("/api/config", (req, res) => {
  const data = req.body || {};
  if (Array.isArray(data.questions) && data.questions.length > 0) {
    state.cfg = {
      title: String(data.title || "Sunday Assessment (Class 1 to 10)").trim() || "Sunday Assessment (Class 1 to 10)",
      chapters: String(data.chapters || "Chapter 1").trim() || "Chapter 1",
      minutes: Math.max(1, Number(data.minutes || 5)),
      target_count: Math.max(1, Number(data.target_count || data.questions.length)),
      questions: data.questions,
    };
  }
  res.json({ ok: true });
});

app.get("/api/results", (_req, res) => {
  res.json(state.results);
});

app.post("/api/results", (req, res) => {
  state.results.unshift(req.body || {});
  res.json({ ok: true });
});

app.delete("/api/results", (_req, res) => {
  state.results = [];
  res.json({ ok: true });
});

function csvEscape(val) {
  const s = String(val ?? "");
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

app.get("/export.csv", (_req, res) => {
  const headers = ["name", "cls", "chapters", "score", "pct", "used", "status"];
  const lines = [headers.join(",")];
  for (const r of state.results) {
    lines.push(headers.map((h) => csvEscape(r[h])).join(","));
  }
  res.type("text/csv");
  res.setHeader("Content-Disposition", "attachment; filename=results.csv");
  res.send(lines.join("\n"));
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Mindset Classes server running on port ${PORT}`);
});
