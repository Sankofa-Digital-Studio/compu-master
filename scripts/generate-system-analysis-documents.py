from __future__ import annotations

import html
import re
from pathlib import Path

from docx import Document
from docx.enum.section import WD_SECTION_START
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Inches, Pt, RGBColor


ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "docs" / "system-analysis-and-design-workflow.md"
OUT_DIR = ROOT / "output" / "doc"
DOCX_OUT = OUT_DIR / "System_Analysis_And_Design_Workflow_N5_To_N6.docx"
HTML_OUT = OUT_DIR / "system-analysis-and-design-workflow-n5-to-n6.html"


def iter_blocks(markdown: str):
    lines = markdown.splitlines()
    index = 0
    while index < len(lines):
        line = lines[index].rstrip()
        if not line:
            index += 1
            continue

        if line.startswith("|"):
            table_lines = []
            while index < len(lines) and lines[index].strip().startswith("|"):
                table_lines.append(lines[index].strip())
                index += 1
            yield ("table", table_lines)
            continue

        if line.startswith("- "):
            items = []
            while index < len(lines) and lines[index].strip().startswith("- "):
                items.append(lines[index].strip()[2:])
                index += 1
            yield ("list", items)
            continue

        if line.startswith(">"):
            quotes = []
            while index < len(lines) and lines[index].strip().startswith(">"):
                quotes.append(lines[index].strip().lstrip("> "))
                index += 1
            yield ("quote", " ".join(quotes))
            continue

        yield ("line", line)
        index += 1


def strip_md(text: str) -> str:
    text = re.sub(r"`([^`]+)`", r"\1", text)
    text = re.sub(r"\*\*([^*]+)\*\*", r"\1", text)
    text = re.sub(r"\[([^\]]+)\]\([^)]+\)", r"\1", text)
    return text.replace("  ", " ").strip()


def parse_table(lines: list[str]) -> list[list[str]]:
    rows = []
    for line in lines:
        cells = [strip_md(cell.strip()) for cell in line.strip("|").split("|")]
        if cells and all(re.fullmatch(r":?-{3,}:?", cell.replace(" ", "")) for cell in cells):
            continue
        rows.append(cells)
    return rows


def add_toc(paragraph):
    run = paragraph.add_run()
    fld_begin = OxmlElement("w:fldChar")
    fld_begin.set(qn("w:fldCharType"), "begin")
    instr = OxmlElement("w:instrText")
    instr.set(qn("xml:space"), "preserve")
    instr.text = 'TOC \\o "1-3" \\h \\z \\u'
    fld_sep = OxmlElement("w:fldChar")
    fld_sep.set(qn("w:fldCharType"), "separate")
    fld_text = OxmlElement("w:t")
    fld_text.text = "Right-click and update field to refresh page numbers."
    fld_sep.append(fld_text)
    fld_end = OxmlElement("w:fldChar")
    fld_end.set(qn("w:fldCharType"), "end")
    run._r.append(fld_begin)
    run._r.append(instr)
    run._r.append(fld_sep)
    run._r.append(fld_end)


def set_cell_shading(cell, fill: str):
    tc_pr = cell._tc.get_or_add_tcPr()
    shading = OxmlElement("w:shd")
    shading.set(qn("w:fill"), fill)
    tc_pr.append(shading)


def build_docx(markdown: str):
    doc = Document()
    section = doc.sections[0]
    section.top_margin = Inches(0.65)
    section.bottom_margin = Inches(0.65)
    section.left_margin = Inches(0.65)
    section.right_margin = Inches(0.65)

    styles = doc.styles
    styles["Normal"].font.name = "Aptos"
    styles["Normal"].font.size = Pt(10)
    styles["Heading 1"].font.name = "Aptos Display"
    styles["Heading 1"].font.size = Pt(18)
    styles["Heading 1"].font.color.rgb = RGBColor(31, 78, 121)
    styles["Heading 2"].font.name = "Aptos Display"
    styles["Heading 2"].font.size = Pt(14)
    styles["Heading 2"].font.color.rgb = RGBColor(31, 78, 121)
    styles["Heading 3"].font.name = "Aptos"
    styles["Heading 3"].font.size = Pt(11)
    styles["Heading 3"].font.color.rgb = RGBColor(68, 68, 68)

    first = True
    for kind, value in iter_blocks(markdown):
        if kind == "line":
            line = value
            if line.startswith("# "):
                title = strip_md(line[2:])
                p = doc.add_paragraph()
                p.alignment = WD_ALIGN_PARAGRAPH.CENTER
                run = p.add_run(title)
                run.bold = True
                run.font.size = Pt(20)
                run.font.color.rgb = RGBColor(31, 78, 121)
                doc.add_paragraph("Professional mentor document for Computer Practice N5 to N6 system analysis replication.").alignment = WD_ALIGN_PARAGRAPH.CENTER
                doc.add_section(WD_SECTION_START.NEW_PAGE)
                doc.add_heading("Table of Contents", level=1)
                add_toc(doc.add_paragraph())
                doc.add_section(WD_SECTION_START.NEW_PAGE)
                first = False
            elif line.startswith("### "):
                doc.add_heading(strip_md(line[4:]), level=3)
            elif line.startswith("## "):
                if not first:
                    doc.add_paragraph()
                doc.add_heading(strip_md(line[3:]), level=1)
            elif line.startswith("Date:") or line.startswith("Scope:"):
                p = doc.add_paragraph(strip_md(line))
                p.runs[0].bold = True
            else:
                doc.add_paragraph(strip_md(line))
        elif kind == "list":
            for item in value:
                doc.add_paragraph(strip_md(item), style="List Bullet")
        elif kind == "quote":
            p = doc.add_paragraph(strip_md(value))
            p.style = "Intense Quote"
        elif kind == "table":
            rows = parse_table(value)
            if not rows:
                continue
            table = doc.add_table(rows=len(rows), cols=max(len(row) for row in rows))
            table.style = "Table Grid"
            for r_index, row in enumerate(rows):
                for c_index in range(max(len(row) for row in rows)):
                    cell = table.cell(r_index, c_index)
                    cell.text = row[c_index] if c_index < len(row) else ""
                    for paragraph in cell.paragraphs:
                        for run in paragraph.runs:
                            run.font.size = Pt(8)
                    if r_index == 0:
                        set_cell_shading(cell, "D9EAF7")
                        for paragraph in cell.paragraphs:
                            for run in paragraph.runs:
                                run.bold = True
            doc.add_paragraph()

    footer = doc.sections[0].footer.paragraphs[0]
    footer.text = "Sankofa Computer Master Class - System Analysis And Design - N5 to N6 replication"
    footer.alignment = WD_ALIGN_PARAGRAPH.CENTER
    doc.save(DOCX_OUT)


