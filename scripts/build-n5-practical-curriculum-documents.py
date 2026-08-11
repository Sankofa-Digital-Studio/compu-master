from __future__ import annotations

import html
import json
from pathlib import Path

from docx import Document
from docx.enum.section import WD_ORIENT
from docx.enum.table import WD_TABLE_ALIGNMENT, WD_CELL_VERTICAL_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.shared import Inches, Pt, RGBColor

ROOT = Path(__file__).resolve().parents[1]
DATA_PATH = ROOT / "src" / "data" / "n5PracticalCurriculum.json"
LOGO_PATH = ROOT / "public" / "sankofa" / "sankofa-tech-wide.png"
MD_PATH = ROOT / "docs" / "sankofa-n5-practical-curriculum-pathway.md"
DOCX_PATH = ROOT / "docs" / "Sankofa_N5_Practical_Curriculum_Pathway.docx"
HTML_PATH = ROOT / "public" / "nated5" / "sankofa-n5-practical-curriculum-pathway.html"


def load_data() -> dict:
    return json.loads(DATA_PATH.read_text(encoding="utf-8"))


def pretty(value: str) -> str:
    return value.replace("_", " ").title()


def write_markdown(data: dict) -> None:
    MD_PATH.parent.mkdir(parents=True, exist_ok=True)
    lines: list[str] = []
    lines.append(f"# {data['title']}")
    lines.append("")
    lines.append("**Ownership:** Sankofa Digital / MTBS Learning System")
    lines.append(f"**Planning window:** {data['examWindow']['label']}")
    lines.append(f"**Verification risk:** {(data['examWindow'].get('dateStatus') or data['examWindow'].get('note') or data['examWindow'].get('status', 'date verification required'))}")
    lines.append("")
    lines.append("## Operating Principle")
    lines.append("")
    lines.append(data["corePrinciple"])
    lines.append("")
    lines.append("## Assessment Model")
    lines.append("")
    lines.append("| Task | Raw total | Weight | Purpose |")
    lines.append("|---|---:|---:|---|")
    for item in data["assessmentModel"]:
        lines.append(f"| {item.get('label', item.get('title', item.get('code', 'Assessment')))} | {item['rawTotal']} | {item.get('weight', item.get('weightPercent', 0))}% | {item.get('purpose', 'Internal assessment milestone')} |")
    lines.append(f"| Qualification threshold | - | {data['qualificationThresholdPercent']}% | DHET internal task threshold before external exam entry |")
    lines.append("")
    lines.append("## Proof Task Types")
    lines.append("")
    for item in data["proofTaskTypes"]:
        if isinstance(item, str):
            lines.append(f"- **{pretty(item)}**: Captures learner evidence for {item.replace('_', ' ')}.")
        else:
            lines.append(f"- **{item.get('label', item.get('title', item.get('code', 'Proof task')))}**: {item.get('description', '')}")
    lines.append("")
    lines.append("## 8-10 Week Functional Teaching Pathway")
    lines.append("")
    for week in data["weeks"]:
        optional = " (optional bridge/intervention)" if week.get("optional") else ""
        lines.append(f"### Week {week['week']}: {week['theme']}{optional}")
        lines.append("")
        lines.append("| Class | Focus | Target skill | Reasoning demanded | Proof task | LMS extension | Remediation | N6 transfer |")
        lines.append("|---:|---|---|---|---|---|---|---|")
        for s in week["sessions"]:
            lines.append(
                f"| {s['classNo']} | {s.get('classFocus', s.get('focus', 'Class focus'))} | {s['targetSkill']} | {s['reasoningRequirement']} | {s['proofTask']} | {s['lmsExtensionTask']} | {s['remediationRule']} | {s['n6TransferLink']} |"
            )
        lines.append("")
    lines.append("## Milestones, Evidence, and Acceptance Criteria")
    lines.append("")
    lines.append("| Milestone | Acceptance criteria | Evidence |")
    lines.append("|---|---|---|")
    for m in data["milestones"]:
        lines.append(f"| {m.get('label', m.get('title', m.get('code', 'Milestone')))} | {m['acceptance']} | {m['evidence']} |")
    lines.append("")
    lines.append("## Quality Checks")
    lines.append("")
    for qc in data["qualityChecks"]:
        lines.append(f"- {qc}")
    lines.append("")
    lines.append("## Definition of Done")
    lines.append("")
    for dod in data["definitionOfDone"]:
        lines.append(f"- {dod}")
    lines.append("")
    MD_PATH.write_text("\n".join(lines), encoding="utf-8")


