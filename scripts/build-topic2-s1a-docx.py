from pathlib import Path

from docx import Document
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT, WD_CELL_VERTICAL_ALIGNMENT
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Inches, Pt, RGBColor


OUT = Path("docs/Topic_2_Section_1A_Lecturer_Pack.docx")


def set_cell_shading(cell, fill):
    tc_pr = cell._tc.get_or_add_tcPr()
    shd = OxmlElement("w:shd")
    shd.set(qn("w:fill"), fill)
    tc_pr.append(shd)


def set_cell_margins(cell, top=100, start=120, bottom=100, end=120):
    tc = cell._tc
    tc_pr = tc.get_or_add_tcPr()
    tc_mar = tc_pr.first_child_found_in("w:tcMar")
    if tc_mar is None:
        tc_mar = OxmlElement("w:tcMar")
        tc_pr.append(tc_mar)
    for m, v in (("top", top), ("start", start), ("bottom", bottom), ("end", end)):
        node = tc_mar.find(qn(f"w:{m}"))
        if node is None:
            node = OxmlElement(f"w:{m}")
            tc_mar.append(node)
        node.set(qn("w:w"), str(v))
        node.set(qn("w:type"), "dxa")


def style_table(table):
    table.alignment = WD_TABLE_ALIGNMENT.LEFT
    table.style = "Table Grid"
    for row_index, row in enumerate(table.rows):
        for cell in row.cells:
            cell.vertical_alignment = WD_CELL_VERTICAL_ALIGNMENT.CENTER
            set_cell_margins(cell)
            for paragraph in cell.paragraphs:
                for run in paragraph.runs:
                    run.font.name = "Arial"
                    run.font.size = Pt(10)
            if row_index == 0:
                set_cell_shading(cell, "E6FFFB")
                for paragraph in cell.paragraphs:
                    for run in paragraph.runs:
                        run.bold = True
                        run.font.color.rgb = RGBColor(15, 82, 76)


def add_heading(doc, text, level):
    paragraph = doc.add_heading(text, level=level)
    paragraph.paragraph_format.keep_with_next = True
    return paragraph


def add_bullets(doc, items):
    for item in items:
        paragraph = doc.add_paragraph(style="List Bullet")
        paragraph.paragraph_format.space_after = Pt(6)
        paragraph.add_run(item)


def add_table(doc, headers, rows):
    table = doc.add_table(rows=1, cols=len(headers))
    hdr = table.rows[0].cells
    for index, header in enumerate(headers):
        hdr[index].text = header
    for row in rows:
        cells = table.add_row().cells
        for index, value in enumerate(row):
            cells[index].text = str(value)
    style_table(table)
    doc.add_paragraph()
    return table


