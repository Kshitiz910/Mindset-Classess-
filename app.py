import base64
import csv
import io
import json
from pathlib import Path
import streamlit as st
import streamlit.components.v1 as components

TEACHER_PASS = "67126712"

DEMO_MCQS = [
    {"q": "Water boils at which temperature (at sea level)?", "options": ["50°C", "100°C", "150°C", "200°C"], "ans": 1},
    {"q": "12 × 8 = ?", "options": ["84", "92", "96", "108"], "ans": 2},
    {"q": "Which planet is known as the Red Planet?", "options": ["Venus", "Mars", "Jupiter", "Saturn"], "ans": 1},
    {"q": "Capital city of Bihar is?", "options": ["Gaya", "Patna", "Muzaffarpur", "Bhagalpur"], "ans": 1},
    {"q": "Plants release which gas during photosynthesis?", "options": ["Carbon Dioxide", "Nitrogen", "Oxygen", "Hydrogen"], "ans": 2},
]

st.set_page_config(
    page_title="Mindset Classes — A revolution of a child mind.",
    layout="wide",
    initial_sidebar_state="collapsed",
)

if "test_cfg" not in st.session_state:
    st.session_state.test_cfg = {
        "title": "Weekly Test (Class 1 to 10)",
        "chapters": "Chapter 1",
        "minutes": 5,
        "target_count": 5,
        "questions": DEMO_MCQS,
    }
if "teacher_unlocked" not in st.session_state:
    st.session_state.teacher_unlocked = False
if "active_mode" not in st.session_state:
    st.session_state.active_mode = "student"
if "results" not in st.session_state:
    st.session_state.results = []

with st.sidebar:
    st.markdown("### Panel Switch")
    mode = st.radio(
        "Select View",
        ["Student Test", "Teacher Panel"],
        index=1 if st.session_state.active_mode == "teacher" else 0,
    )
    st.session_state.active_mode = "teacher" if mode == "Teacher Panel" else "student"

if st.session_state.active_mode == "teacher":
    st.markdown("## Teacher Panel")
    if not st.session_state.teacher_unlocked:
        pw = st.text_input("Enter Teacher Password", type="password")
        if st.button("Unlock Teacher Panel"):
            if pw.strip() == TEACHER_PASS:
                st.session_state.teacher_unlocked = True
                st.rerun()
            else:
                st.error("Wrong password.")
        st.stop()

    col_top1, col_top2 = st.columns([4, 1])
    with col_top2:
        if st.button("Lock Panel"):
            st.session_state.teacher_unlocked = False
            st.session_state.active_mode = "student"
            st.rerun()

    cfg = st.session_state.test_cfg
    c1, c2 = st.columns(2)
    with c1:
        title = st.text_input("Test Title", value=cfg["title"])
        target_count = st.number_input("Total Questions", min_value=1, max_value=200, value=int(cfg["target_count"]))
    with c2:
        minutes = st.number_input("Time Limit (Minutes)", min_value=1, max_value=240, value=int(cfg["minutes"]))
        chapters = st.text_input("Chapters", value=cfg["chapters"])

    q_text = st.text_area(
        "Questions (JSON array: [{\"q\":\"...\",\"options\":[\"A\",\"B\",\"C\",\"D\"],\"ans\":0}])",
        value=json.dumps(cfg["questions"], indent=2),
        height=240,
    )

    b1, b2 = st.columns(2)
    with b1:
        if st.button("Save & Publish"):
            try:
                parsed = json.loads(q_text.strip())
                if not isinstance(parsed, list) or not parsed:
                    st.error("JSON must be a non-empty list.")
                else:
                    st.session_state.test_cfg = {
                        "title": title.strip() or "Weekly Test (Class 1 to 10)",
                        "chapters": chapters.strip() or "Chapter 1",
                        "minutes": int(minutes),
                        "target_count": int(target_count),
                        "questions": parsed,
                    }
                    st.success(f"Published! Total Questions: {target_count} | Time: {minutes} min")
            except Exception as e:
                st.error(f"Invalid JSON: {e}")
    with b2:
        if st.button("Back to Student Test"):
            st.session_state.active_mode = "student"
            st.rerun()

    st.markdown("### Student Results")
    if st.session_state.results:
        st.dataframe(st.session_state.results, use_container_width=True)
        buf = io.StringIO()
        writer = csv.DictWriter(buf, fieldnames=["name", "cls", "chapters", "score", "pct", "used", "status"])
        writer.writeheader()
        writer.writerows(st.session_state.results)
        st.download_button("Export CSV", buf.getvalue(), "mindset_classes_results.csv", "text/csv")
        if st.button("Clear Results"):
            st.session_state.results = []
            st.rerun()
    else:
        st.info("No results yet.")
    st.stop()

# Student Test View (HTML + Galaxy background)
html_path = Path(__file__).parent / "index.html"
if not html_path.exists():
    st.error("`index.html` repo root mein nahi mili.")
    st.stop()

cfg = st.session_state.test_cfg
active_qs = cfg["questions"][: max(1, int(cfg["target_count"]))]
payload = {
    "title": cfg["title"],
    "chapters": cfg["chapters"],
    "minutes": int(cfg["minutes"]),
    "targetCount": int(cfg["target_count"]),
    "questions": active_qs,
}

html_code = html_path.read_text(encoding="utf-8")
html_code = html_code.replace("__DEMO_MCQS__", json.dumps(active_qs))
html_code = html_code.replace("__Q_OVERRIDE__", str(int(cfg["target_count"])))
html_code = html_code.replace("__OPEN_TEACHER__", "false")

galaxy_path = Path(__file__).parent / "galaxy.jpg"
if galaxy_path.exists():
    b64 = base64.b64encode(galaxy_path.read_bytes()).decode("ascii")
    html_code = html_code.replace('url("galaxy.jpg")', f'url("data:image/jpeg;base64,{b64}")')

inject_script = f"""
<script>
window.addEventListener("DOMContentLoaded", function() {{
  const cfg = {json.dumps(payload)};
  const tEl = document.getElementById("activeTestTitle");
  const qEl = document.getElementById("totalQDisplay");
  const cfgQ = document.getElementById("cfgTargetCount");
  const cfgM = document.getElementById("cfgMinutes");
  if (tEl) tEl.textContent = cfg.title;
  if (qEl) qEl.textContent = String(cfg.targetCount);
  if (cfgQ) cfgQ.value = String(cfg.targetCount);
  if (cfgM) cfgM.value = String(cfg.minutes);
}});
</script>
"""
html_code = html_code.replace("</body>", inject_script + "\n</body>")

components.html(html_code, height=1150, scrolling=True)