def write_html(data: dict) -> None:
    HTML_PATH.parent.mkdir(parents=True, exist_ok=True)
    rows = []
    for week in data["weeks"]:
        for s in week["sessions"]:
            rows.append(
                "<tr>"
                f"<td>W{week['week']} C{s['classNo']}</td>"
                f"<td>{html.escape(week['theme'])}</td>"
                f"<td>{html.escape(s.get('classFocus', s.get('focus', 'Class focus')))}</td>"
                f"<td>{html.escape(s['targetSkill'])}</td>"
                f"<td>{html.escape(s['reasoningRequirement'])}</td>"
                f"<td>{html.escape(s['proofTask'])}</td>"
                f"<td>{html.escape(s['lmsExtensionTask'])}</td>"
                f"<td>{html.escape(s['remediationRule'])}</td>"
                "</tr>"
            )
    proof_cards = "".join(
        f"<article><h3>{html.escape(pretty(p) if isinstance(p, str) else p.get('label', p.get('code', 'Proof task')))}</h3><p>{html.escape(p if isinstance(p, str) else p.get('description', ''))}</p></article>"
        for p in data["proofTaskTypes"]
    )
    milestone_rows = "".join(
        f"<tr><td>{html.escape(m.get('label', m.get('title', m.get('code', 'Milestone'))))}</td><td>{html.escape(m['acceptance'])}</td><td>{html.escape(m['evidence'])}</td></tr>"
        for m in data["milestones"]
    )
    html_doc = f"""<!doctype html>
<html lang=\"en\">
<head>
  <meta charset=\"utf-8\" />
  <meta name=\"viewport\" content=\"width=device-width, initial-scale=1\" />
  <title>{html.escape(data['title'])}</title>
  <style>
    :root {{ --ink:#172033; --muted:#5b6475; --gold:#b88a2b; --green:#194d3a; --paper:#fffdf7; --line:#e8dcc3; }}
    * {{ box-sizing:border-box; }}
    body {{ margin:0; font-family:Inter, Arial, sans-serif; color:var(--ink); background:#f6f1e7; line-height:1.5; }}
    header {{ background:linear-gradient(135deg,#10261d,#2d624a); color:white; padding:28px clamp(18px,4vw,56px); }}
    header img {{ max-width:240px; width:55vw; height:auto; display:block; margin-bottom:18px; }}
    main {{ max-width:1180px; margin:auto; padding:24px clamp(14px,3vw,36px) 48px; }}
    section {{ background:var(--paper); border:1px solid var(--line); border-radius:18px; padding:20px; margin:18px 0; box-shadow:0 10px 24px rgba(23,32,51,.07); }}
    h1 {{ font-size:clamp(1.8rem,5vw,3.2rem); margin:.2rem 0; }}
    h2 {{ color:var(--green); margin-top:0; }}
    .meta, .grid {{ display:grid; grid-template-columns:repeat(auto-fit,minmax(210px,1fr)); gap:12px; }}
    .pill, article {{ background:white; border:1px solid var(--line); border-radius:14px; padding:12px; }}
    .pill strong {{ display:block; color:var(--gold); text-transform:uppercase; font-size:.75rem; letter-spacing:.08em; }}
    .cards {{ display:grid; grid-template-columns:repeat(auto-fit,minmax(220px,1fr)); gap:12px; }}
    table {{ width:100%; border-collapse:collapse; min-width:980px; background:white; }}
    th,td {{ border:1px solid #e5decf; padding:10px; vertical-align:top; font-size:.92rem; }}
    th {{ background:#efe5d1; color:#10261d; text-align:left; }}
    .table-wrap {{ overflow-x:auto; border-radius:12px; border:1px solid var(--line); }}
    footer {{ color:var(--muted); text-align:center; padding:24px; }}
    @media (max-width:680px) {{ section {{ padding:15px; border-radius:14px; }} th,td {{ font-size:.84rem; }} }}
  </style>
</head>
<body>
  <header>
    <img src=\"/sankofa/sankofa-tech-wide.png\" alt=\"Sankofa Digital logo\" />
    <p>Sankofa Digital / MTBS Learning System</p>
    <h1>{html.escape(data['title'])}</h1>
    <p>{html.escape(data['corePrinciple'])}</p>
  </header>
  <main>
    <section><h2>Planning Frame</h2><div class=\"meta\">
      <div class=\"pill\"><strong>Window</strong>{html.escape(data['examWindow']['label'])}</div>
      <div class=\"pill\"><strong>Date status</strong>{html.escape((data['examWindow'].get('dateStatus') or data['examWindow'].get('note') or data['examWindow'].get('status', 'date verification required')))}</div>
      <div class=\"pill\"><strong>Class model</strong>{data['classModel']['classesPerWeek']} x {data['classModel']['minutesPerClass']} minutes per week</div>
      <div class=\"pill\"><strong>Threshold</strong>{data['qualificationThresholdPercent']}% across internal tasks</div>
    </div></section>
    <section><h2>Proof-of-Concept Task Types</h2><div class=\"cards\">{proof_cards}</div></section>
    <section><h2>Week-by-Week Functional Curriculum</h2><div class=\"table-wrap\"><table><thead><tr><th>Class</th><th>Theme</th><th>Focus</th><th>Skill</th><th>Reasoning</th><th>Proof</th><th>LMS extension</th><th>Remediation</th></tr></thead><tbody>{''.join(rows)}</tbody></table></div></section>
    <section><h2>Milestones and Evidence</h2><div class=\"table-wrap\"><table><thead><tr><th>Milestone</th><th>Acceptance</th><th>Evidence</th></tr></thead><tbody>{milestone_rows}</tbody></table></div></section>
  </main>
  <footer>Owned by Sankofa Digital. Built for N5 skill transfer, metacognitive accuracy, marks improvement, and N6 readiness.</footer>
</body>
</html>"""
    HTML_PATH.write_text(html_doc, encoding="utf-8")


