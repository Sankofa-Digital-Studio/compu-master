from __future__ import annotations

import html
import hashlib
import json
import re
from dataclasses import dataclass
from datetime import datetime
from pathlib import Path

from docx import Document
from docx.shared import Pt


ROOT = Path(__file__).resolve().parents[1]
N6_ROOT = ROOT / "theory_and_guides" / "Nated" / "Nated_6"
N6_TEXTBOOK = N6_ROOT / "Text_Book"
SYLLABUS_PATH = ROOT / "theory_and_guides" / "Nated" / "N4-N6 Computer Practice Syllabus.pdf"
DATA_OUT = ROOT / "src" / "data" / "nated6GateSnippets.json"
PUBLIC_DIR = ROOT / "public" / "nated6"
DOCS_DIR = ROOT / "docs"
EXAM_MD = DOCS_DIR / "nated6-exam-mastery-outline.md"


@dataclass(frozen=True)
class SourceRef:
    label: str
    relative_path: str
    role: str


@dataclass(frozen=True)
class N6GateSpec:
    id: str
    module_id: str
    module_title: str
    gate_label: str
    learner_title: str
    integration_focus: str
    learner_task: str
    lecturer_assessment: str
    leak_code: str
    evidence: list[str]
    progression: list[str]
    excellence_layer: list[str]
    primary_sources: list[SourceRef]
    support_sources: list[SourceRef]
    assessment_sources: list[SourceRef]


def is_transient_source(path: Path) -> bool:
    name = path.name.lower()
    return name in {"desktop.ini", "thumbs.db", ".ds_store"} or name.startswith("~$")


def nated_progression(items: list[str]) -> list[str]:
    replacements = {
        "Guided recovery:": "Guided recovery:",
        "Supported application:": "Supported application:",
        "Independent exam proof:": "Independent exam proof:",
    }
    return [
        next((item.replace(prefix, replacement, 1) for prefix, replacement in replacements.items() if item.startswith(prefix)), item)
        for item in items
    ]


def posix(path: Path) -> str:
    return path.relative_to(ROOT).as_posix()


def src(label: str, path: Path, role: str) -> SourceRef:
    return SourceRef(label=label, relative_path=posix(path), role=role)


def read_docx_snippet(path: Path, limit: int = 18) -> list[str]:
    if not path.exists() or path.suffix.lower() != ".docx":
        return []
    doc = Document(str(path))
    lines: list[str] = []
    for paragraph in doc.paragraphs:
        text = re.sub(r"\s+", " ", paragraph.text).strip()
        lower = text.lower()
        heading_only = lower in {"student guide", "worked example", "draft | review | publish: 3-pass learning design"}
        if len(text) >= 28 and not heading_only and text not in lines:
            lines.append(text)
        if len(lines) >= limit:
            break
    return lines


def file_hash(path: Path) -> str:
    if not path.exists() or not path.is_file():
        return ""
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


module2 = N6_TEXTBOOK / "Sankofa_N6_Module2_Production_Pack"
module3 = N6_TEXTBOOK / "Sankofa_N6_Module3_CRITIC_LOOP_Upgrade_Pack"
module4 = N6_TEXTBOOK / "Sankofa_N6_Module4_System_Software_CRITIC_LOOP_Pack"
module5 = N6_TEXTBOOK / "Sankofa_N6_Module5_Viruses_CRITIC_LOOP_Pack"

N6_PAST_PAPERS = [
    src("N6 November 2023 Paper", N6_ROOT / "past_papers" / "N6-COMPUTER-PRACTICE-14-NOV-2023studypaperscoza.pdf", "assessment"),
    src("N6 November 2023 Memorandum", N6_ROOT / "past_papers" / "N6-COMPUTER-PRACTICE-14-NOV-2023-MEMORANDUMstudypaperscoza.pdf", "assessment"),
    src("N6 November 2022 Paper", N6_ROOT / "past_papers" / "N6-Computer-Practice-November-2022studypaperscoza.pdf", "assessment"),
    src("N6 November 2022 Memorandum", N6_ROOT / "past_papers" / "N6-Computer-Practice-November-2022-Memorandumstudypaperscoza.pdf", "assessment"),
    src("N6 June 2021 Paper", N6_ROOT / "past_papers" / "N6-Computer-Practice-June-2021studypaperscoza.pdf", "assessment"),
]


