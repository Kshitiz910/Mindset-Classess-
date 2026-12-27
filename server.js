const express = require("express");
const fs = require("fs");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 10000;
const TEACHER_PASS = "MINDSET CLASSES";
const CLASSES = [
  "Class 1", "Class 2", "Class 3", "Class 4", "Class 5",
  "Class 6", "Class 7", "Class 8", "Class 9", "Class 10"
];

app.use(express.json({ limit: "2mb" }));

const DEFAULT_QS = [
  { q: "Water boils at which temperature (at sea level)?", options: ["50°C", "100°C", "150°C", "200°C"], ans: 1 },
  { q: "12 × 8 = ?", options: ["84", "92", "96", "108"], ans: 2 },
  { q: "Which planet is known as the Red Planet?", options: ["Venus", "Mars", "Jupiter", "Saturn"], ans: 1 },
  { q: "Capital city of Bihar is?", options: ["Gaya", "Patna", "Muzaffarpur", "Bhagalpur"], ans: 1 },
  { q: "Plants release which gas during photosynthesis?", options: ["Carbon Dioxide", "Nitrogen", "Oxygen", "Hydrogen"], ans: 2 }
];

const configs = {};
for (const cls of CLASSES) {
  configs[cls] = {
    title: "Sunday Assessment (" + cls + ")",
    chapters: "Chapter 1",
    minutes: 5,
    target_count: 5,
    questions: DEFAULT_QS
  };
}
const results = [];

