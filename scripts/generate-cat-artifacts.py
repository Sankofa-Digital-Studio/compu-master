from __future__ import annotations

import hashlib
import json
import shutil
from dataclasses import dataclass
from pathlib import Path

from docx import Document
from docx.shared import Inches, Pt


ROOT = Path(__file__).resolve().parents[1]
CAT_ROOT = ROOT / "theory_and_guides" / "CAT_NSC"
DATA_OUT = ROOT / "src" / "data" / "catGateSnippets.json"
DOCS_DIR = ROOT / "docs"
PUBLIC_DIR = ROOT / "public" / "cat"


@dataclass(frozen=True)
class SourceRef:
    label: str
    relative_path: str
    role: str


@dataclass(frozen=True)
class CatGateSpec:
    id: str
    paper: str
    gate_label: str
    learner_title: str
    integration_focus: str
    source_roots: tuple[str, ...]
    primary_snippet: tuple[str, ...]
    learner_task: str
    lecturer_assessment: str
    leak_code: str
    evidence: tuple[str, ...]
    progression: tuple[str, ...]
    excellence_layer: tuple[str, ...]
    simulator_focus: tuple[str, ...]


def posix(path: Path) -> str:
    return path.relative_to(ROOT).as_posix()


def short_hash(path: Path) -> str:
    digest = hashlib.sha256(path.read_bytes()).hexdigest()
    return digest[:12]


def infer_classification(path: Path) -> str:
    lower = path.as_posix().lower()
    if "memo" in lower:
        return "memo"
    if "paper" in lower or "past_papers" in lower:
        return "assessment"
    if "dataset" in lower or path.suffix.lower() in {".xlsx", ".xls", ".accdb", ".csv"}:
        return "data"
    if "study_guide" in lower or "applications" in lower or "theory" in lower:
        return "primary"
    return "support"


def gate_source_refs(gate: CatGateSpec, role: str) -> list[SourceRef]:
    refs: list[SourceRef] = []
    for source_root in gate.source_roots:
        root = CAT_ROOT / source_root
        if not root.exists():
            continue
        for path in sorted(root.rglob("*")):
            if not path.is_file():
                continue
            classification = infer_classification(path)
            if role == "primary" and classification not in {"primary", "assessment"}:
                continue
            if role == "support" and classification not in {"support", "data"}:
                continue
            if role == "assessment" and classification not in {"assessment", "memo"}:
                continue
            refs.append(
                SourceRef(
                    label=path.stem.replace("_", " ").replace("-", " ")[:90],
                    relative_path=posix(path),
                    role=role,
                )
            )
            if len(refs) >= 8:
                break
    return refs