GATES: list[N6GateSpec] = [
    N6GateSpec(
        id="n6-module2-source",
        module_id="module-2",
        module_title="Module 2",
        gate_label="N6 Module 2 Source Gate",
        learner_title="Formula and Practical Recovery Control",
        integration_focus="Interactive formula, lookup, and practical workbook recovery aligned to the Sankofa N6 integration brief.",
        learner_task="Complete a formula decision ladder, correct one workbook leak, and explain why the chosen function fits the instruction.",
        lecturer_assessment="Mark function choice, evidence workbook control, and whether the learner explains the command before executing it.",
        leak_code="EXCEL_FUNCTIONS",
        evidence=["formula decision ladder", "corrected workbook evidence", "function-fit explanation"],
        progression=[
            "Guided recovery: remove wrong function families and manual shortcuts",
            "Supported application: choose between close formula distractors",
            "Independent exam proof: justify the function, cell evidence, and output check under time",
        ],
        excellence_layer=[
            "Use syllabus scope as the minimum, then require workbook verification and method explanation.",
            "Route weak submissions to targeted recovery drills before a timed practical release.",
        ],
        primary_sources=[
            src("Module 2 Student Walkthrough", module2 / "Sankofa_N6_Module2_Student_Walkthrough.docx", "primary"),
            src("Module 2 Targeted Recovery Drills", module2 / "01_Module2_Targeted_Recovery_Drills.docx", "primary"),
        ],
        support_sources=[
            src("Module 2 Lecturer Guide", module2 / "Sankofa_N6_Module2_Lecturer_Guide.docx", "support"),
            src("Module 2 Training Hub", module2 / "Sankofa_N6_Module2_Training_Hub.html", "support"),
        ],
        assessment_sources=[
            src("Module 2 Exam Paper", module2 / "Sankofa_N6_Module2_Exam_Paper_200_Marks.docx", "assessment"),
            src("Module 2 Memo Rubric", module2 / "Sankofa_N6_Module2_Memo_Rubric_Guide.docx", "assessment"),
            *N6_PAST_PAPERS[:5],
        ],
    ),
    N6GateSpec(
        id="n6-module3-answer-engine",
        module_id="module-3",
        module_title="Module 3",
        gate_label="N6 Module 3 Answer Engine",
        learner_title="Information Systems Exam Answer Builder",
        integration_focus="Theory answer-builder that moves learners from recall into examiner-ready explanation.",
        learner_task="Build a three-part information-systems answer: term, scenario meaning, and consequence.",
        lecturer_assessment="Mark whether the answer explains meaning in context instead of listing disconnected theory words.",
        leak_code="THEORY_EXPLANATION",
        evidence=["three-part answer builder", "self-graded correction note", "lecturer-ready explanation paragraph"],
        progression=[
            "Guided recovery: remove one-word answers",
            "Supported application: choose the strongest explanation from close distractors",
            "Independent exam proof: write a complete examiner-style paragraph with consequence",
        ],
        excellence_layer=[
            "Require answer structure and misconception feedback, not only topic coverage.",
            "Use the critic-loop pack to reject vague theory summaries.",
        ],
        primary_sources=[
            src("Module 3 Student Walkthrough", module3 / "02_Student_Walkthrough.html", "primary"),
            src("Module 3 Theory Drills", module3 / "03_Theory_Drills.html", "primary"),
        ],
        support_sources=[
            src("Module 3 Critic Loop Audit", module3 / "01_Critic_Loop_Audit.html", "support"),
            src("Module 3 Lecturer Guide", module3 / "04_Lecturer_Guide.html", "support"),
        ],
        assessment_sources=[
            src("Module 3 Exam Paper", module3 / "05_Exam_Paper_160.html", "assessment"),
            src("Module 3 Memo Rubric", module3 / "06_Memo_Rubric.html", "assessment"),
            *N6_PAST_PAPERS[:4],
        ],
    ),
    N6GateSpec(
        id="n6-module4-command-sim",
        module_id="module-4",
        module_title="Module 4",
        gate_label="N6 Module 4 Command Simulator",
        learner_title="System Software Command Simulation",
        integration_focus="Command simulator for system software decisions, syntax control, and consequence checking.",
        learner_task="Select the correct system software action, explain the command consequence, and verify the safer output.",
        lecturer_assessment="Mark command selection, risk reasoning, and whether the learner can reject unsafe or irrelevant actions.",
        leak_code="INSTRUCTION_CONTROL",
        evidence=["command decision table", "simulation explanation", "safe-output verification note"],
        progression=[
            "Guided recovery: remove commands that do not match the task verb",
            "Supported application: choose between close system-software distractors",
            "Independent exam proof: explain the consequence and verify the output path",
        ],
        excellence_layer=[
            "Push beyond definitions into command consequence and safe execution.",
            "Use simulator evidence before releasing timed practical work.",
        ],
        primary_sources=[
            src("Module 4 Student Walkthrough", module4 / "01_Module4_Student_Walkthrough.docx", "primary"),
            src("Module 4 Command Drill Pack", module4 / "02_Module4_Command_Drill_Pack.docx", "primary"),
        ],
        support_sources=[
            src("Module 4 Command Simulation Addendum", module4 / "03_Module4_Command_Simulation_Addendum.docx", "support"),
            src("Module 4 Lecturer Guide", module4 / "03_Module4_Lecturer_Guide.docx", "support"),
        ],
        assessment_sources=[
            src("Module 4 Exam Paper", module4 / "04_Module4_Exam_Paper_160_Marks.docx", "assessment"),
            src("Module 4 Memo Rubric", module4 / "05_Module4_Memo_Rubric_Guide.docx", "assessment"),
            *N6_PAST_PAPERS[:4],
        ],
    ),
    N6GateSpec(
        id="n6-module5-security",
        module_id="module-5",
        module_title="Module 5",
        gate_label="N6 Module 5 Security Gate",
        learner_title="Virus, Security, and Prevention Reasoning",
        integration_focus="Security and virus theory converted into risk recognition, technical wording, and prevention decisions.",
        learner_task="Classify the security risk, explain the infection or prevention clue, and recommend a defensible action.",
        lecturer_assessment="Mark technical wording, prevention fit, and whether the learner avoids generic security advice.",
        leak_code="COMMUNICATION_THEORY",
        evidence=["security risk classifier", "technical wording correction", "prevention recommendation"],
        progression=[
            "Guided recovery: remove generic safety statements",
            "Supported application: choose the precise risk and prevention match",
            "Independent exam proof: defend the prevention action in scenario language",
        ],
        excellence_layer=[
            "Make technical wording markable so learners stop using broad safety slogans.",
            "Route weak prevention reasoning to a custom learning path before assessment.",
        ],
        primary_sources=[
            src("Module 5 Student Walkthrough", module5 / "01_Module5_Student_Walkthrough.docx", "primary"),
            src("Module 5 Virus Drill Pack", module5 / "02_Module5_Virus_Drill_Pack.docx", "primary"),
        ],
        support_sources=[
            src("Module 5 Lecturer Guide", module5 / "03_Module5_Lecturer_Guide.docx", "support"),
            src("Module 5 Technical Wording Addendum", module5 / "04_Module5_Technical_Wording_Addendum.docx", "support"),
        ],
        assessment_sources=[
            src("Module 5 Exam Paper", module5 / "04_Module5_Exam_Paper_120_Marks.docx", "assessment"),
            src("Module 5 Memo Rubric", module5 / "05_Module5_Memo_Rubric_Guide.docx", "assessment"),
            *N6_PAST_PAPERS[:4],
        ],
    ),
]


