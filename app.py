import base64
import csv
import io
import json
import time
from pathlib import Path
import streamlit as st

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


@st.cache_data(show_spinner=False)
def get_galaxy_base64(path_str: str, mtime: float) -> str:
    return base64.b64encode(Path(path_str).read_bytes()).decode("ascii")


galaxy_path = Path(__file__).parent / "galaxy.jpg"
bg_css = "background-color: #050716;"
if galaxy_path.exists():
    b64 = get_galaxy_base64(str(galaxy_path), galaxy_path.stat().st_mtime)
    bg_css = f"""
        background-image:
          linear-gradient(180deg, rgba(5, 8, 24, 0.42), rgba(5, 8, 24, 0.58)),
          url("data:image/jpeg;base64,{b64}");
        background-size: cover;
        background-position: center;
    """

st.markdown(
    f"""
    <style>
      header[data-testid="stHeader"],
      div[data-testid="stToolbar"],
      div[data-testid="stDecoration"],
      #MainMenu {{
        display: none !important;
        height: 0 !important;
      }}
      .stApp {{
        {bg_css}
        color: #ffffff;
        margin-top: 0 !important;
        padding-top: 0 !important;
      }}
      .block-container {{
        max-width: 780px;
        padding-top: 0.7rem !important;
        padding-bottom: 2rem;
      }}
      .mc-header {{
        background: rgba(12, 18, 46, 0.62);
        border: 1px solid rgba(186, 230, 253, 0.35);
        border-radius: 18px;
        padding: 14px 16px;
        margin-bottom: 12px;
        overflow: hidden;
      }}
      .mc-title {{
        margin: 0;
        font-size: clamp(19px, 5.8vw, 34px);
        line-height: 1.1;
        font-weight: 900;
        text-transform: uppercase;
        white-space: nowrap;
        background: linear-gradient(90deg, #ffffff, #7dd3fc 45%, #e9d5ff 80%, #4ade80);
        -webkit-background-clip: text;
        -webkit-text-fill-color: transparent;
      }}
      .mc-tag {{ margin: 5px 0 2px; color: #facc15; font-weight: 800; font-size: 15px; }}
      .mc-addr {{ margin: 0; color: #e2e8f0; font-size: 13px; }}
      .mc-card {{
        background: rgba(8, 13, 34, 0.62);
        border: 1px solid rgba(186, 230, 253, 0.32);
        border-radius: 18px;
        padding: 16px;
        margin-bottom: 12px;
      }}
      .mc-stat {{
        background: rgba(5, 9, 26, 0.68);
        border: 1px solid rgba(186, 230, 253, 0.28);
        border-radius: 14px;
        padding: 12px 14px;
      }}
      .mc-stat-lbl {{ font-size: 11px; color: #cbd5e1; text-transform: uppercase; }}
      .mc-stat-val {{ font-size: 22px; font-weight: 900; color: #7dd3fc; }}
      div.stButton > button, div.stFormSubmitButton > button {{
        width: 100%; border-radius: 12px; font-weight: 800; padding: 0.65rem 1rem;
      }}
    </style>
    """,
    unsafe_allow_html=True,
)

if "test_cfg" not in st.session_state:
    st.session_state.test_cfg = {
        "title": "Weekly Test (Class 1 to 10)",
        "chapters": "Chapter 1",
        "minutes": 5,
        "target_count": 5,
        "questions": DEMO_MCQS,
    }
if "results" not in st.session_state:
    st.session_state.results = []
if "teacher_unlocked" not in st.session_state:
    st.session_state.teacher_unlocked = False
if "active_tab" not in st.session_state:
    st.session_state.active_tab = "Student Test"
if "test_started" not in st.session_state:
    st.session_state.test_started = False
if "test_deadline" not in st.session_state:
    st.session_state.test_deadline = 0.0
if "student_meta" not in st.session_state:
    st.session_state.student_meta = {"name": "", "cls": "Class 1"}
if "last_result" not in st.session_state:
    st.session_state.last_result = None

st.markdown(
    """
    <div class="mc-header">
      <h1 class="mc-title">Mindset Classes</h1>
      <p class="mc-tag">A revolution of a child mind.</p>
      <p class="mc-addr">Masjid Chowk, Nakhas Road, Hajipur, Vaishali</p>
    </div>
    """,
    unsafe_allow_html=True,
)

selected_tab = st.radio(
    "Mode",
    ["Student Test", "Teacher Panel"],
    index=0 if st.session_state.active_tab == "Student Test" else 1,
    horizontal=True,
    label_visibility="collapsed",
)
st.session_state.active_tab = selected_tab

cfg = st.session_state.test_cfg
active_qs = cfg["questions"][: max(1, int(cfg["target_count"]))]