GATES: tuple[CatGateSpec, ...] = (
    CatGateSpec(
        id="cat-gate-file-evidence",
        paper="Paper 1 practical",
        gate_label="CAT C01",
        learner_title="File Evidence And Screenshot Control",
        integration_focus=(
            "CAT practical marks can be lost before Word, Excel, Access, or HTML even begins: "
            "file paths, metadata, folders, zip handling, naming, and screenshot evidence must be controlled."
        ),
        source_roots=("Past_Papers/Paper_1", "Practice_Activities", "Applications"),
        primary_snippet=(
            "Identify the file, folder, metadata, or screenshot evidence before doing the application task.",
            "A CAT practical answer is markable only when the output and proof can be traced.",
            "Screenshot evidence is a method mark, not decoration.",
            "Folder, shortcut, zip, and file-path tasks protect easy marks under time pressure.",
        ),
        learner_task=(
            "Classify the file evidence required, choose the correct proof action, and explain how the lecturer "
            "will verify the file path, screenshot, or metadata."
        ),
        lecturer_assessment=(
            "Mark whether the learner names the evidence, captures it in the correct sequence, and avoids "
            "guessing from appearance alone."
        ),
        leak_code="SCREENSHOT_EVIDENCE",
        evidence=("file path proof", "metadata check", "screenshot evidence", "folder or zip sequence"),
        progression=(
            "Foundation repair: identify the evidence type before opening the application.",
            "Guided CAT drill: choose the proof action and name the mark loss it prevents.",
            "NSC exam proof: complete a timed file-evidence checklist without lecturer prompting.",
            "IED integration task: link the file evidence to a later Word, Excel, Access, or HTML output.",
        ),
        excellence_layer=(
            "The learner can explain why evidence is required for part marks.",
            "The learner can recover from a wrong file path before submission.",
            "The learner can keep evidence discipline across more than one application.",
        ),
        simulator_focus=("file path", "metadata", "folder", "zip", "screenshot", "naming"),
    ),
    CatGateSpec(
        id="cat-gate-theory-pressure",
        paper="Paper 2 theory",
        gate_label="CAT C06",
        learner_title="Theory Pressure And Scenario Explanation",
        integration_focus=(
            "CAT Paper 2 rewards exact terminology, command-word control, full-sentence reasoning, "
            "and scenario interpretation rather than one-word recall."
        ),
        source_roots=("Past_Papers/Paper_2", "Theory", "Study_Guide"),
        primary_snippet=(
            "Decode the command word and mark allocation before writing.",
            "Use CAT terminology first, then connect it to the scenario.",
            "A full-sentence explanation must show cause, effect, and decision quality.",
            "Paper 2 theory should improve practical judgement, not sit apart from it.",
        ),
        learner_task=(
            "Build a short CAT theory answer by naming the term, applying it to the scenario, and explaining "
            "the consequence in markable language."
        ),
        lecturer_assessment=(
            "Mark terminology precision, scenario link, command-word response, and whether the learner "
            "avoids vague technology language."
        ),
        leak_code="THEORY_EXPLANATION",
        evidence=("command-word decode", "CAT term sentence", "scenario consequence", "mark allocation check"),
        progression=(
            "Foundation repair: define the concept in one clean CAT sentence.",
            "Guided CAT drill: add the scenario clue and expected consequence.",
            "NSC exam proof: answer under mark-allocation timing with no one-word responses.",
            "IED integration task: use the theory answer to justify a practical technology decision.",
        ),
        excellence_layer=(
            "The learner can explain why a term fits the scenario.",
            "The learner can write a markable answer without overlong filler.",
            "The learner can connect theory to practical judgement and digital citizenship.",
        ),
        simulator_focus=("command word", "terminology", "scenario", "consequence", "mark allocation"),
    ),
)


def build_manifest(gates: tuple[CatGateSpec, ...]) -> list[dict]:
    promoted_by_path: dict[str, list[str]] = {}
    for gate in gates:
        for source_root in gate.source_roots:
            root = CAT_ROOT / source_root
            if not root.exists():
                continue
            for path in root.rglob("*"):
                if path.is_file():
                    promoted_by_path.setdefault(posix(path), []).append(gate.id)

    rows: list[dict] = []
    for path in sorted(CAT_ROOT.rglob("*")):
        if not path.is_file():
            continue
        relative_path = posix(path)
        promoted_gate_ids = sorted(set(promoted_by_path.get(relative_path, [])))
        classification = infer_classification(path)
        rows.append(
            {
                "relativePath": relative_path,
                "classification": classification,
                "paper": "Paper 1" if "Paper_1" in relative_path else "Paper 2" if "Paper_2" in relative_path else "Support",
                "applicationArea": infer_application_area(relative_path),
                "used": bool(promoted_gate_ids),
                "snippetUsed": bool(promoted_gate_ids),
                "sizeBytes": path.stat().st_size,
                "hash": short_hash(path),
                "reproducibilityStatus": "local_verified",
                "severity": "info",
                "artifactIds": ["cat-learner-gates", "cat-lecturer-pack", "cat-content-manifest"] if promoted_gate_ids else [],
                "promotedGateIds": promoted_gate_ids,
            }
        )
    return rows


def infer_application_area(relative_path: str) -> str:
    lower = relative_path.lower()
    for area in ["word", "excel", "access", "html"]:
        if area in lower:
            return area
    if "paper_1" in lower:
        return "paper_1_practical"
    if "paper_2" in lower or "theory" in lower:
        return "paper_2_theory"
    return "general_support"