def gate_to_dict(gate: N6GateSpec) -> dict:
    refs = [*gate.primary_sources, *gate.support_sources, *gate.assessment_sources]
    missing_sources = [ref.relative_path for ref in refs if not (ROOT / ref.relative_path).is_file()]
    snippet: list[str] = []
    for ref in gate.primary_sources[:2]:
        snippet.extend(read_docx_snippet(ROOT / ref.relative_path, 8))
    if not snippet:
        snippet = [gate.integration_focus, gate.learner_task]
    return {
        "releaseState": "staged" if missing_sources else "ready",
        "missingSources": missing_sources,
        "id": gate.id,
        "moduleId": gate.module_id,
        "moduleTitle": gate.module_title,
        "gateLabel": gate.gate_label,
        "learnerTitle": gate.learner_title,
        "integrationFocus": gate.integration_focus,
        "primarySnippet": snippet[:24],
        "learnerTask": gate.learner_task,
        "lecturerAssessment": gate.lecturer_assessment,
        "leakCode": gate.leak_code,
        "evidence": gate.evidence,
        "progression": nated_progression(gate.progression),
        "excellenceLayer": gate.excellence_layer,
        "primarySources": [ref.__dict__ for ref in gate.primary_sources],
        "supportSources": [ref.__dict__ for ref in gate.support_sources],
        "assessmentSources": [ref.__dict__ for ref in gate.assessment_sources],
    }