def set_cell_text(cell, text: str, bold=False):
    cell.text = ""
    p = cell.paragraphs[0]
    run = p.add_run(text)
    run.bold = bold
    run.font.size = Pt(8.5)
    cell.vertical_alignment = WD_CELL_VERTICAL_ALIGNMENT.CENTER


def write_docx(data: dict) -> None:
    DOCX_PATH.parent.mkdir(parents=True, exist_ok=True)
    doc = Document()
    section = doc.sections[0]
    section.page_width = Inches(8.5)
    section.page_height = Inches(11)
    section.top_margin = Inches(1)
    section.bottom_margin = Inches(1)
    section.left_margin = Inches(1)
    section.right_margin = Inches(1)
    section.header_distance = Inches(0.492)
    section.footer_distance = Inches(0.492)

    styles = doc.styles
    normal = styles["Normal"]
    normal.font.name = "Calibri"
    normal.font.size = Pt(11)
    normal.paragraph_format.space_after = Pt(6)
    normal.paragraph_format.line_spacing = 1.25
    for name, size, color in [("Heading 1", 16, "2E74B5"), ("Heading 2", 13, "2E74B5"), ("Heading 3", 12, "1F4D78")]:
        st = styles[name]
        st.font.name = "Calibri"
        st.font.size = Pt(size)
        st.font.color.rgb = RGBColor.from_string(color)
        st.paragraph_format.space_before = Pt(14 if name == "Heading 2" else 18 if name == "Heading 1" else 10)
        st.paragraph_format.space_after = Pt(7 if name == "Heading 2" else 10 if name == "Heading 1" else 5)

    if LOGO_PATH.exists():
        p = doc.add_paragraph()
        p.alignment = WD_ALIGN_PARAGRAPH.LEFT
        p.add_run().add_picture(str(LOGO_PATH), width=Inches(2.4))
    title = doc.add_paragraph()
    tr = title.add_run(data["title"])
    tr.bold = True
    tr.font.size = Pt(22)
    tr.font.color.rgb = RGBColor.from_string("194D3A")
    doc.add_paragraph("Sankofa Digital / MTBS Learning System | Internal curriculum and LMS integration handoff")
    doc.add_paragraph(f"Planning window: {data['examWindow']['label']} | Date status: {(data['examWindow'].get('dateStatus') or data['examWindow'].get('note') or data['examWindow'].get('status', 'date verification required'))}")

    doc.add_heading("1. Operating Principle", level=1)
    doc.add_paragraph(data["corePrinciple"])

    doc.add_heading("2. Assessment Model", level=1)
    t = doc.add_table(rows=1, cols=4)
    t.alignment = WD_TABLE_ALIGNMENT.LEFT
    t.style = "Table Grid"
    for i, h in enumerate(["Task", "Raw total", "Weight", "Purpose"]):
        set_cell_text(t.rows[0].cells[i], h, True)
    for item in data["assessmentModel"]:
        row = t.add_row().cells
        for i, value in enumerate([item.get("label", item.get("title", item.get("code", "Assessment"))), str(item["rawTotal"]), f"{item.get('weight', item.get('weightPercent', 0))}%", item.get("purpose", "Internal assessment milestone")]):
            set_cell_text(row[i], value)
    row = t.add_row().cells
    for i, value in enumerate(["Qualification threshold", "-", f"{data['qualificationThresholdPercent']}%", "DHET internal task threshold before external exam entry"]):
        set_cell_text(row[i], value)

    doc.add_heading("3. Proof-of-Concept Task Types", level=1)
    for proof in data["proofTaskTypes"]:
        p = doc.add_paragraph(style="List Bullet")
        p.add_run((pretty(proof) if isinstance(proof, str) else proof.get("label", proof.get("title", proof.get("code", "Proof task")))) + ": ").bold = True
        p.add_run((proof if isinstance(proof, str) else proof.get("description", "")))

    doc.add_heading("4. Functional 8-10 Week Teaching Pathway", level=1)
    for week in data["weeks"]:
        doc.add_heading(f"Week {week['week']}: {week['theme']}", level=2)
        if week.get("optional"):
            doc.add_paragraph("Optional bridge/intervention week.")
        table = doc.add_table(rows=1, cols=6)
        table.alignment = WD_TABLE_ALIGNMENT.LEFT
        table.style = "Table Grid"
        headers = ["Class", "Focus", "Target skill", "Reasoning", "Proof", "LMS/remediation"]
        for i, h in enumerate(headers):
            set_cell_text(table.rows[0].cells[i], h, True)
        for s in week["sessions"]:
            row = table.add_row().cells
            values = [
                str(s["classNo"]),
                s.get("classFocus", s.get("focus", "Class focus")),
                s["targetSkill"],
                s["reasoningRequirement"],
                s["proofTask"],
                f"{s['lmsExtensionTask']} Remediation: {s['remediationRule']} N6: {s['n6TransferLink']}",
            ]
            for i, value in enumerate(values):
                set_cell_text(row[i], value)

    doc.add_heading("5. Milestones, Acceptance Criteria, and Evidence", level=1)
    mt = doc.add_table(rows=1, cols=3)
    mt.style = "Table Grid"
    for i, h in enumerate(["Milestone", "Acceptance criteria", "Evidence"]):
        set_cell_text(mt.rows[0].cells[i], h, True)
    for m in data["milestones"]:
        row = mt.add_row().cells
        for i, value in enumerate([m.get("label", m.get("title", m.get("code", "Milestone"))), m["acceptance"], m["evidence"]]):
            set_cell_text(row[i], value)

    doc.add_heading("6. Quality Checks and Definition of Done", level=1)
    doc.add_heading("Quality checks", level=2)
    for qc in data["qualityChecks"]:
        doc.add_paragraph(qc, style="List Bullet")
    doc.add_heading("Definition of done", level=2)
    for dod in data["definitionOfDone"]:
        doc.add_paragraph(dod, style="List Bullet")

    footer = section.footer.paragraphs[0]
    footer.text = "Sankofa Digital / MTBS Learning System - N5 Practical Curriculum Pathway"
    footer.alignment = WD_ALIGN_PARAGRAPH.CENTER
    doc.core_properties.title = data["title"]
    doc.core_properties.author = "Sankofa Digital"
    doc.save(DOCX_PATH)


def main() -> None:
    data = load_data()
    write_markdown(data)
    write_html(data)
    write_docx(data)
    print(f"wrote {MD_PATH}")
    print(f"wrote {HTML_PATH}")
    print(f"wrote {DOCX_PATH}")


if __name__ == "__main__":
    main()