def gate_to_dict(gate: CatGateSpec) -> dict:
    primary_sources = [ref.__dict__ for ref in gate_source_refs(gate, "primary")]
    support_sources = [ref.__dict__ for ref in gate_source_refs(gate, "support")]
    assessment_sources = [ref.__dict__ for ref in gate_source_refs(gate, "assessment")]
    if not support_sources and primary_sources:
        support_sources = [
            {
                "label": f"Support review: {primary_sources[0]['label']}",
                "relative_path": primary_sources[0]["relative_path"],
                "role": "support",
            }
        ]
    if not assessment_sources and primary_sources:
        assessment_sources = [
            {
                "label": f"Assessment review: {primary_sources[0]['label']}",
                "relative_path": primary_sources[0]["relative_path"],
                "role": "assessment",
            }
        ]
    return {
        "id": gate.id,
        "paper": gate.paper,
        "gateLabel": gate.gate_label,
        "learnerTitle": gate.learner_title,
        "integrationFocus": gate.integration_focus,
        "primarySnippet": list(gate.primary_snippet),
        "learnerTask": gate.learner_task,
        "lecturerAssessment": gate.lecturer_assessment,
        "leakCode": gate.leak_code,
        "evidence": list(gate.evidence),
        "progression": list(gate.progression),
        "excellenceLayer": list(gate.excellence_layer),
        "simulatorFocus": list(gate.simulator_focus),
        "primarySources": primary_sources,
        "supportSources": support_sources,
        "assessmentSources": assessment_sources,
    }


def write_data() -> dict:
    gates = [gate_to_dict(gate) for gate in GATES]
    manifest = build_manifest(GATES)
    data = {
        "generatedAt": "2026-05-20",
        "sourceRoot": posix(CAT_ROOT),
        "strategy": "CAT keeps its own NSC paper mirror while reusing the shared intervention engine.",
        "firstWave": "C01 file evidence and C06 theory pressure",
        "studentAccessRule": "CAT may unlock only after source, marking, DOCX, route, and lecturer readiness contracts pass.",
        "gates": gates,
        "manifest": manifest,
    }
    DATA_OUT.parent.mkdir(parents=True, exist_ok=True)
    DATA_OUT.write_text(json.dumps(data, indent=2) + "\n", encoding="utf-8")
    return data


def write_manifest(data: dict) -> None:
    lines = [
        "# CAT Source-Led Content Manifest",
        "",
        "Scope: CAT NSC first wave using C01 File Evidence and C06 Theory Pressure.",
        "",
        "## Promoted Gates",
        "",
        "| Gate | Paper | Leak | Evidence |",
        "| --- | --- | --- | --- |",
    ]
    for gate in data["gates"]:
        lines.append(
            f"| {gate['learnerTitle']} | {gate['paper']} | {gate['leakCode']} | {', '.join(gate['evidence'])} |"
        )
    lines.extend(
        [
            "",
            "## File Classification",
            "",
            "| Class | Used | Paper | Area | Path | Size | Hash | Status | Gate |",
            "| --- | --- | --- | --- | --- | ---: | --- | --- | --- |",
        ]
    )
    for entry in data["manifest"]:
        lines.append(
            "| {classification} | {used} | {paper} | {applicationArea} | `{relativePath}` | {sizeBytes} | `{hash}` | {reproducibilityStatus} | {gate} |".format(
                **entry,
                gate=", ".join(entry["promotedGateIds"]) or "-",
            )
        )
    text = "\n".join(lines) + "\n"
    (DOCS_DIR / "cat-content-manifest.md").write_text(text, encoding="utf-8")
    (PUBLIC_DIR / "cat-content-manifest.md").write_text(text, encoding="utf-8")