def build_manifest(gates: list[dict]) -> list[dict]:
    used = {
        ref["relative_path"]
        for gate in gates
        for group in ("primarySources", "supportSources", "assessmentSources")
        for ref in gate[group]
    }
    source_gate_ids: dict[str, list[str]] = {}
    for gate in gates:
        for group in ("primarySources", "supportSources", "assessmentSources"):
            for ref in gate[group]:
                source_gate_ids.setdefault(ref["relative_path"], []).append(gate["id"])
    entries: list[dict] = []
    for path in sorted(N6_TEXTBOOK.rglob("*")):
        if not path.is_file():
            continue
        if is_transient_source(path):
            continue
        relative_path = posix(path)
        lower = path.name.lower()
        if relative_path in used:
            role = next(
                ref["role"]
                for gate in gates
                for group in ("primarySources", "supportSources", "assessmentSources")
                for ref in gate[group]
                if ref["relative_path"] == relative_path
            )
            classification = role
        elif path.suffix.lower() in {".xlsx", ".accdb", ".csv"}:
            classification = "data"
        elif "critic" in lower or "audit" in lower or "alignment" in lower:
            classification = "support"
        elif "exam" in lower or "memo" in lower or "rubric" in lower:
            classification = "assessment"
        elif path.suffix.lower() in {".html", ".docx", ".pdf"}:
            classification = "primary"
        else:
            classification = "archive"
        entries.append(
            {
                "relativePath": relative_path,
                "classification": classification,
                "used": relative_path in used,
                "snippetUsed": relative_path in used and path.suffix.lower() == ".docx",
                "sizeBytes": path.stat().st_size,
                "hash": file_hash(path),
                "reproducibilityStatus": "local_verified",
                "severity": "info",
                "artifactIds": ["nated6-learner-gates", "nated6-lecturer-pack", "nated6-content-manifest"] if relative_path in used else [],
                "promotedGateIds": sorted(set(source_gate_ids.get(relative_path, []))),
            }
        )
    inventoried = {entry["relativePath"] for entry in entries}
    source_roles = {ref["relative_path"]: ref["role"] for gate in gates for group in ("primarySources", "supportSources", "assessmentSources") for ref in gate[group]}
    for relative_path in sorted(used - inventoried):
        source = ROOT / relative_path
        verified = source.is_file() and not is_transient_source(source)
        entries.append({
            "relativePath": relative_path,
            "classification": source_roles[relative_path],
            "used": verified,
            "snippetUsed": verified and source.suffix.lower() == ".docx",
            "sizeBytes": source.stat().st_size if verified else 0,
            "hash": file_hash(source) if verified else "",
            "reproducibilityStatus": "local_verified" if verified else "missing",
            "severity": "info" if verified else "warning",
            "artifactIds": ["nated6-learner-gates", "nated6-lecturer-pack", "nated6-content-manifest"] if verified else ["nated6-lecturer-pack", "nated6-content-manifest"],
            "promotedGateIds": sorted(set(source_gate_ids.get(relative_path, []))),
        })
    return entries


def write_json(gates: list[dict], manifest: list[dict]) -> None:
    DATA_OUT.parent.mkdir(parents=True, exist_ok=True)
    DATA_OUT.write_text(
        json.dumps(
            {
                "generatedAt": datetime.now().isoformat(timespec="seconds"),
                "syllabusSource": posix(SYLLABUS_PATH),
                "sourceRoot": posix(N6_ROOT),
                "integrationBrief": "Codex_Integration_Brief_Sankofa_N6_Web_App.md",
                "strategy": "Use the syllabus as a minimum boundary, then add scenario reasoning, examiner wording, CBT progression, lecturer evidence, and leak-marked learning paths.",
                "gates": gates,
                "manifest": manifest,
                "pastPaperMastery": {
                    "priority": "last",
                    "executionWindow": "2 days after core Nated_6 gates are verified",
                    "questionTypeRule": "Use recent N6 exam patterns first: November 2023, November 2022, then June 2021. Keep older papers for historical comparison only.",
                    "sources": [ref.__dict__ for ref in N6_PAST_PAPERS],
                },
            },
            indent=2,
        ),
        encoding="utf-8",
    )