def finalize_test(answers_map, status_text):
    total = len(active_qs) or 1
    correct = sum(
        1
        for i, item in enumerate(active_qs)
        if answers_map.get(i) is not None and answers_map.get(i) == item["options"][item["ans"]]
    )
    pct = round((correct / total) * 100)
    total_sec = max(1, int(cfg["minutes"])) * 60
    left_sec = max(0, int(st.session_state.test_deadline - time.time()))
    used_sec = min(total_sec, max(1, total_sec - left_sec))
    used_str = f"{used_sec // 60}m {used_sec % 60}s"

    row = {
        "name": st.session_state.student_meta["name"] or "Student",
        "cls": st.session_state.student_meta["cls"],
        "chapters": cfg["chapters"],
        "score": f"{correct}/{total}",
        "pct": f"{pct}%",
        "used": used_str,
        "status": status_text,
    }
    st.session_state.results.insert(0, row)
    st.session_state.last_result = row
    st.session_state.test_started = False


if selected_tab == "Student Test":
    st.markdown(f'<div class="mc-card"><h3 style="margin:0 0 10px;">{cfg["title"]}</h3>', unsafe_allow_html=True)
    c1, c2 = st.columns(2)
    with c1:
        st.markdown(
            f'<div class="mc-stat"><div class="mc-stat-lbl">Total Questions</div><div class="mc-stat-val">{len(active_qs)}</div></div>',
            unsafe_allow_html=True,
        )
    with c2:
        st.markdown(
            '<div class="mc-stat"><div class="mc-stat-lbl">Question Type</div><div class="mc-stat-val">MCQ</div></div>',
            unsafe_allow_html=True,
        )
    st.markdown("</div>", unsafe_allow_html=True)

    if not st.session_state.test_started:
        with st.form("start_form"):
            s_name = st.text_input(
                "Student Name",
                value=st.session_state.student_meta["name"],
                placeholder="Enter student name",
            )
            classes = [f"Class {i}" for i in range(1, 11)]
            s_cls = st.selectbox("Class", classes, index=classes.index(st.session_state.student_meta["cls"]))
            if st.form_submit_button("Start Test"):
                if not s_name.strip():
                    st.error("Please enter student name first.")
                else:
                    st.session_state.student_meta = {"name": s_name.strip(), "cls": s_cls}
                    st.session_state.test_started = True
                    st.session_state.test_deadline = time.time() + max(1, int(cfg["minutes"])) * 60
                    st.session_state.last_result = None
                    st.rerun()

        if st.session_state.last_result:
            r = st.session_state.last_result
            st.success(
                f"Result: {r['name']} ({r['cls']}) — Score: {r['score']} ({r['pct']}) — Time: {r['used']} — {r['status']}"
            )
    else:
        left_sec = max(0, int(st.session_state.test_deadline - time.time()))
        st.info(f"Time Limit: {cfg['minutes']} min | Approx Remaining at Submit: {left_sec // 60:02d}:{left_sec % 60:02d}")

        with st.form("mcq_form"):
            answers = {}
            for idx, item in enumerate(active_qs):
                st.markdown(f"**Q{idx + 1}. {item['q']}**")
                answers[idx] = st.radio(
                    f"Select answer for Q{idx + 1}",
                    item["options"],
                    key=f"q_ans_{idx}",
                    label_visibility="collapsed",
                )
            if st.form_submit_button("Submit Test"):
                status = "Time Over - Auto Submitted" if left_sec <= 0 else "Submitted"
                finalize_test(answers, status)
                st.rerun()

else:
    if not st.session_state.teacher_unlocked:
        with st.form("teacher_lock_form"):
            st.subheader("Teacher Panel Lock")
            pw = st.text_input("Enter Teacher Password", type="password")
            if st.form_submit_button("Unlock Teacher Panel"):
                if pw.strip() == TEACHER_PASS:
                    st.session_state.teacher_unlocked = True
                    st.rerun()
                else:
                    st.error("Wrong password.")
    else:
        top1, top2 = st.columns([4, 1])
        with top1:
            st.subheader("Teacher Panel")
        with top2:
            if st.button("Lock Panel"):
                st.session_state.teacher_unlocked = False
                st.rerun()

        with st.form("teacher_cfg_form"):
            c1, c2 = st.columns(2)
            with c1:
                title = st.text_input("Test Title", value=cfg["title"])
                target_count = st.number_input(
                    "Total Questions", min_value=1, max_value=200, value=int(cfg["target_count"])
                )
            with c2:
                minutes = st.number_input(
                    "Time Limit (Minutes)", min_value=1, max_value=240, value=int(cfg["minutes"])
                )
                chapters = st.text_input("Chapters", value=cfg["chapters"])

            q_json = st.text_area("Questions JSON", value=json.dumps(cfg["questions"], indent=2), height=220)

            if st.form_submit_button("Save & Publish"):
                try:
                    parsed = json.loads(q_json.strip())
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

        st.markdown("### Student Results")
        if st.session_state.results:
            st.table(st.session_state.results)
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
            