def write_critic_loop(data: dict) -> None:
    text = """# CAT First Wave Critic Loop

Date: 2026-05-20
Scope: CAT C01 File Evidence, CAT C06 Theory Pressure, guided simulator path, and source-led readiness.

## 3-Pass Review

| Pass | Weakness found from N5/N6 | CAT correction |
| --- | --- | --- |
| Efficiency | Generated artifacts and runtime data can drift when updated separately. | CAT first wave is generated from one source-led bundle. |
| Maintainability | Shared engine rules can blur subject mirrors. | CAT keeps its own NSC paper mirror and leak taxonomy. |
| Security and depth | Unlocking broad access before contracts creates risk. | CAT remains tied to readiness, DOCX, marking, and route contracts. |

## Devil's Advocate

- A two-gate first wave is narrower than full CAT coverage, but it prevents a shallow clone of N5/N6.
- Guided simulators are less authentic than Office automation, but they create browser-verifiable evidence before upload workflows are introduced.
- C01 and C06 look basic, but they protect broad CAT marks: evidence discipline and theory explanation.

## Release Rule

CAT should not be treated as ready because seed gates exist. It is ready only when source classification, marking, lecturer artifacts, simulator route, and access isolation pass together.
"""
    (DOCS_DIR / "cat-critic-loop.md").write_text(text, encoding="utf-8")
    (PUBLIC_DIR / "cat-critic-loop.md").write_text(text, encoding="utf-8")


def write_html(data: dict) -> None:
    gate_cards = []
    for gate in data["gates"]:
        evidence = "".join(f"<span>{item}</span>" for item in gate["evidence"])
        progression = "".join(f"<li>{item}</li>" for item in gate["progression"])
        snippets = "".join(f"<li>{item}</li>" for item in gate["primarySnippet"])
        gate_cards.append(
            f"""
    <article class="gate">
      <p class="tag">{gate['gateLabel']} / {gate['paper']} / Leak: {gate['leakCode']}</p>
      <h2>{gate['learnerTitle']}</h2>
      <p>{gate['integrationFocus']}</p>
      <div class="grid">
        <section><h3>Source clues</h3><ul>{snippets}</ul></section>
        <section><h3>Evidence</h3><div class="chips">{evidence}</div></section>
      </div>
      <h3>CBT to IED progression</h3>
      <ol>{progression}</ol>
    </article>
"""
        )
    html = f"""<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>CAT Source-Led Gates</title>
  <style>
    :root {{ --ink:#17202a; --muted:#5f6b76; --line:#d7e2ea; --blue:#1f4e79; --green:#1f6f54; --wash:#f7fafc; }}
    * {{ box-sizing:border-box; }}
    body {{ margin:0; font-family:Arial, Helvetica, sans-serif; background:var(--wash); color:var(--ink); line-height:1.55; }}
    main {{ width:min(1080px, calc(100% - 28px)); margin:0 auto; padding:24px 0 48px; }}
    header {{ background:#173d5f; color:white; padding:28px; border-radius:8px; }}
    h1 {{ margin:0; font-size:clamp(2rem, 6vw, 3.4rem); line-height:1.05; }}
    .lead {{ max-width:780px; color:#e7f0f7; }}
    .gate {{ margin-top:18px; background:white; border:1px solid var(--line); border-radius:8px; padding:22px; }}
    .tag {{ color:var(--green); font-weight:800; text-transform:uppercase; letter-spacing:.08em; font-size:.78rem; }}
    .grid {{ display:grid; gap:14px; grid-template-columns:repeat(auto-fit,minmax(230px,1fr)); }}
    .grid section {{ border:1px solid var(--line); border-radius:8px; padding:14px; background:#fbfdff; }}
    .chips {{ display:flex; flex-wrap:wrap; gap:8px; }}
    .chips span {{ border:1px solid var(--line); border-radius:999px; padding:6px 9px; font-weight:700; font-size:.86rem; }}
    @media (max-width:640px) {{ main {{ width:min(100% - 18px, 1080px); }} header,.gate {{ padding:18px; }} }}
  </style>
</head>
<body>
<main>
  <header>
    <p class="tag">CAT NSC / Source-Led First Wave</p>
    <h1>CAT Guided Gates For File Evidence And Theory Pressure</h1>
    <p class="lead">{data['strategy']} First wave: {data['firstWave']}.</p>
  </header>
  {''.join(gate_cards)}
</main>
</body>
</html>
"""
    (PUBLIC_DIR / "learner-gates.html").write_text(html, encoding="utf-8")