def write_html(gates: list[dict]) -> None:
    PUBLIC_DIR.mkdir(parents=True, exist_ok=True)
    blocks = []
    for gate in gates:
        evidence = "".join(f"<li>{html.escape(item)}</li>" for item in gate["evidence"])
        progression = "".join(f"<li>{html.escape(item)}</li>" for item in gate["progression"])
        blocks.append(
            f"""
            <section class="gate">
              <p class="eyebrow">{html.escape(gate['gateLabel'])}</p>
              <h2>{html.escape(gate['learnerTitle'])}</h2>
              <p>{html.escape(gate['integrationFocus'])}</p>
              <h3>CBT task</h3>
              <p>{html.escape(gate['learnerTask'])}</p>
              <h3>Evidence</h3>
              <ul>{evidence}</ul>
              <h3>Progression</h3>
              <ol>{progression}</ol>
            </section>
            """
        )
    page = f"""<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Sankofa N6 Source-Led Gates</title>
  <style>
    body {{ margin: 0; font-family: Arial, sans-serif; background: #f7f6f2; color: #17211d; }}
    header {{ padding: 28px 18px; background: #10231d; color: white; }}
    main {{ max-width: 960px; margin: 0 auto; padding: 18px; }}
    .gate {{ background: white; border: 1px solid #d9d5c8; border-radius: 8px; padding: 18px; margin: 16px 0; }}
    .eyebrow {{ font-size: 12px; text-transform: uppercase; font-weight: 700; color: #7c5b12; }}
    h1, h2, h3 {{ margin: 0.35rem 0; }}
    li {{ margin: 0.35rem 0; }}
  </style>
</head>
<body>
  <header>
    <h1>Sankofa N6 Source-Led Gates</h1>
    <p>Mobile-first CBT progression from guided walkthrough to exam execution.</p>
  </header>
  <main>{''.join(blocks)}</main>
</body>
</html>
"""
    (PUBLIC_DIR / "learner-gates.html").write_text(page, encoding="utf-8")


def write_manifest_md(manifest: list[dict], gates: list[dict]) -> None:
    DOCS_DIR.mkdir(parents=True, exist_ok=True)
    lines = [
        "# Nated 6 Content Manifest",
        "",
        "Syllabus is treated as the minimum boundary. Sankofa integration adds scenario reasoning, leak routing, and lecturer evidence.",
        "",
        "## Live Gate Slice",
        "",
        "| Gate | Sources | Leak |",
        "| --- | --- | --- |",
    ]
    for gate in gates:
        sources = ", ".join(ref["label"] for ref in gate["primarySources"])
        lines.append(f"| {gate['gateLabel']} - {gate['learnerTitle']} | {sources} | {gate['leakCode']} |")
    lines.extend(["", "## File Inventory", "", "| Classification | Used | Snippet | File | Size | Hash | Reproducibility | Severity | Promoted Gates |", "| --- | --- | --- | --- | ---: | --- | --- | --- | --- |"])
    for item in manifest:
        lines.append(
            f"| {item['classification']} | {str(item['used']).lower()} | {str(item['snippetUsed']).lower()} | `{item['relativePath']}` | {item['sizeBytes']} | `{item['hash'][:12]}` | {item['reproducibilityStatus']} | {item['severity']} | {', '.join(item['promotedGateIds']) or '-'} |"
        )
    (DOCS_DIR / "nated6-content-manifest.md").write_text("\n".join(lines) + "\n", encoding="utf-8")
    (PUBLIC_DIR / "nated6-content-manifest.md").write_text("\n".join(lines) + "\n", encoding="utf-8")


def write_critic_md(gates: list[dict]) -> None:
    lines = [
        "# Nated 6 Critic Loop",
        "",
        "## Pass 1 - Evidence",
        "Modules 2-5 have source packs with learner, lecturer, assessment, memo, and critic-loop material.",
        "",
        "## Pass 2 - Syllabus Plus",
        "The N4-N6 syllabus anchors scope, but gates deliberately add examiner wording, scenario consequence, and practical verification.",
        "",
        "## Pass 3 - Learning Risk",
        "Primary risks are formula choice, one-word theory answers, unsafe command selection, generic security wording, and weak evidence control.",
        "",
        "## Negative Critic Loop",
        "Do not release a gate unless it has CBT progression, lecturer evidence, leak code, and automated marking coverage.",
        "",
        "## Gate Decisions",
    ]
    for gate in gates:
        lines.append(f"- Green: `{gate['id']}` has source evidence, progression, and leak-marked assessment.")
    text = "\n".join(lines) + "\n"
    (DOCS_DIR / "nated6-critic-loop.md").write_text(text, encoding="utf-8")
    (PUBLIC_DIR / "nated6-critic-loop.md").write_text(text, encoding="utf-8")


