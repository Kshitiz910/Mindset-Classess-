import json
from pathlib import Path
import streamlit as st
import streamlit.components.v1 as components

st.set_page_config(
    page_title="Mindset Classes — A revolution of a child mind.",
    layout="wide",
    initial_sidebar_state="collapsed",
)

with st.sidebar:
    st.markdown("### Quick Control")
    q_override = st.number_input("Total Questions Override (0 = use saved)", min_value=0, max_value=200, value=0)
    open_teacher = st.checkbox("Open Teacher Panel directly", value=False)

DEMO_MCQS = [
    {"q": "Water boils at which temperature (at sea level)?", "options": ["50°C", "100°C", "150°C", "200°C"], "ans": 1},
    {"q": "12 × 8 = ?", "options": ["84", "92", "96", "108"], "ans": 2},
    {"q": "Which planet is known as the Red Planet?", "options": ["Venus", "Mars", "Jupiter", "Saturn"], "ans": 1},
    {"q": "Capital city of Bihar is?", "options": ["Gaya", "Patna", "Muzaffarpur", "Bhagalpur"], "ans": 1},
    {"q": "Plants release which gas during photosynthesis?", "options": ["Carbon Dioxide", "Nitrogen", "Oxygen", "Hydrogen"], "ans": 2},
]

html_path = Path(__file__).parent / "index.html"
if html_path.exists():
    html_code = html_path.read_text(encoding="utf-8")