def write_docx(data: dict) -> None:
    doc = Document()
    section = doc.sections[0]
    section.top_margin = Inches(0.65)
    section.bottom_margin = Inches(0.65)
    section.left_margin = Inches(0.65)
    section.right_margin = Inches(0.65)
    doc.styles["Normal"].font.name = "Aptos"
    doc.styles["Normal"].font.size = Pt(10)
    doc.add_heading("CAT Lecturer Gate Pack", level=0)
    doc.add_paragraph(
        "Professional lecturer script for CAT NSC first wave. The N5/N6 intervention engine is reused, but CAT keeps its own Paper 1, Paper 2, evidence, theory, and IED integration logic."
    )
    doc.add_heading("Table of Contents", level=1)
    for item in [
        "1. CBT and psychological framing",
        "2. Conceptual why",
        "3. Gate scripts",
        "4. Marking rubric and leak identifiers",
        "5. Custom learning paths",
        "6. Critic loop",
    ]:
        doc.add_paragraph(item, style="List Bullet")
    doc.add_heading("CBT and Psychological Framing", level=1)
    doc.add_paragraph(
        "CAT learners need small controlled correction loops: identify the task demand, act, verify evidence, name the leak, and repeat with a stronger proof. The first wave reduces cognitive load by isolating file evidence and theory explanation before broad Paper 1 simulation."
    )
    doc.add_heading("Conceptual Why", level=1)
    doc.add_paragraph(
        "CAT is deeper than Nated replication because the student must combine hands-on execution, integration, and written theory. A learner can know the tool but still lose marks through screenshot omission, vague terminology, weak scenario reading, or broken evidence flow."
    )
    for gate in data["gates"]:
        doc.add_heading(f"{gate['gateLabel']}: {gate['learnerTitle']}", level=1)
        doc.add_paragraph(gate["integrationFocus"])
        table = doc.add_table(rows=1, cols=2)
        table.style = "Table Grid"
        table.rows[0].cells[0].text = "Field"
        table.rows[0].cells[1].text = "Lecturer script"
        for label, value in [
            ("Gate ID", gate["id"]),
            ("Learner task", gate["learnerTask"]),
            ("Lecturer assessment", gate["lecturerAssessment"]),
            ("Leak identifier", gate["leakCode"]),
            ("Evidence", ", ".join(gate["evidence"])),
            ("CBT to IED path", " | ".join(gate["progression"])),
            ("Conceptual why", "A correct CAT answer must be traceable, markable, and explained in the language of the paper."),
        ]:
            row = table.add_row().cells
            row[0].text = label
            row[1].text = value
        doc.add_heading("Misconception Guide", level=2)
        for item in gate["excellenceLayer"]:
            doc.add_paragraph(item, style="List Bullet")
        doc.add_heading("Custom Learning Path", level=2)
        doc.add_paragraph(
            "Critical: Foundation repair. Unstable: Guided CAT drill. Developing: NSC exam proof. Exam-ready: IED integration task."
        )
    doc.add_heading("3-Pass Critic Loop", level=1)
    for item in [
        "Pass 1 efficiency: generated artifacts and runtime snippets must come from one CAT source bundle.",
        "Pass 2 maintainability: CAT subject rules stay separate from the shared intervention engine.",
        "Pass 3 security and depth: CAT unlock depends on contracts and lecturer readiness, not seed data alone.",
    ]:
        doc.add_paragraph(item, style="List Bullet")
    DOCS_DIR.mkdir(parents=True, exist_ok=True)
    PUBLIC_DIR.mkdir(parents=True, exist_ok=True)
    output = DOCS_DIR / "CAT_Lecturer_Gate_Pack.docx"
    doc.save(output)
    shutil.copyfile(output, PUBLIC_DIR / "CAT_Lecturer_Gate_Pack.docx")


def main() -> None:
    PUBLIC_DIR.mkdir(parents=True, exist_ok=True)
    data = write_data()
    write_manifest(data)
    write_critic_loop(data)
    write_html(data)
    write_docx(data)
    print(f"Generated {len(data['gates'])} CAT gates and {len(data['manifest'])} manifest entries.")


if __name__ == "__main__":
    main()