const HTML = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Mindset Classes</title>
  <style>
    *{box-sizing:border-box}
    html,body{margin:0;padding:0;min-height:100%;color:#fff;font-family:system-ui,sans-serif;background:#050716 url("/galaxy.jpg") center/cover no-repeat}
    .wrap{max-width:760px;margin:0 auto;padding:12px 14px 36px}
    .card{background:rgba(10,16,42,.78);border:1px solid rgba(186,230,253,.32);border-radius:18px;padding:16px;margin-bottom:12px}
    .header-card{position:relative;text-align:center;padding-top:18px}
    .brand-logo{
      position:absolute;
      top:12px;
      left:12px;
      width:52px;
      height:52px;
      object-fit:cover;
      border-radius:14px;
      border:1.5px solid rgba(250,204,21,.75);
      box-shadow:0 6px 18px rgba(0,0,0,.45);
      background:#05091a;
    }
    .header-text{padding:0 54px}
    .title{
      margin:0;
      font-size:clamp(18px,5.4vw,32px);
      font-weight:900;
      letter-spacing:0.14em;
      text-transform:uppercase;
      white-space:nowrap;
      line-height:1.15;
      background:linear-gradient(90deg,#ffffff,#7dd3fc 52%,#4ade80);
      -webkit-background-clip:text;
      -webkit-text-fill-color:transparent;
    }
    .tag{margin:7px 0 3px;color:#facc15;font-weight:800;font-size:15px}
    .addr{margin:0;color:#e2e8f0;font-size:13px}
    .tabs{display:flex;gap:8px;margin-bottom:12px}
    .tab{flex:1;padding:10px;border-radius:12px;border:1px solid rgba(186,230,253,.3);background:rgba(8,13,34,.75);color:#fff;font-weight:800;cursor:pointer}
    .tab.active{background:#0284c7}
    label{display:block;font-size:13px;font-weight:700;margin:10px 0 4px}
    input,select,textarea{width:100%;padding:10px;border-radius:10px;border:1px solid rgba(186,230,253,.3);background:#05091a;color:#fff}
    .btn{width:100%;margin-top:12px;padding:12px;border:0;border-radius:12px;background:#16a34a;color:#fff;font-weight:800;cursor:pointer}
    .q-box{padding:12px;border-radius:12px;background:rgba(5,9,26,.75);border:1px solid rgba(186,230,253,.2);margin-bottom:10px}
    .opt{display:flex;gap:8px;padding:5px 0;cursor:pointer}.opt input{width:auto}
    .hide{display:none}
    table{width:100%;border-collapse:collapse;font-size:13px;margin-top:10px}
    th,td{border:1px solid rgba(186,230,253,.25);padding:8px;text-align:left}
    .footer{margin-top:18px;padding:16px;border-radius:18px;text-align:center;background:rgba(12,24,58,.82);border:1px solid rgba(125,211,252,.35)}
    @media (max-width:460px){
      .brand-logo{width:42px;height:42px;top:10px;left:10px;border-radius:11px}
      .header-text{padding:0 44px}
      .title{letter-spacing:0.08em}
    }
  </style>
</head>
<body>
  <div class="wrap">
    <div class="card header-card">
      <img src="/logo.png" alt="Mindset Classes Logo" class="brand-logo" onerror="this.style.display='none'" />
      <div class="header-text">
        <h1 class="title">Mindset Classes</h1>
        <p class="tag">A revolution of a child mind.</p>
        <p class="addr">Masjid Chowk, Nakhas Road, Hajipur, Vaishali</p>
      </div>
    </div>
    <div class="tabs">
      <button class="tab active" id="tStu" onclick="tab('stu')">Student Test</button>
      <button class="tab" id="tTea" onclick="tab('tea')">Teacher Panel</button>
    </div>
    <div id="stuView" class="card">
      <h3 id="sTitle" style="margin:0">Sunday Assessment (Class 1)</h3>
      <label>Student Name</label><input id="sName" placeholder="Enter student name" />
      <label>Class</label><select id="sCls" onchange="syncPreview()"></select>
      <button class="btn" onclick="startTest()">Start Test</button>
      <div id="sOut" style="margin-top:10px;font-weight:700"></div>
      <div id="examBox" class="hide" style="margin-top:12px">
        <div id="timer" style="font-weight:900;margin-bottom:8px"></div>
        <div id="qs"></div>
        <button class="btn" onclick="submitTest(false)">Submit Test</button>
      </div>
    </div>
    <div id="teaView" class="card hide">
      <div id="lockBox">
        <label>Password</label><input id="pw" type="password" />
        <button class="btn" onclick="unlock()">Unlock</button>
      </div>
      <div id="panelBox" class="hide">
        <label>Select Class</label><select id="cCls" onchange="fillCfg()"></select>
        <label>Title</label><input id="cTitle" />
        <label>Minutes</label><input id="cMin" type="number" min="1" value="5" />
        <label>Questions JSON</label><textarea id="cJson" rows="8"></textarea>
        <button class="btn" onclick="saveCfg()">Save &amp; Publish</button>
        <h3 style="margin-top:18px">Results</h3>
        <div id="resWrap"></div>
        <a class="btn" style="display:block;text-align:center;text-decoration:none;background:#334155" href="/export.csv">Export CSV</a>
      </div>
    </div>
    <footer class="footer">
      <div style="font-weight:800;color:#facc15">Sharp minds today, bright futures tomorrow.</div>
      <div style="font-size:12.5px;margin-top:4px">Mindset Classes — Masjid Chowk, Nakhas Road, Hajipur, Vaishali</div>
    </footer>
  </div>
<script>
const CLASSES = ["Class 1","Class 2","Class 3","Class 4","Class 5","Class 6","Class 7","Class 8","Class 9","Class 10"];
let CFGS = {}, timerId = null, deadline = 0, activeQs = [];
function fillSelects(){
  for (const id of ["sCls","cCls"]) {
    const el = document.getElementById(id);
    el.innerHTML = CLASSES.map(c => "<option>"+c+"</option>").join("");
  }
}
function tab(w){
  document.getElementById("tStu").classList.toggle("active", w==="stu");
  document.getElementById("tTea").classList.toggle("active", w==="tea");
  document.getElementById("stuView").classList.toggle("hide", w!=="stu");
  document.getElementById("teaView").classList.toggle("hide", w!=="tea");
}
async function loadCfgs(){
  CFGS = await (await fetch("/api/configs")).json();
  syncPreview(); fillCfg();
}
function syncPreview(){
  const c = document.getElementById("sCls").value;
  document.getElementById("sTitle").textContent = (CFGS[c] && CFGS[c].title) || ("Sunday Assessment ("+c+")");
}
function fillCfg(){
  const c = document.getElementById("cCls").value;
  const cfg = CFGS[c] || {title:"",minutes:5,questions:[]};
  document.getElementById("cTitle").value = cfg.title;
  document.getElementById("cMin").value = cfg.minutes;
  document.getElementById("cJson").value = JSON.stringify(cfg.questions, null, 2);
}
function startTest(){
  const name = document.getElementById("sName").value.trim();
  if (!name) return alert("Enter name");
  const cls = document.getElementById("sCls").value;
  const cfg = CFGS[cls];
  activeQs = cfg.questions.slice(0, Number(cfg.target_count || cfg.questions.length));
  document.getElementById("examBox").classList.remove("hide");
  document.getElementById("qs").innerHTML = activeQs.map((q,i)=>
    "<div class='q-box'><b>Q"+(i+1)+". "+q.q+"</b>"+
    q.options.map((o,oi)=>"<label class='opt'><input type='radio' name='q"+i+"' value='"+oi+"'>"+o+"</label>").join("")+"</div>"
  ).join("");
  deadline = Date.now() + Number(cfg.minutes||5)*60000;
  clearInterval(timerId);
  timerId = setInterval(()=>{
    const left = Math.max(0, Math.floor((deadline-Date.now())/1000));
    document.getElementById("timer").textContent = "Time Left: "+String(Math.floor(left/60)).padStart(2,"0")+":"+String(left%60).padStart(2,"0");
    if (left<=0){clearInterval(timerId);submitTest(true);}
  },1000);
}
async function submitTest(auto){
  clearInterval(timerId);
  const cls = document.getElementById("sCls").value;
  let ok = 0;
  activeQs.forEach((q,i)=>{
    const el = document.querySelector("input[name='q"+i+"']:checked");
    if (el && Number(el.value)===Number(q.ans)) ok++;
  });
  const row = {
    name: document.getElementById("sName").value.trim() || "Student",
    cls, score: ok+"/"+activeQs.length,
    pct: Math.round((ok/(activeQs.length||1))*100)+"%",
    status: auto ? "Auto Submitted" : "Submitted"
  };
  await fetch("/api/results",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(row)});
  document.getElementById("examBox").classList.add("hide");
  document.getElementById("sOut").textContent = row.name+" ("+cls+") — "+row.score+" ("+row.pct+")";
}
async function unlock(){
  const r = await fetch("/api/auth",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({password:document.getElementById("pw").value.trim()})});
  const d = await r.json();
  if (!d.ok) return alert("Wrong password");
  document.getElementById("lockBox").classList.add("hide");
  document.getElementById("panelBox").classList.remove("hide");
  loadResults();
}
async function saveCfg(){
  const cls = document.getElementById("cCls").value;
  const qs = JSON.parse(document.getElementById("cJson").value);
  await fetch("/api/configs",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({
    cls, title:document.getElementById("cTitle").value, minutes:Number(document.getElementById("cMin").value||5), target_count:qs.length, questions:qs
  })});
  alert("Published for "+cls);
  loadCfgs();
}
async function loadResults(){
  const rows = await (await fetch("/api/results")).json();
  document.getElementById("resWrap").innerHTML = "<table><tr><th>Name</th><th>Class</th><th>Score</th><th>%</th></tr>"+
    rows.map(r=>"<tr><td>"+r.name+"</td><td>"+r.cls+"</td><td>"+r.score+"</td><td>"+r.pct+"</td></tr>").join("")+"</table>";
}
fillSelects(); loadCfgs();
</script>
</body></html>`;

app.get("/", (_req, res) => res.type("html").send(HTML));
app.get("/galaxy.jpg", (_req, res) => {
  const p = path.join(__dirname, "galaxy.jpg");
  return fs.existsSync(p) ? res.sendFile(p) : res.status(404).end();
});
app.get("/logo.png", (_req, res) => {
  const p = path.join(__dirname, "logo.png");
  return fs.existsSync(p) ? res.sendFile(p) : res.status(404).end();
});
app.post("/api/auth", (req, res) => res.json({ ok: String((req.body && req.body.password) || "").trim() === TEACHER_PASS }));
app.get("/api/configs", (_req, res) => res.json(configs));
app.post("/api/configs", (req, res) => {
  const d = req.body || {};
  if (CLASSES.includes(d.cls) && Array.isArray(d.questions) && d.questions.length) {
    configs[d.cls] = { title: String(d.title || "Sunday Assessment ("+d.cls+")"), chapters: "Chapter 1", minutes: Number(d.minutes || 5), target_count: Number(d.target_count || d.questions.length), questions: d.questions };
  }
  res.json({ ok: true });
});
app.get("/api/results", (_req, res) => res.json(results));
app.post("/api/results", (req, res) => { results.unshift(req.body || {}); res.json({ ok: true }); });
app.get("/export.csv", (_req, res) => {
  const lines = ["name,cls,score,pct,status"].concat(results.map(r => [r.name,r.cls,r.score,r.pct,r.status].map(v => '"'+String(v||"").replace(/"/g,'""')+'"').join(",")));
  res.type("text/csv").setHeader("Content-Disposition","attachment; filename=results.csv").send(lines.join("\n"));
});
app.listen(PORT, "0.0.0.0", () => console.log("Running on " + PORT));