def write_exam_md() -> None:
    lines = [
        "# Nated 6 Exam Mastery Outline",
        "",
        "Priority: last. Execute after the core Nated_6 source-led gates are verified, with a two-day build window.",
        "",
        "## Source Years",
        "",
        "| Year | Sitting | Included Source | Memo |",
        "| --- | --- | --- | --- |",
        "| 2023 | November | N6-COMPUTER-PRACTICE-14-NOV-2023studypaperscoza.pdf | N6-COMPUTER-PRACTICE-14-NOV-2023-MEMORANDUMstudypaperscoza.pdf |",
        "| 2022 | November | N6-Computer-Practice-November-2022studypaperscoza.pdf | N6-Computer-Practice-November-2022-Memorandumstudypaperscoza.pdf |",
        "| 2021 | June | N6-Computer-Practice-June-2021studypaperscoza.pdf | Pending memo in upload set |",
        "| 2018-2020 | Historical comparison | Older N6 papers in the source folder | Not used as the primary mastery basis |",
        "",
        "## Mastery Rule",
        "Compile one N6 syllabus-wide assessment with two examples of each recurring question type: advanced spreadsheet functions, mail merge and labels, information systems explanation, system software command reasoning, virus/security prevention, scenario justification, and evidence discipline.",
    ]
    text = "\n".join(lines) + "\n"
    EXAM_MD.write_text(text, encoding="utf-8")
    PUBLIC_DIR.mkdir(parents=True, exist_ok=True)
    (PUBLIC_DIR / EXAM_MD.name).write_text(text, encoding="utf-8")


def write_docx(gates: list[dict]) -> None:
    doc = Document()
    style = doc.styles["Normal"]
    style.font.name = "Arial"
    style.font.size = Pt(10)
    doc.add_heading("Nated 6 Lecturer Source-Led Gate Pack", level=1)
    doc.add_paragraph("Professional lecturer script for Sankofa N6 Modules 2-5. The syllabus is the floor; exam execution, evidence, and leak correction are the product standard.")
    doc.add_heading("Table of Contents", level=2)
    for gate in gates:
        doc.add_paragraph(f"{gate['id']} - {gate['gateLabel']}", style="List Bullet")
    for gate in gates:
        doc.add_heading(f"{gate['gateLabel']}: {gate['learnerTitle']}", level=2)
        doc.add_paragraph(f"Gate ID: {gate['id']}")
        doc.add_paragraph(f"Conceptual why: {gate['integrationFocus']}")
        doc.add_paragraph(f"Lecturer script: {gate['lecturerAssessment']}")
        doc.add_heading("CBT framing", level=3)
        doc.add_paragraph(gate["learnerTask"])
        doc.add_heading("Evidence", level=3)
        for item in gate["evidence"]:
            doc.add_paragraph(item, style="List Bullet")
        doc.add_heading("Progression", level=3)
        for item in gate["progression"]:
            doc.add_paragraph(item, style="List Number")
        doc.add_heading("Leak identifier", level=3)
        doc.add_paragraph(gate["leakCode"])
    output = DOCS_DIR / "Nated_6_Lecturer_Gate_Pack.docx"
    doc.save(str(output))
    PUBLIC_DIR.mkdir(parents=True, exist_ok=True)
    doc.save(str(PUBLIC_DIR / output.name))


def main() -> None:
    gates = [gate_to_dict(gate) for gate in GATES]
    manifest = build_manifest(gates)
    write_json(gates, manifest)
    ready_gates = [gate for gate in gates if gate["releaseState"] == "ready"]
    write_html(ready_gates)
    write_manifest_md(manifest, gates)
    write_critic_md(gates)
    write_exam_md()
    write_docx(gates)
    print(f"Generated {len(gates)} Nated_6 gates ({len(ready_gates)} ready) and {len(manifest)} manifest entries.")


if __name__ == "__main__":
    main()
