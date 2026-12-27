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
if not html_path.exists():
    st.error("`index.html` repo root mein nahi mili. Kripya `index.html` upload karein.")
    st.stop()

html_code = html_path.read_text(encoding="utf-8")
html_code = (
    html_code
    .replace("__DEMO_MCQS__", json.dumps(DEMO_MCQS))
    .replace("__Q_OVERRIDE__", str(int(q_override)))
    .replace("__OPEN_TEACHER__", "true" if open_teacher else "false")
)

components.html(html_code, height=1150, scrolling=True)