def build():
    doc = Document()
    section = doc.sections[0]
    section.top_margin = Inches(0.8)
    section.bottom_margin = Inches(0.8)
    section.left_margin = Inches(0.85)
    section.right_margin = Inches(0.85)

    styles = doc.styles
    styles["Normal"].font.name = "Arial"
    styles["Normal"].font.size = Pt(11)
    styles["Title"].font.name = "Arial"
    styles["Title"].font.size = Pt(22)
    styles["Title"].font.bold = True
    for name in ["Heading 1", "Heading 2", "Heading 3"]:
        styles[name].font.name = "Arial"
        styles[name].font.color.rgb = RGBColor(23, 32, 51)

    header = section.header.paragraphs[0]
    header.text = "Computer Practice N5 | Topic 2 Section 1A"
    header.runs[0].font.name = "Arial"
    header.runs[0].font.size = Pt(9)
    header.runs[0].font.color.rgb = RGBColor(93, 103, 122)

    footer = section.footer.paragraphs[0]
    footer.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    footer.text = "Lecturer pack"
    footer.runs[0].font.name = "Arial"
    footer.runs[0].font.size = Pt(9)
    footer.runs[0].font.color.rgb = RGBColor(93, 103, 122)

    title = doc.add_paragraph(style="Title")
    title.add_run("Topic 2 Section 1A Lecturer Pack")
    subtitle = doc.add_paragraph()
    subtitle.add_run("Network classification CBT flow, marking map, and leak-based learning paths").italic = True

    meta = add_table(
        doc,
        ["Field", "Value"],
        [
            ["Subject", "Computer Practice N5"],
            ["Live gate", "gate-01b - Topic 2 Network Classification Gate"],
            ["Student path", "Guided recovery -> Supported application -> Independent exam proof"],
            ["IED note", "Not used for N5; reserve IED for NSC/CAT paths."],
        ],
    )
    meta.columns[0].width = Inches(1.8)
    meta.columns[1].width = Inches(5.7)

    add_heading(doc, "Table of Contents", 1)
    toc_items = [
        "1. Teaching Purpose",
        "2. Three-Pass Analysis",
        "3. CBT and Psychological Frameworks",
        "4. Marking and Leak Identifier",
        "5. Custom Learning Paths",
        "6. Lecturer Script",
    ]
    add_bullets(doc, toc_items)

    add_heading(doc, "1. Teaching Purpose", 1)
    doc.add_paragraph(
        "This pack supports the Topic 2 Section 1A live assessment flow. Students classify LAN, MAN, WAN, and Internet-as-WAN scenarios by reading coverage clues before choosing an answer."
    )
    doc.add_paragraph(
        "The gate is deliberately narrow. It tests whether the learner can convert a scenario clue into a network type under a fixed timer, then use the result to expose a precise learning leak."
    )

    add_heading(doc, "2. Three-Pass Analysis", 1)
    add_table(
        doc,
        ["Pass", "Strength", "Weakness found", "Correction"],
        [
            [
                "Pass 1: Concept",
                "Local, city, wide-area is easy to remember.",
                "Students may count computers instead of reading coverage.",
                "Make the place or distance clue mandatory.",
            ],
            [
                "Pass 2: Scenario",
                "Students follow a repeatable decision routine.",
                "MAN and WAN confusion can remain.",
                "Teach that location of branches decides the answer.",
            ],
            [
                "Pass 3: Exam answer",
                "Students justify the classification.",
                "Acronym-only answers are removed.",
                "Use: It is a ___ because the scenario covers ___.",
            ],
        ],
    )

    add_heading(doc, "3. CBT and Psychological Frameworks", 1)
    add_table(
        doc,
        ["Framework", "Lecturer action", "Student behaviour"],
        [
            ["Retrieval practice", "Ask for LAN/MAN/WAN definitions without notes.", "Recall improves under time pressure."],
            ["Cognitive load control", "Use only local, city, and wide-area first.", "The classification decision stays manageable."],
            ["Error-based learning", "Treat wrong answers as leak signals.", "Students know what to repair."],
            ["Metacognition", "Require the reason after the choice.", "Students monitor clue-reading quality."],
        ],
    )

    add_heading(doc, "4. Marking and Leak Identifier", 1)
    add_table(
        doc,
        ["Question", "Marks", "Leak if wrong", "Marker focus"],
        [
            ["g1bq1", 4, "THEORY_RECALL", "LAN from local area."],
            ["g1bq2", 4, "INSTRUCTION_CONTROL", "MAN from city or metro clue."],
            ["g1bq3", 4, "THEORY_RECALL", "WAN from wide-area clue."],
            ["g1bq4", 6, "INSTRUCTION_CONTROL", "Type plus coverage justification."],
            ["g1bq5", 4, "THEORY_RECALL", "Internet as global WAN context."],
            ["g1bq6", 4, "INSTRUCTION_CONTROL", "Single building means LAN."],
            ["g1bq7", 4, "TIME_DISCIPLINE", "Read coverage words first."],
        ],
    )

    add_heading(doc, "5. Custom Learning Paths", 1)
    add_table(
        doc,
        ["Dominant leak", "Recovery path"],
        [
            ["THEORY_RECALL", "Rebuild the classification map, then complete five oral recall prompts."],
            ["INSTRUCTION_CONTROL", "Highlight coverage clues and write the one-sentence reason before retry."],
            ["TIME_DISCIPLINE", "Use a 20-second read-plan-check routine on three short scenarios."],
        ],
    )

    add_heading(doc, "6. Lecturer Script", 1)
    doc.add_paragraph(
        "This gate is not asking whether you can repeat acronyms. It is asking whether you can read a scenario like an exam candidate. First find the coverage clue. Then choose LAN, MAN, WAN, or Internet. Then check that your reason matches the clue."
    )
    doc.add_paragraph(
        "Release gate-01b only after gate-01 is complete, unless a deliberate lecturer force release is recorded. If the learner scores below 50%, hold Topic 2 Section 2A and assign the dominant leak path."
    )

    OUT.parent.mkdir(parents=True, exist_ok=True)
    doc.save(OUT)


if __name__ == "__main__":
    build()
    print(OUT)