def markdown_to_html(markdown: str) -> str:
    body = []
    for kind, value in iter_blocks(markdown):
        if kind == "line":
            line = value
            if line.startswith("# "):
                body.append(f"<header><p class='eyebrow'>Sankofa Computer Master Class</p><h1>{html.escape(strip_md(line[2:]))}</h1><p class='lede'>Professional mentor document for Computer Practice N5 to N6 system analysis replication.</p></header>")
            elif line.startswith("### "):
                body.append(f"<h3>{html.escape(strip_md(line[4:]))}</h3>")
            elif line.startswith("## "):
                body.append(f"<h2>{html.escape(strip_md(line[3:]))}</h2>")
            elif line.startswith("Date:") or line.startswith("Scope:"):
                body.append(f"<p class='meta'>{html.escape(strip_md(line))}</p>")
            else:
                body.append(f"<p>{html.escape(strip_md(line))}</p>")
        elif kind == "list":
            body.append("<ul>")
            body.extend(f"<li>{html.escape(strip_md(item))}</li>" for item in value)
            body.append("</ul>")
        elif kind == "quote":
            body.append(f"<blockquote>{html.escape(strip_md(value))}</blockquote>")
        elif kind == "table":
            rows = parse_table(value)
            if rows:
                body.append("<div class='table-wrap'><table>")
                body.append("<thead><tr>" + "".join(f"<th>{html.escape(cell)}</th>" for cell in rows[0]) + "</tr></thead>")
                body.append("<tbody>")
                for row in rows[1:]:
                    body.append("<tr>" + "".join(f"<td>{html.escape(cell)}</td>" for cell in row) + "</tr>")
                body.append("</tbody></table></div>")

    return """<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>System Analysis And Design Workflow - N5 To N6</title>
  <style>
    :root { --ink:#15202b; --muted:#5c6670; --line:#d8e1e8; --blue:#1f4e79; --green:#1f6f54; --paper:#ffffff; --wash:#f5f8fb; }
    * { box-sizing:border-box; }
    body { margin:0; font-family:Arial, Helvetica, sans-serif; color:var(--ink); background:var(--wash); line-height:1.55; }
    main { width:min(1120px, calc(100% - 28px)); margin:0 auto; padding:24px 0 48px; }
    header { background:linear-gradient(135deg, #173d5f, #1f6f54); color:white; padding:32px; border-radius:8px; margin-bottom:22px; }
    .eyebrow { text-transform:uppercase; letter-spacing:.08em; font-size:.78rem; opacity:.88; margin:0 0 8px; }
    h1 { margin:0; font-size:clamp(1.9rem, 5vw, 3.3rem); line-height:1.05; max-width:900px; }
    .lede { max-width:760px; font-size:1.08rem; margin:14px 0 0; color:#edf6ff; }
    h2, h3 { color:var(--blue); line-height:1.2; margin:28px 0 10px; }
    h2 { font-size:1.45rem; border-top:1px solid var(--line); padding-top:20px; }
    h3 { font-size:1.08rem; }
    p, li { font-size:1rem; }
    .meta { color:var(--muted); font-weight:700; }
    blockquote { border-left:4px solid var(--green); margin:16px 0; padding:10px 16px; background:white; }
    .table-wrap { overflow-x:auto; margin:14px 0 24px; border:1px solid var(--line); border-radius:8px; background:white; }
    table { border-collapse:collapse; width:100%; min-width:720px; }
    th, td { padding:10px 12px; border-bottom:1px solid var(--line); vertical-align:top; text-align:left; }
    th { background:#d9eaf7; color:#163850; }
    ul { padding-left:22px; }
    @media (max-width:640px) {
      main { width:min(100% - 18px, 1120px); padding-top:10px; }
      header { padding:22px; border-radius:6px; }
      p, li { font-size:.96rem; }
      th, td { padding:9px; }
    }
    @media print {
      body { background:white; }
      main { width:100%; padding:0; }
      header { border-radius:0; }
      .table-wrap { overflow:visible; }
    }
  </style>
</head>
<body><main>
""" + "\n".join(body) + """
</main></body>
</html>
"""


def main():
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    markdown = SOURCE.read_text(encoding="utf-8")
    build_docx(markdown)
    HTML_OUT.write_text(markdown_to_html(markdown), encoding="utf-8")
    print(f"Generated {DOCX_OUT}")
    print(f"Generated {HTML_OUT}")


if __name__ == "__main__":
    main()