else:
    html_code = r"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0" />
  <title>Mindset Classes — A revolution of a child mind.</title>
  <style>
    :root {
      --glass: rgba(8, 13, 34, 0.36);
      --glass-strong: rgba(12, 18, 46, 0.56);
      --panel: rgba(5, 9, 26, 0.52);
      --text: #ffffff;
      --muted: #e2e8f0;
      --cyan: #38bdf8;
      --violet: #a855f7;
      --green: #22c55e;
      --gold: #facc15;
      --danger: #ef4444;
      --border: rgba(186, 230, 253, 0.36);
    }
    * { box-sizing: border-box; font-family: "Trebuchet MS", "Segoe UI", system-ui, sans-serif; }
    html, body {
      margin: 0; padding: 0; width: 100%; min-height: 100vh;
      color: var(--text); background-color: #040614; overflow-x: hidden;
    }
    .universe-photo {
      position: fixed; inset: 0; z-index: 0; pointer-events: none;
      background-color: #040614;
      background-image:
        radial-gradient(circle at 50% 42%, rgba(168, 85, 247, 0.36), rgba(14, 165, 233, 0.18) 44%, transparent 74%),
        radial-gradient(circle at 18% 20%, rgba(236, 72, 153, 0.26), transparent 45%),
        radial-gradient(circle at 82% 80%, rgba(34, 197, 94, 0.18), transparent 45%),
        url("galaxy.jpg");
      background-size: cover; background-position: center; background-repeat: no-repeat;
    }
    .galaxy-svg {
      position: fixed; inset: 0; width: 100vw; height: 100vh;
      z-index: 0; pointer-events: none; opacity: 0.78;
    }
    #starCanvas { position: fixed; inset: 0; width: 100vw; height: 100vh; z-index: 1; pointer-events: none; }
    .app { position: relative; z-index: 2; width: 100%; min-height: 100vh; padding: 16px 16px 98px; display: flex; flex-direction: column; }
    .hero-header {
      width: 100%; background: linear-gradient(135deg, rgba(10, 16, 42, 0.52), rgba(59, 20, 108, 0.38));
      border: 1px solid var(--border); border-radius: 22px; padding: 16px; margin-bottom: 14px;
      backdrop-filter: blur(4px); display: flex; align-items: center; gap: 14px; flex-wrap: wrap;
    }
    .logo-box {
      width: 72px; height: 72px; flex-shrink: 0; border-radius: 20px;
      background: rgba(6, 10, 30, 0.52); border: 2px solid rgba(192, 132, 252, 0.8);
      display: flex; align-items: center; justify-content: center;
    }
    .brand-copy { flex: 1; min-width: 210px; }
    .brand-title {
      margin: 0; font-size: clamp(24px, 5.2vw, 44px); line-height: 1.08; font-weight: 900; text-transform: uppercase;
      background: linear-gradient(90deg, #ffffff, #7dd3fc 42%, #e9d5ff 76%, #4ade80);
      -webkit-background-clip: text; -webkit-text-fill-color: transparent;
    }
    .tagline { margin: 5px 0 3px; font-size: clamp(14px, 2.6vw, 19px); font-weight: 800; color: var(--gold); text-shadow: 0 2px 10px rgba(0,0,0,0.9); }
    .address { margin: 0; font-size: clamp(12.5px, 2.1vw, 15px); color: var(--muted); text-shadow: 0 2px 10px rgba(0,0,0,0.9); }
    .nav-tabs { display: flex; gap: 10px; margin-bottom: 14px; }
    .nav-btn {
      flex: 1; padding: 13px 14px; border-radius: 14px; border: 1px solid var(--border);
      background: var(--glass); color: var(--text); font-size: 15px; font-weight: 800; cursor: pointer;
    }
    .nav-btn.active { background: linear-gradient(135deg, rgba(2, 132, 199, 0.85), rgba(126, 34, 206, 0.85)); }
    .screen { width: 100%; flex: 1; background: var(--glass); border: 1px solid var(--border); border-radius: 22px; padding: 20px; }
    .info-row, .grid-2 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; margin-top: 14px; }
    @media (max-width: 640px) { .info-row, .grid-2 { grid-template-columns: 1fr; } }
    .info-box { padding: 14px 16px; border-radius: 14px; background: var(--panel); border: 1px solid rgba(186, 230, 253, 0.30); }
    .info-label { font-size: 12px; color: #e2e8f0; text-transform: uppercase; }
    .info-val { font-size: 22px; font-weight: 900; color: #7dd3fc; margin-top: 4px; }
    label { display: block; font-size: 13px; color: var(--muted); margin: 12px 0 6px; font-weight: 700; }
    input, select, textarea {
      width: 100%; padding: 12px 14px; border-radius: 12px;
      border: 1px solid rgba(186, 230, 253, 0.36); background: var(--panel); color: var(--text); font-size: 15px;
    }
    textarea { min-height: 150px; font-family: monospace; font-size: 13px; }
    .btn-row { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 14px; align-items: center; }
    button { padding: 12px 18px; border-radius: 12px; border: 0; font-weight: 800; font-size: 14px; cursor: pointer; }
    .btn-start { background: linear-gradient(135deg, #22c55e, #059669); color: #042012; }
    .btn-cyan { background: linear-gradient(135deg, #38bdf8, #2563eb); color: #fff; }
    .btn-violet { background: linear-gradient(135deg, #a855f7, #6d28d9); color: #fff; }
    .btn-muted { background: rgba(51, 65, 85, 0.85); color: #fff; }
    .btn-danger { background: rgba(239, 68, 68, 0.9); color: #fff; }
    .timer-pill { padding: 7px 14px; border-radius: 999px; background: rgba(2, 6, 23, 0.62); border: 1px solid rgba(125, 211, 252, 0.55); color: #7dd3fc; font-weight: 900; }
    .timer-pill.danger { background: rgba(127, 29, 29, 0.85); border-color: #fca5a5; color: #fecaca; }
    .q-card { margin-top: 14px; padding: 15px; border-radius: 16px; background: var(--glass-strong); border: 1px solid rgba(186, 230, 253, 0.30); }
    .opt-label { display: flex; align-items: center; gap: 10px; margin-top: 9px; padding: 11px 13px; border-radius: 11px; background: rgba(4, 8, 24, 0.62); cursor: pointer; }
    .opt-label input { width: auto; margin: 0; }
    .result-box { margin-top: 18px; padding: 22px; border-radius: 20px; text-align: center; border: 2px solid var(--green); background: rgba(6, 78, 59, 0.62); }
    .result-score { font-size: 40px; font-weight: 900; color: #4ade80; margin: 6px 0; }
    .status-msg { margin-top: 10px; font-size: 13.5px; color: #7dd3fc; white-space: pre-wrap; }
    table { width: 100%; border-collapse: collapse; margin-top: 12px; font-size: 13.5px; background: var(--panel); }
    th, td { border: 1px solid rgba(186, 230, 253, 0.25); padding: 9px 10px; text-align: left; }
    th { color: #7dd3fc; }
    .dock { position: fixed; left: 50%; bottom: 14px; transform: translateX(-50%); z-index: 40; display: flex; gap: 8px; padding: 8px 12px; border-radius: 999px; background: rgba(4, 8, 24, 0.68); border: 1px solid var(--border); }
    .dock button { padding: 8px 14px; border-radius: 999px; font-size: 13px; }
  </style>
</head>
<body>
  <div class="universe-photo"></div>
  <svg class="galaxy-svg" viewBox="0 0 1000 1600" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs>
      <radialGradient id="coreGlow" cx="50%" cy="48%" r="50%">
        <stop offset="0%" stop-color="#ffffff" stop-opacity="0.72"/>
        <stop offset="22%" stop-color="#facc15" stop-opacity="0.40"/>
        <stop offset="50%" stop-color="#a855f7" stop-opacity="0.34"/>
        <stop offset="100%" stop-color="#040614" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <circle cx="500" cy="760" r="650" fill="url(#coreGlow)"/>
  </svg>
  <canvas id="starCanvas"></canvas>

  <div class="app">
    <header class="hero-header">
      <div class="logo-box">
        <svg width="58" height="58" viewBox="0 0 64 64" fill="none">
          <defs>
            <linearGradient id="brainGrad" x1="0" y1="0" x2="64" y2="64">
              <stop offset="0%" stop-color="#38bdf8"/>
              <stop offset="55%" stop-color="#e9d5ff"/>
              <stop offset="100%" stop-color="#4ade80"/>
            </linearGradient>
          </defs>
          <path d="M22 45c-4.8 0-8.5-3.6-8.5-8.2 0-3.2 1.8-6 4.4-7.4-.4-1.1-.6-2.3-.6-3.5 0-5.2 4.2-8.9 9.4-8.9 2.2 0 4.1.7 5.3 1.9 1.2-1.2 3.1-1.9 5.3-1.9 5.2 0 9.4 3.7 9.4 8.9 0 1.2-.2 2.4-.6 3.5 2.6 1.4 4.4 4.2 4.4 7.4 0 4.6-3.7 8.2-8.5 8.2H32V22" stroke="url(#brainGrad)" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>
          <circle cx="32" cy="50" r="3" fill="#4ade80"/>
        </svg>
      </div>
      <div class="brand-copy">
        <h1 class="brand-title">Mindset Classes</h1>
        <p class="tagline">A revolution of a child mind.</p>
        <p class="address">Masjid Chowk, Nakhas Road, Hajipur, Vaishali</p>
      </div>
    </header>

    <div class="nav-tabs">
      <button class="nav-btn active" id="tabStudent" data-view="student" type="button">Student Test</button>
      <button class="nav-btn" id="tabTeacher" data-view="teacher" type="button">Teacher Panel</button>
    </div>

    <main class="screen" id="studentView">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
        <h2 id="activeTestTitle" style="margin:0;font-size:21px;">Weekly Test (Class 1 to 10)</h2>
        <span class="timer-pill" id="timerDisplay">Timer: --:--</span>
      </div>
      <div class="info-row">
        <div class="info-box"><div class="info-label">Total Questions</div><div class="info-val" id="totalQDisplay">5</div></div>
        <div class="info-box"><div class="info-label">Question Type</div><div class="info-val">MCQ</div></div>
      </div>
      <div class="grid-2">
        <div><label for="studentName">Student Name</label><input id="studentName" placeholder="Enter student name" /></div>
        <div>
          <label for="studentClass">Class</label>
          <select id="studentClass">
            <option>Class 1</option><option>Class 2</option><option>Class 3</option><option>Class 4</option>
            <option>Class 5</option><option>Class 6</option><option>Class 7</option><option>Class 8</option>
            <option>Class 9</option><option>Class 10</option>
          </select>
        </div>
      </div>
      <div class="btn-row"><button class="btn-start" id="startTestBtn" type="button">Start Test</button></div>
      <div id="questionsArea"></div>
      <div class="btn-row"><button class="btn-cyan" id="submitTestBtn" type="button" style="display:none;">Submit Test</button></div>
      <div id="resultArea"></div>
    </main>

    <section class="screen" id="teacherView" style="display:none;">
      <div id="teacherLockBox">
        <h2 style="margin:0 0 8px;">Teacher Panel Lock</h2>
        <label for="teacherPassInput">Enter Teacher Password</label>
        <input id="teacherPassInput" type="password" placeholder="Enter password" />
        <div class="btn-row"><button class="btn-cyan" id="unlockTeacherBtn" type="button">Unlock Teacher Panel</button></div>
        <div class="status-msg" id="lockStatus"></div>
      </div>
      <div id="teacherBody" style="display:none;">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
          <h2 style="margin:0;">Teacher Panel</h2>
          <button class="btn-muted" id="lockTeacherBtn" type="button">Lock Panel</button>
        </div>
        <div class="grid-2">
          <div><label for="cfgTitle">Test Title</label><input id="cfgTitle" value="Weekly Test (Class 1 to 10)" /></div>
          <div><label for="cfgMinutes">Time Limit (Minutes)</label><input id="cfgMinutes" type="number" min="1" max="240" value="5" /></div>
          <div><label for="cfgTargetCount">Total Questions</label><input id="cfgTargetCount" type="number" min="1" max="200" value="5" /></div>
          <div><label for="cfgChapters">Chapters</label><input id="cfgChapters" value="Chapter 1" /></div>
        </div>
        <label for="cfgQuestions">Questions Box (JSON MCQ array ya plain text)</label>
        <textarea id="cfgQuestions"></textarea>
        <div class="btn-row">
          <button class="btn-start" id="saveTestBtn" type="button">Save & Publish</button>
          <button class="btn-violet" id="convertTextBtn" type="button">Convert Text to JSON</button>
          <button class="btn-muted" id="loadDemoBtn" type="button">Load Demo 5 MCQs</button>
        </div>
        <div class="status-msg" id="cfgStatus"></div>
        <h3 style="margin:22px 0 6px;">Student Results</h3>
        <div class="btn-row">
          <button class="btn-cyan" id="exportCsvBtn" type="button">Export CSV</button>
          <button class="btn-danger" id="clearResultsBtn" type="button">Clear Results</button>
        </div>
        <div id="resultsWrap"></div>
      </div>
    </section>
  </div>

  <div class="dock">
    <button class="btn-cyan" data-view="student" type="button">Student Test</button>
    <button class="btn-violet" data-view="teacher" type="button">Teacher Panel</button>
  </div>

  <script>
  (function () {
    const TEACHER_PASS = "67126712";
    const DEMO_MCQS = __DEMO_MCQS__;
    let memStore = null, unlocked = false;
    let state = { title: "Weekly Test (Class 1 to 10)", chapters: "Chapter 1", targetCount: 5, minutes: 5, questions: DEMO_MCQS.slice(), results: [] };
    let countdownId = null, deadlineMs = 0, isSubmitted = false;
    const $ = (id) => document.getElementById(id);

    function loadState() {
      try { const raw = window.localStorage && localStorage.getItem("mindset_st_v1"); if (raw) return JSON.parse(raw); } catch (_) {}
      return memStore;
    }
    function saveState() {
      memStore = state;
      try { if (window.localStorage) localStorage.setItem("mindset_st_v1", JSON.stringify(state)); } catch (_) {}
    }
    function getActiveQuestions() {
      const limit = Math.max(1, Number(state.targetCount) || state.questions.length || 1);
      return state.questions.slice(0, limit);
    }
    function refreshStudentHeader() {
      $("activeTestTitle").textContent = state.title;
      $("totalQDisplay").textContent = String(Math.max(1, Number(state.targetCount) || state.questions.length || 0));
    }
    function syncTeacherLockUI() {
      $("teacherLockBox").style.display = unlocked ? "none" : "block";
      $("teacherBody").style.display = unlocked ? "block" : "none";
    }
    function switchView(view) {
      const teacher = view === "teacher";
      $("studentView").style.display = teacher ? "none" : "block";
      $("teacherView").style.display = teacher ? "block" : "none";
      $("tabStudent").classList.toggle("active", !teacher);
      $("tabTeacher").classList.toggle("active", teacher);
      if (teacher) syncTeacherLockUI();
    }
    function renderResults() {
      const wrap = $("resultsWrap");
      if (!state.results.length) { wrap.innerHTML = "<p style='color:#e2e8f0'>No results yet.</p>"; return; }
      wrap.innerHTML = "<table><thead><tr><th>Name</th><th>Class</th><th>Chapters</th><th>Score</th><th>%</th><th>Time</th><th>Status</th></tr></thead><tbody>" +
        state.results.map(r => `<tr><td>${r.name}</td><td>${r.cls}</td><td>${r.chapters || "-"}</td><td>${r.score}</td><td>${r.pct}</td><td>${r.used}</td><td>${r.status}</td></tr>`).join("") + "</tbody></table>";
    }
    function finishTest(statusText) {
      if (isSubmitted) return;
      isSubmitted = true; clearInterval(countdownId);
      const activeQs = getActiveQuestions();
      const name = ($("studentName").value || "").trim() || "Student";
      const cls = $("studentClass").value;
      const total = activeQs.length || 1;
      let correct = 0;
      activeQs.forEach((item, idx) => {
        const picked = document.querySelector(`input[name="ans_${idx}"]:checked`);
        if (picked && Number(picked.value) === Number(item.ans)) correct++;
      });
      const totalSec = Math.max(1, Number(state.minutes) || 5) * 60;
      const leftSec = Math.max(0, Math.round((deadlineMs - Date.now()) / 1000));
      const usedSec = Math.min(totalSec, Math.max(1, totalSec - leftSec));
      const usedStr = `${Math.floor(usedSec / 60)}m ${usedSec % 60}s`;
      const pct = Math.round((correct / total) * 100);
      state.results.unshift({ name, cls, chapters: state.chapters, score: `${correct}/${total}`, pct: `${pct}%`, used: usedStr, status: statusText });
      saveState(); renderResults();
      $("questionsArea").querySelectorAll("input").forEach(el => (el.disabled = true));
      $("submitTestBtn").style.display = "none";
      $("timerDisplay").textContent = "Timer: 00:00"; $("timerDisplay").classList.add("danger");
      $("resultArea").innerHTML = `<div class="result-box"><div>MINDSET CLASSES • RESULT</div><div class="result-score">${correct} / ${total} (${pct}%)</div><p>${name} • ${cls} • ${usedStr}</p></div>`;
    }
    function startTest() {
      const name = ($("studentName").value || "").trim();
      if (!name) return alert("Enter student name first.");
      const activeQs = getActiveQuestions();
      isSubmitted = false; $("timerDisplay").classList.remove("danger"); $("resultArea").innerHTML = "";
      $("questionsArea").innerHTML = activeQs.map((item, idx) =>
        `<div class="q-card"><div><b>Q${idx + 1}. ${item.q}</b></div>` +
        item.options.map((op, oIdx) => `<label class="opt-label"><input type="radio" name="ans_${idx}" value="${oIdx}" /><span>${op}</span></label>`).join("") + `</div>`
      ).join("");
      $("submitTestBtn").style.display = "inline-block";
      const mins = Math.max(1, Number(state.minutes) || 5);
      deadlineMs = Date.now() + mins * 60 * 1000;
      clearInterval(countdownId);
      const tick = () => {
        const left = Math.max(0, Math.ceil((deadlineMs - Date.now()) / 1000));
        $("timerDisplay").textContent = `Timer: ${String(Math.floor(left / 60)).padStart(2, "0")}:${String(left % 60).padStart(2, "0")}`;
        if (left <= 0) finishTest("Time Over - Auto Submitted");
      };
      tick(); countdownId = setInterval(tick, 400);
    }
    function textToQuestions(raw) {
      const lines = raw.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
      const list = []; let current = null;
      for (const line of lines) {
        const ansMatch = line.match(/^(?:ans|answer|correct)\s*[:=-]\s*([A-D0-3])/i);
        const qMatch = line.match(/^Q?\d+[\).\s:-]+(.+)/i);
        if (ansMatch && current) {
          const map = { A: 0, B: 1, C: 2, D: 3, "0": 0, "1": 1, "2": 2, "3": 3 };
          current.ans = map[ansMatch[1].toUpperCase()] ?? 0; list.push(current); current = null;
        } else if (qMatch && !/^[A-D][\).]/i.test(line)) {
          if (current) list.push(current); current = { q: qMatch[1].trim(), options: [], ans: 0 };
        } else if (current && /^[A-D][\).\s-]+/i.test(line)) {
          current.options.push(line.replace(/^[A-D][\).\s-]+/i, "").trim());
        }
      }
      if (current) list.push(current);
      return list.filter(x => x.q && x.options.length >= 2);
    }
    document.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-view]");
      if (btn) { e.preventDefault(); switchView(btn.getAttribute("data-view"))
