from __future__ import annotations

import html
import hashlib
import json
import os
import re
import shutil
from dataclasses import dataclass
from datetime import datetime
from pathlib import Path

from docx import Document
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.shared import Inches, Pt
from pypdf import PdfReader


ROOT = Path(__file__).resolve().parents[1]
NATED_ROOT = ROOT / "theory_and_guides" / "Nated"
N5_ROOT = NATED_ROOT / "Nated_5"
TOPIC4_EXTERNAL_ROOT = Path(
    os.environ.get(
        "NATED5_TOPIC4_SOURCE_ROOT",
        "C:/Users/thoso/OneDrive/Documents/Sankofa_Digital_CP_five/Topic 4",
    )
)
TOPIC5_EXTERNAL_VALUE = os.environ.get("NATED5_SOURCE_ROOT", "").strip()
TOPIC5_EXTERNAL_ROOT = Path(TOPIC5_EXTERNAL_VALUE).expanduser() if TOPIC5_EXTERNAL_VALUE else None
DOWNLOADS_ROOT = Path("C:/Users/thoso/Downloads")
SYLLABUS_PATH = NATED_ROOT / "N4-N6 Computer Practice Syllabus.pdf"
DATA_OUT = ROOT / "src" / "data" / "nated5GateSnippets.json"
PUBLIC_OUT = ROOT / "public" / "nated5" / "learner-gates.html"
DOCS_OUT = ROOT / "docs"
LECTURER_DOCX = DOCS_OUT / "Nated_5_Lecturer_Gate_Pack.docx"
MANIFEST_MD = DOCS_OUT / "nated5-content-manifest.md"
CRITIC_MD = DOCS_OUT / "nated5-critic-loop.md"
EXAM_MD = DOCS_OUT / "nated5-exam-mastery-outline.md"


@dataclass(frozen=True)
class SourceRef:
    label: str
    relative_path: str
    role: str


@dataclass(frozen=True)
class GateSpec:
    id: str
    topic: str
    section: str
    gate_label: str
    learner_title: str
    syllabus_focus: str
    learner_task: str
    lecturer_assessment: str
    leak_code: str
    evidence: list[str]
    progression: list[str]
    primary_sources: list[SourceRef]
    support_sources: list[SourceRef]
    assessment_sources: list[SourceRef]
    data_folders: list[str]


@dataclass(frozen=True)
class StagedSourceGroup:
    id: str
    topic: str
    section: str
    title: str
    readiness: str
    warning: str
    sources: list[SourceRef]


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


def n5_rel(path: Path) -> str:
    return path.relative_to(N5_ROOT).as_posix()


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


def read_pdf_lines(path: Path, limit: int = 90) -> list[str]:
    reader = PdfReader(str(path))
    text = "\n".join((page.extract_text() or "") for page in reader.pages)
    lines = []
    for line in text.splitlines():
        clean = re.sub(r"\s+", " ", line).strip()
        if clean:
            lines.append(clean)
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


SYLLABUS_LINES = read_pdf_lines(SYLLABUS_PATH)


def syllabus_snippet(*needles: str) -> list[str]:
    found: list[str] = []
    all_text = "\n".join(SYLLABUS_LINES)
    for needle in needles:
        pattern = re.compile(rf".{{0,90}}{re.escape(needle)}.{{0,160}}", re.IGNORECASE)
        match = pattern.search(all_text)
        if match:
            found.append(re.sub(r"\s+", " ", match.group(0)).strip())
    if not found:
        found = [
            "Topic 1 covers computing concepts and application skills.",
            "Topic 2 covers networking and communication skills.",
            "Topic 4 covers internet and communication skills.",
        ]
    return found[:4]


topic1 = N5_ROOT / "Text_Book" / "Topic_1"
topic2 = N5_ROOT / "Text_Book" / "Topic_2"
topic5 = N5_ROOT / "Text_Book" / "Topic_5"
topic4 = TOPIC4_EXTERNAL_ROOT


SOURCE_PATH_LOOKUP: dict[str, Path] = {}


def resolve_topic5_source(path: Path) -> Path:
    if path.exists() or TOPIC5_EXTERNAL_ROOT is None or not path.is_relative_to(topic5):
        return path
    matches = sorted(candidate for candidate in TOPIC5_EXTERNAL_ROOT.rglob(path.name) if candidate.is_file() and not is_transient_source(candidate))
    if not matches:
        return path
    hashes = {file_hash(candidate) for candidate in matches}
    if len(hashes) > 1:
        raise RuntimeError(f"Conflicting external Topic 5 sources share the filename {path.name}")
    return matches[0]


def src(label: str, path: Path, role: str) -> SourceRef:
    resolved_path = resolve_topic5_source(path)
    if resolved_path != path and TOPIC5_EXTERNAL_ROOT is not None:
        display_path = f"external/Topic5/{resolved_path.relative_to(TOPIC5_EXTERNAL_ROOT).as_posix()}"
    else:
        display_path = posix(path)
    SOURCE_PATH_LOOKUP[display_path] = resolved_path
    return SourceRef(label=label, relative_path=display_path, role=role)


def external_src(label: str, path: Path, role: str) -> SourceRef:
    display_path = f"external/Topic4/{path.name}"
    SOURCE_PATH_LOOKUP[display_path] = path
    return SourceRef(label=label, relative_path=display_path, role=role)


def source_path(ref: SourceRef) -> Path:
    return SOURCE_PATH_LOOKUP.get(ref.relative_path, ROOT / ref.relative_path)


TOPIC4_SOURCES = {
    "1a_guide": external_src(
        "Topic 4 1A CBT Guide",
        topic4 / "CPN5_Topic4_Section1A_Internet_Applications_and_Plugins_CBT_Guide.docx",
        "primary",
    ),
    "1a_worked": external_src(
        "Topic 4 1A Worked Examples",
        topic4 / "CPN5_Topic4_Section1A1_Worked_Examples_Internet_Applications_Plugins_CBT_Guide.docx",
        "primary",
    ),
    "1a_challenge": external_src(
        "Topic 4 1A Challenge 30 Marks",
        topic4 / "CPN5_Topic4_Section1A2_Internet_Applications_Plugins_Challenge_Test_30_Marks_FRESH.docx",
        "assessment",
    ),
    "1b_guide": external_src(
        "Topic 4 1B CBT Guide",
        topic4 / "CPN5_Topic4_Section1B_Internet_Applications_and_Plugins_CBT_Guide.docx",
        "primary",
    ),
    "1c_challenge": external_src(
        "Topic 4 1C Social Platforms Challenge",
        topic4 / "CPN5_Topic4_Section1C2_Social_Platforms_Multimedia_Challenge_Test_30_Marks_MICROBATCH1.docx",
        "assessment",
    ),
    "2a_guide": external_src(
        "Topic 4 2A Internet Service Technologies Guide",
        topic4 / "CPN5_Topic4_Section2A_Internet_Service_Technologies_CBT_Guide_MICROBATCH1.docx",
        "primary",
    ),
    "2a_worked": external_src(
        "Topic 4 2A Worked Examples",
        topic4 / "CPN5_Topic4_Section2A1_Worked_Examples_Internet_Service_Technologies_MICROBATCH1.docx",
        "primary",
    ),
    "2a_challenge": external_src(
        "Topic 4 2A Challenge 35 Marks",
        topic4 / "CPN5_Topic4_Section2A2_Internet_Service_Technologies_Challenge_Test_35_Marks_MB2.docx",
        "assessment",
    ),
    "2b_guide": external_src(
        "Topic 4 2B Website Types Guide",
        topic4 / "CPN5_Topic4_Section2B_Website_Types_Static_Dynamic_CBT_Guide_MB2.docx",
        "primary",
    ),
    "2b_worked": external_src(
        "Topic 4 2B Worked Examples",
        topic4 / "CPN5_Topic4_Section2B1_Worked_Examples_Website_Type_Classification_MB2.docx",
        "primary",
    ),
    "2b_challenge": external_src(
        "Topic 4 2B Challenge 40 Marks",
        topic4 / "CPN5_Topic4_Section2B2_Website_Types_Static_Dynamic_Challenge_40_Marks_MB3_NEW.docx",
        "assessment",
    ),
    "2c_guide": external_src(
        "Topic 4 2C Location Mobile Ecommerce Guide",
        topic4 / "CPN5_Topic4_Section2C_Location_Mobile_Ecommerce_CBT_Guide_MB3_NEW.docx",
        "primary",
    ),
    "2c_worked": external_src(
        "Topic 4 2C Worked Examples",
        topic4 / "CPN5_Topic4_Section2C1_Worked_Examples_Location_Mobile_Ecommerce_MB3_NEW.docx",
        "primary",
    ),
    "2c_challenge": external_src(
        "Topic 4 2C Challenge 40 Marks",
        topic4 / "CPN5_Topic4_Section2C2_Location_Mobile_Ecommerce_Challenge_40_Marks_MB4_FRESH.docx",
        "assessment",
    ),
    "3a_guide": external_src(
        "Topic 4 3A Internet Information Sources Guide",
        topic4 / "CPN5_Topic4_Section3A_Sources_of_Information_Internet_CBT_Guide_MB4_FRESH.docx",
        "primary",
    ),
    "3a_worked": external_src(
        "Topic 4 3A Worked Examples",
        topic4 / "CPN5_Topic4_Section3A1_Worked_Examples_Internet_Information_Sources_MB4_FRESH.docx",
        "primary",
    ),
    "3a_challenge": external_src(
        "Topic 4 3A Challenge 35 Marks",
        topic4 / "CPN5_T4_3A2_InfoSources_Challenge_SAFEFILE_20260510A.docx",
        "assessment",
    ),
    "3b_guide": external_src(
        "Topic 4 3B Search Evaluation Guide",
        topic4 / "CPN5_T4_3B_Search_Evaluation_Guide_SAFEFILE_20260510A.docx",
        "primary",
    ),
    "3b_worked": external_src(
        "Topic 4 3B Worked Examples",
        topic4 / "CPN5_T4_3B1_Search_Evaluation_Worked_SAFEFILE_20260510A.docx",
        "primary",
    ),
    "3b_challenge": external_src(
        "Topic 4 3B Challenge 45 Marks",
        topic4 / "CPN5_T4_3B2_SearchEval_Challenge_SAFEFILE_20260510B.docx",
        "assessment",
    ),
    "section4_consolidation": external_src(
        "Topic 4 Section 4 Consolidation",
        topic4 / "CPN5_T4_Section4_Consolidation_SAFEFILE_20260510B.docx",
        "primary",
    ),
    "mastery_150": external_src(
        "Topic 4 Mastery 150 Marks",
        topic4 / "CPN5_T4_Mastery150_SAFEFILE_20260510B.docx",
        "assessment",
    ),
}



PAST_PAPERS = [
    src("N5 June 2025 Paper", N5_ROOT / "Past_Papers" / "897067923-N220-COMPUTER-PRACTICE-N5-QP-JUNE-2025-tvetpapers-co-za.pdf", "assessment"),
    src("N5 June 2025 Memo", N5_ROOT / "Past_Papers" / "897068273-N220-COMPUTER-PRACTICE-N5-MEMO-JUNE-2025-tvetpapers-co-za.pdf", "assessment"),
    src("N5 November 2023 Farming Paper", N5_ROOT / "Past_Papers" / "N000 COMPUTER PRACTICE FARMING N5 QP NOV 2023-EduCoast.pdf", "assessment"),
    src("N5 November 2023 Farming Memo", N5_ROOT / "Past_Papers" / "N000 COMPUTER PRACTICE FARMING N5 MEMO NOV 2023-EduCoast.pdf", "assessment"),
    src("N5 June 2021 Paper", N5_ROOT / "Past_Papers" / "N5 Computer Practice June 2021.pdf", "assessment"),
    src("N5 June 2021 Memo", N5_ROOT / "Past_Papers" / "N5 Computer Practice June 2021 Memorandum.pdf", "assessment"),
    src("N5 June 2022 Paper", N5_ROOT / "Past_Papers" / "COMPUTER PRACTICE N5 QP JUNE 2022-EduCoast.pdf", "assessment"),
    src("N5 November 2022 Paper", N5_ROOT / "Past_Papers" / "COMPUTER PRACTICE N5 QP NOV 2022-EduCoast.pdf", "assessment"),
    src("N5 November 2022 Memo", N5_ROOT / "Past_Papers" / "COMPUTER PRACTICE N5 MEMO NOV 2022-EduCoast.pdf", "assessment"),
]
RECENT_N5_EXAM_PATTERN_SOURCES = PAST_PAPERS[:4]
TOPIC2_MASTERY_PAST_PAPERS = RECENT_N5_EXAM_PATTERN_SOURCES + PAST_PAPERS[4:]


SUPPORT_SOURCES = [
    src("N5 Lecturer Guide", N5_ROOT / "COMPUTER PRACTICE LECTURER GUIDE DE VILLIERS N5-EduCoast.pdf", "support"),
    src("N5 Study Guide", N5_ROOT / "Computer Practice N5 Study Guide.pptx", "support"),
    src("N5 Theory Guide", N5_ROOT / "Computer Practice N5 Theory Guide.pptx", "support"),
    src("N5 Readiness Guide", N5_ROOT / "N5_Student_Exam_Readiness_Guide.docx", "support"),
]


GATES: list[GateSpec] = [
    GateSpec(
        id="topic1-section1",
        topic="Topic 1",
        section="Section 1",
        gate_label="Gate 01 Variant A",
        learner_title="Computing Concepts",
        syllabus_focus="Topic 1: computing concepts and application skills; learners must use correct terminology before tool work.",
        learner_task="Build a 12-term concept ladder, then answer short scenario prompts without guessing.",
        lecturer_assessment="Mark for correct terminology, plain-language explanation, and whether the learner can link each term to a real computer task.",
        leak_code="THEORY_RECALL",
        evidence=["12-term concept ladder", "three short scenario answers", "one-minute oral terminology check"],
        progression=["Guided recovery: remove wrong or vague terms", "Supported application: choose the best definition from close distractors", "Independent exam proof: explain why the term fits the scenario"],
        primary_sources=[src("Section 1 Weak Learner Guide", topic1 / "Section 1" / "CPN5_Topic1_Section1_Computing_Concepts_Weak_Learner_Guide.docx", "primary")],
        support_sources=SUPPORT_SOURCES[1:],
        assessment_sources=[],
        data_folders=[],
    ),
    GateSpec(
        id="topic1-section2",
        topic="Topic 1",
        section="Section 2",
        gate_label="Gate 01 Variant B",
        learner_title="Systems Technologies",
        syllabus_focus="Topic 1: system parts, hardware, software, input, processing, output, and storage.",
        learner_task="Match system parts to scenario clues, then justify the role each part plays.",
        lecturer_assessment="Mark role accuracy and whether the student explains function rather than memorising disconnected labels.",
        leak_code="THEORY_RECALL",
        evidence=["systems role table", "five clue-to-part justifications", "correction note"],
        progression=["Guided recovery: remove wrong system role", "Supported application: match the role to the clue", "Independent exam proof: justify the match using the scenario"],
        primary_sources=[src("Section 2 Weak Learner Guide", topic1 / "Section 2" / "CPN5_Topic1_Section2_Systems_Technologies_Weak_Learner_Guide.docx", "primary")],
        support_sources=SUPPORT_SOURCES[1:],
        assessment_sources=[],
        data_folders=[],
    ),
    GateSpec(
        id="topic1-section3",
        topic="Topic 1",
        section="Section 3",
        gate_label="Gate 02 Variant",
        learner_title="Operating System and File Management",
        syllabus_focus="Topic 1: file operations, folder structure, saving, naming, and verification discipline.",
        learner_task="Complete a file-control drill: identify, rename, copy, move, compress, and prove the final folder state.",
        lecturer_assessment="Mark exact filenames, extensions, folder paths, before/after proof, and copy-vs-move explanation.",
        leak_code="FILE_MGMT",
        evidence=["folder screenshot", "before/after file list", "copy-vs-move explanation"],
        progression=["Guided recovery: identify the required file action", "Supported application: execute the action exactly", "Independent exam proof: verify path, name, and extension"],
        primary_sources=[
            src("Section 3 Weak Learner Guide", topic1 / "Section 3" / "CPN5_Topic1_Section3_OS_File_Management_Weak_Learner_Guide.docx", "primary"),
            src("Section 3 Worked Example", topic1 / "Section 3" / "CPN5_Topic1_Section3B_File_Management_Worked_Example_CBT_Guide_v3.docx", "primary"),
        ],
        support_sources=[SUPPORT_SOURCES[3]],
        assessment_sources=[],
        data_folders=["1_3 DATA FILES"],
    ),
    GateSpec(
        id="topic1-section4",
        topic="Topic 1",
        section="Section 4",
        gate_label="Gate 03 Variant A",
        learner_title="Word Processing Foundations and Layout",
        syllabus_focus="Topic 1: word processing concepts, page setup, formatting, layout, and object controls.",
        learner_task="Produce a clean Word document from instructions, showing page setup, formatting, and object control.",
        lecturer_assessment="Mark command choice, document structure, layout accuracy, object control, and visible correction discipline.",
        leak_code="WORD_LAYOUT",
        evidence=["finished Word output", "layout proof", "object/control proof"],
        progression=["Guided recovery: identify the Word tool", "Supported application: apply the command accurately", "Independent exam proof: verify output against instruction"],
        primary_sources=[
            src("4A Foundations", topic1 / "Section 4" / "CPN5_Topic1_Section4A_Word_Processing_Foundations_CBT_Guide.docx", "primary"),
            src("4B Formatting and Layout", topic1 / "Section 4" / "CPN5_Topic1_Section4B_Word_Processing_Formatting_Page_Layout_CBT_Guide.docx", "primary"),
            src("4C Objects and Controls", topic1 / "Section 4" / "CPN5_Topic1_Section4C_Word_Processing_Objects_Professional_Controls_CBT_Guide.docx", "primary"),
        ],
        support_sources=[SUPPORT_SOURCES[0], SUPPORT_SOURCES[3]],
        assessment_sources=[],
        data_folders=["1_4 DATA FILES"],
    ),
    GateSpec(
        id="topic1-section5",
        topic="Topic 1",
        section="Section 5",
        gate_label="Gate 03 Variant B",
        learner_title="Mail Merge and External Data",
        syllabus_focus="Topic 1: integration between word processing documents and external data sources.",
        learner_task="Complete the merge path: choose source, insert fields, preview records, finish output, and verify.",
        lecturer_assessment="Mark data-source selection, field placement, preview discipline, final output, and print/output readiness.",
        leak_code="MAIL_MERGE",
        evidence=["merge source proof", "field insertion proof", "final merged document"],
        progression=["Guided recovery: identify source and output", "Supported application: insert merge fields correctly", "Independent exam proof: finish and verify merge output"],
        primary_sources=[
            src("Mail Merge Guide", topic1 / "Section 4" / "CPN5_Topic1_Section5_Mail_Merge_External_Data_CBT_Guide.docx", "primary"),
            src("Mail Merge Worked Example", topic1 / "Section 4" / "CPN5_Topic1_Section5B_Mail_Merge_Worked_Example_CBT_Guide.docx", "primary"),
        ],
        support_sources=[SUPPORT_SOURCES[0], SUPPORT_SOURCES[3]],
        assessment_sources=[],
        data_folders=["1_5 DATA FILES"],
    ),
    GateSpec(
        id="topic1-section6",
        topic="Topic 1",
        section="Section 6",
        gate_label="Gate 04 Variant",
        learner_title="Spreadsheet Foundations to Formulas",
        syllabus_focus="Topic 1: spreadsheet basics, editing, formatting, formula logic, functions, and output checking.",
        learner_task="Complete formula and function drills, then submit a workbook with formula evidence and checked results.",
        lecturer_assessment="Mark formulas, function choice, copied references, data handling, formatting, and verification comments.",
        leak_code="EXCEL_FUNCTIONS",
        evidence=["formula workbook", "function explanation", "challenge workbook"],
        progression=["Guided recovery: identify the calculation", "Supported application: choose formula or function", "Independent exam proof: copy, check, and explain the result"],
        primary_sources=[
            src("6A Spreadsheet Foundations", topic1 / "Section 6" / "CPN5_Topic1_Section6A_Spreadsheet_Foundations_CBT_Guide.docx", "primary"),
            src("6A Worked Example", topic1 / "Section 6" / "CPN5_Topic1_Section6A1_Spreadsheet_Foundations_Worked_Example_CBT_Guide.docx", "primary"),
            src("6B Editing Formatting Data", topic1 / "Section 6" / "CPN5_Topic1_Section6B_Spreadsheet_Editing_Formatting_Data_Handling_CBT_Guide.docx", "primary"),
            src("6C Formula Function Exam Logic", topic1 / "Section 6" / "CPN5_Topic1_Section6C_Spreadsheet_Formulas_Functions_Exam_Logic_CBT_Guide.docx", "primary"),
        ],
        support_sources=[SUPPORT_SOURCES[0], SUPPORT_SOURCES[3]],
        assessment_sources=[
            src("6A Challenge", topic1 / "Section 6" / "CPN5_Topic1_Section6A2_Spreadsheet_Foundations_Challenge_Test_30_Marks.xlsx", "assessment"),
            src("6B Challenge", topic1 / "Section 6" / "CPN5_Topic1_Section6B2_Spreadsheet_Editing_Formatting_Data_Handling_Challenge_Test_30_Marks.docx", "assessment"),
            src("6C Integrated Challenge", topic1 / "Section 6" / "CPN5_Topic1_Section6C2_Integrated_Spreadsheet_Challenge_Test_100_Marks.xlsx", "assessment"),
        ],
        data_folders=["1_6 DATA FILES"],
    ),
    GateSpec(
        id="topic1-section7",
        topic="Topic 1",
        section="Section 7",
        gate_label="Gate 05 Variant",
        learner_title="Notebook and File Management Integration",
        syllabus_focus="Topic 1: integrated application skills, notebook evidence, and file-management proof.",
        learner_task="Create structured notebook/file evidence and prove that it can be found again quickly.",
        lecturer_assessment="Mark notebook structure, file naming, evidence placement, retrieval speed, and explanation quality.",
        leak_code="FILE_MGMT",
        evidence=["notebook proof", "file management proof", "integration output"],
        progression=["Guided recovery: identify evidence required", "Supported application: place proof correctly", "Independent exam proof: retrieve and explain the proof"],
        primary_sources=[
            src("7A Integration Guide", topic1 / "Section 7" / "CPN5_Topic1_Section7A_Notebook_File_Management_Integration_100_Marks_CBT_Guide.docx", "primary"),
            src("7B Worked Example", topic1 / "Section 7" / "CPN5_Topic1_Section7B_Notebook_File_Management_Worked_Example_CBT_Guide.docx", "primary"),
        ],
        support_sources=[SUPPORT_SOURCES[3]],
        assessment_sources=[],
        data_folders=["1_7 DATA FILES"],
    ),
    GateSpec(
        id="topic1-section8",
        topic="Topic 1",
        section="Section 8",
        gate_label="Gate 06 Variant",
        learner_title="Topic 1 Consolidation",
        syllabus_focus="Topic 1: consolidate concepts, word processing, mail merge, spreadsheets, notebook, and file management.",
        learner_task="Complete a revision map that identifies weak links, recovery action, and final readiness evidence.",
        lecturer_assessment="Mark honesty of weakness diagnosis, correctness of selected recovery action, and readiness proof.",
        leak_code="INSTRUCTION_CONTROL",
        evidence=["revision map", "weakness list", "next-action plan"],
        progression=["Guided recovery: find the weak area", "Supported application: choose the correction path", "Independent exam proof: prove readiness"],
        primary_sources=[src("Topic 1 Consolidation Map", topic1 / "Section 8" / "CPN5_Topic1_Section8_Topic1_Consolidation_Revision_Map_CBT_Guide.docx", "primary")],
        support_sources=SUPPORT_SOURCES,
        assessment_sources=[],
        data_folders=["1_8 DATA FILES", "SampleExam PAPER A_DATA"],
    ),
    GateSpec(
        id="topic1-mastery",
        topic="Topic 1",
        section="Mastery",
        gate_label="Topic 1 Mastery Gate",
        learner_title="Topic 1 Ultimate Mastery",
        syllabus_focus="Topic 1: full-topic practical and concept readiness under a 300-mark structure.",
        learner_task="Complete the mastery assessment and submit a readiness decision with corrected leak areas.",
        lecturer_assessment="Use the tracker to score readiness, identify leaks, and decide whether the learner can progress.",
        leak_code="TIME_DISCIPLINE",
        evidence=["mastery script", "rubric tracker", "readiness decision"],
        progression=["Guided recovery: isolate weak sections", "Supported application: close repeated leaks", "Independent exam proof: complete mastery proof"],
        primary_sources=[
            src("Mastery Assessment 300 Marks", topic1 / "Mastery Assessment" / "CPN5_Topic1_Ultimate_Mastery_Assessment_300_Marks.docx", "primary"),
            src("Master Readiness Framework", topic1 / "Mastery Assessment" / "CPN5_Topic1_Master_Map_Ultimate_Readiness_Framework.docx", "primary"),
        ],
        support_sources=[src("Rubric Tracker", topic1 / "Mastery Assessment" / "CPN5_Topic1_Source_Data_and_Rubric_Tracker.xlsx", "support")],
        assessment_sources=PAST_PAPERS[:4],
        data_folders=["SampleExam PAPER A_DATA"],
    ),
    GateSpec(
        id="topic2-section1a",
        topic="Topic 2",
        section="Section 1A",
        gate_label="Topic 2 Gate A",
        learner_title="Network Types and Coverage",
        syllabus_focus="Topic 2: networking and communication skills at non-technical to low-technical depth.",
        learner_task="Classify LAN, MAN, WAN, and Internet scenarios by coverage clue before choosing an answer.",
        lecturer_assessment="Mark coverage clue reading, classification accuracy, and explanation discipline.",
        leak_code="THEORY_RECALL",
        evidence=["coverage-clue table", "worked example response", "challenge response"],
        progression=["Guided recovery: remove wrong network type", "Supported application: match coverage clue", "Independent exam proof: justify the classification"],
        primary_sources=[
            src("1A Network Types Guide", topic2 / "Section_1" / "Section_1A" / "CPN5_Topic2_Section1_1A_A_Network_Types_Coverage_CBT_Guide.docx", "primary"),
            src("1A Worked Examples", topic2 / "Section_1" / "Section_1A" / "CPN5_Topic2_Section1_1A_B_Worked_Examples_LAN_MAN_WAN_CBT_Guide.docx", "primary"),
        ],
        support_sources=[SUPPORT_SOURCES[2]],
        assessment_sources=[src("1A Challenge Test", topic2 / "Section_1" / "Section_1A" / "CPN5_Topic2_Section1_1A_C_Challenge_Test.docx", "assessment")],
        data_folders=[],
    ),
    GateSpec(
        id="topic2-section1b",
        topic="Topic 2",
        section="Section 1B",
        gate_label="Topic 2 Gate B",
        learner_title="Network Architectures",
        syllabus_focus="Topic 2: network components, architectures, and communication roles.",
        learner_task="Identify the network architecture or component from scenario behaviour, then justify the role.",
        lecturer_assessment="Mark scenario interpretation, device/component role, and architecture explanation.",
        leak_code="THEORY_RECALL",
        evidence=["architecture table", "component role answer", "40-mark challenge"],
        progression=["Guided recovery: remove wrong component", "Supported application: match component to role", "Independent exam proof: justify with scenario evidence"],
        primary_sources=[
            src("1B Network Architectures Guide", topic2 / "Section_1" / "Section_1B" / "CPN5_Topic2_Section1B_Network_Architectures_CBT_Guide.docx", "primary"),
            src("1B Worked Examples", topic2 / "Section_1" / "Section_1B" / "CPN5_Topic2_Section1B1_Worked_Examples_Network_Architectures_CBT_Guide.docx", "primary"),
        ],
        support_sources=[SUPPORT_SOURCES[2]],
        assessment_sources=[src("1B Challenge Test", topic2 / "Section_1" / "Section_1B" / "CPN5_Topic2_Section1B2_Network_Architectures_Challenge_Test_40_Marks.docx", "assessment")],
        data_folders=[],
    ),
    GateSpec(
        id="topic2-section2",
        topic="Topic 2",
        section="Section 2",
        gate_label="Topic 2 Gate C",
        learner_title="Networks in the Digital Era",
        syllabus_focus="Topic 2: network use cases, e-concepts, communication benefits, and digital-era reasoning.",
        learner_task="Explain why networks are used in a scenario and separate benefit, risk, and purpose.",
        lecturer_assessment="Mark use-case reasoning, correct e-concept language, and scenario justification.",
        leak_code="INSTRUCTION_CONTROL",
        evidence=["e-concept summary", "network-use case table", "challenge response"],
        progression=["Guided recovery: identify the network purpose", "Supported application: match reason to use case", "Independent exam proof: defend benefit and risk"],
        primary_sources=[
            src("2A Digital Era Guide", topic2 / "Section_2" / "CPN5_Topic2_Section2A_Networks_Digital_Era_CBT_Guide_REGENERATED.docx", "primary"),
            src("2B Reasons for Networks Guide", topic2 / "Section_2" / "CPN5_Topic2_Section2B_Reasons_for_Using_Networks_CBT_Guide.docx", "primary"),
        ],
        support_sources=[SUPPORT_SOURCES[2]],
        assessment_sources=[
            src("2A Challenge", topic2 / "Section_2" / "CPN5_Topic2_Section2A2_E_Concepts_Digital_Era_Challenge_Test_30_Marks_EXPANDED.docx", "assessment"),
            src("2B Challenge", topic2 / "Section_2" / "CPN5_Topic2_Section2B2_Reasons_for_Using_Networks_Challenge_Test_40_Marks.docx", "assessment"),
        ],
        data_folders=["3_1 DATA FILES", "3_3 DATA FILES", "3_4 DATA FILES", "3_6 DATA FILES"],
    ),
    GateSpec(
        id="topic2-mastery",
        topic="Topic 2",
        section="Mastery",
        gate_label="Topic 2 Mastery Gate",
        learner_title="Networking and Communication Mastery",
        syllabus_focus="Topic 2: consolidate network classifications, architectures, uses, and digital communication reasoning.",
        learner_task="Complete the Topic 2 mastery path and produce a correction map for all repeated leaks.",
        lecturer_assessment="Mark concept accuracy, scenario justification, and whether the learner can correct repeated leak types.",
        leak_code="TIME_DISCIPLINE",
        evidence=["150-mark mastery", "revision map", "leak correction table"],
        progression=["Guided recovery: isolate wrong concept", "Supported application: correct scenario matching", "Independent exam proof: sustain timed explanation"],
        primary_sources=[
            src("Topic 2 Mastery 150 Marks", topic2 / "Section_2" / "CPN5_Topic2_Mastery_Assessment_150_Marks.docx", "primary"),
            src("Topic 2 Consolidation Map", topic2 / "Section_2" / "CPN5_Topic2_Section3_Consolidation_Revision_Map.docx", "primary"),
        ],
        support_sources=SUPPORT_SOURCES[2:],
        assessment_sources=TOPIC2_MASTERY_PAST_PAPERS,
        data_folders=["3_1 DATA FILES", "3_3 DATA FILES", "3_4 DATA FILES", "3_6 DATA FILES"],
    ),
    GateSpec(
        id="topic4-section1a",
        topic="Topic 4",
        section="Section 1A",
        gate_label="Topic 4 Gate A",
        learner_title="Internet Applications and Plugins",
        syllabus_focus="Topic 4: internet and communication skills, including software and services that render internet use practical.",
        learner_task="Classify an internet application or plugin by purpose, scenario clue, and user need.",
        lecturer_assessment="Mark correct application/plugin identification, scenario justification, and whether the learner avoids memorised one-word answers.",
        leak_code="THEORY_RECALL",
        evidence=["application-purpose table", "worked example corrections", "30-mark challenge response"],
        progression=["Guided recovery: remove wrong application or plugin", "Supported application: match the use case to the tool", "Independent exam proof: justify the choice using scenario evidence"],
        primary_sources=[TOPIC4_SOURCES["1a_guide"], TOPIC4_SOURCES["1a_worked"]],
        support_sources=[SUPPORT_SOURCES[2]],
        assessment_sources=[TOPIC4_SOURCES["1a_challenge"]],
        data_folders=[],
    ),
    GateSpec(
        id="topic4-section1b",
        topic="Topic 4",
        section="Section 1B",
        gate_label="Topic 4 Gate B",
        learner_title="Internet Applications and Web Generations",
        syllabus_focus="Topic 4: internet communication skills and how internet services change user behaviour and interaction.",
        learner_task="Read a web-use scenario and explain which generation or application behaviour is being shown.",
        lecturer_assessment="Mark scenario clue reading, correct classification, and quality of explanation.",
        leak_code="INSTRUCTION_CONTROL",
        evidence=["web-generation clue table", "scenario paragraph", "lecturer oral check"],
        progression=["Guided recovery: remove wrong generation or behaviour", "Supported application: match the behaviour clue", "Independent exam proof: explain what changed for the user"],
        primary_sources=[TOPIC4_SOURCES["1b_guide"]],
        support_sources=[SUPPORT_SOURCES[2]],
        assessment_sources=[],
        data_folders=[],
    ),
    GateSpec(
        id="topic4-section1c",
        topic="Topic 4",
        section="Section 1C",
        gate_label="Topic 4 Gate C",
        learner_title="Social Platforms and Multimedia Challenge",
        syllabus_focus="Topic 4: social network use, multimedia communication, and responsible internet participation.",
        learner_task="Use the challenge prompts to classify platform purpose, multimedia use, and safe digital choices.",
        lecturer_assessment="Mark terminology, platform-purpose classification, and whether the learner can justify safe use.",
        leak_code="THEORY_RECALL",
        evidence=["30-mark challenge response", "platform-purpose correction", "safe-use explanation"],
        progression=["Guided recovery: identify the platform category", "Supported application: match platform to purpose", "Independent exam proof: justify multimedia or safe-use decision"],
        primary_sources=[TOPIC4_SOURCES["1c_challenge"]],
        support_sources=[SUPPORT_SOURCES[2]],
        assessment_sources=[TOPIC4_SOURCES["1c_challenge"]],
        data_folders=[],
    ),
    GateSpec(
        id="topic4-section2a",
        topic="Topic 4",
        section="Section 2A",
        gate_label="Topic 4 Gate D",
        learner_title="Internet Service Technologies",
        syllabus_focus="Topic 4: software and services involved in rendering internet access and communication.",
        learner_task="Identify the internet service technology in a scenario and explain what role it performs.",
        lecturer_assessment="Mark service role, correct term use, and whether the learner separates service, device, and user action.",
        leak_code="THEORY_RECALL",
        evidence=["service-role table", "worked example response", "35-mark challenge response"],
        progression=["Guided recovery: remove wrong service term", "Supported application: match service to role", "Independent exam proof: explain why that service fits the scenario"],
        primary_sources=[TOPIC4_SOURCES["2a_guide"], TOPIC4_SOURCES["2a_worked"]],
        support_sources=[SUPPORT_SOURCES[2]],
        assessment_sources=[TOPIC4_SOURCES["2a_challenge"]],
        data_folders=[],
    ),
    GateSpec(
        id="topic4-section2b",
        topic="Topic 4",
        section="Section 2B",
        gate_label="Topic 4 Gate E",
        learner_title="Website Types: Static and Dynamic",
        syllabus_focus="Topic 4: internet communication tools and website behaviour at a non-technical to low-technical level.",
        learner_task="Classify websites as static or dynamic from behaviour clues and explain the evidence.",
        lecturer_assessment="Mark classification, clue selection, and whether the explanation fits the website behaviour.",
        leak_code="INSTRUCTION_CONTROL",
        evidence=["static/dynamic classification table", "worked example corrections", "40-mark challenge response"],
        progression=["Guided recovery: remove wrong website type", "Supported application: match behaviour clue", "Independent exam proof: justify classification with evidence"],
        primary_sources=[TOPIC4_SOURCES["2b_guide"], TOPIC4_SOURCES["2b_worked"]],
        support_sources=[SUPPORT_SOURCES[2]],
        assessment_sources=[TOPIC4_SOURCES["2b_challenge"]],
        data_folders=[],
    ),
    GateSpec(
        id="topic4-section2c",
        topic="Topic 4",
        section="Section 2C",
        gate_label="Topic 4 Gate F",
        learner_title="Location, Mobile, and E-commerce",
        syllabus_focus="Topic 4: internet-enabled services, mobile access, location-aware use, and e-commerce decisions.",
        learner_task="Read a mobile/e-commerce scenario and classify the location, mobile, or transaction service being used.",
        lecturer_assessment="Mark concept distinction, scenario clue use, and whether the learner can explain user benefit and risk.",
        leak_code="INSTRUCTION_CONTROL",
        evidence=["mobile/e-commerce scenario table", "worked example response", "40-mark challenge response"],
        progression=["Guided recovery: remove wrong service category", "Supported application: match service to user action", "Independent exam proof: justify benefit and risk"],
        primary_sources=[TOPIC4_SOURCES["2c_guide"], TOPIC4_SOURCES["2c_worked"]],
        support_sources=[SUPPORT_SOURCES[2]],
        assessment_sources=[TOPIC4_SOURCES["2c_challenge"]],
        data_folders=[],
    ),
    GateSpec(
        id="topic4-section3a",
        topic="Topic 4",
        section="Section 3A",
        gate_label="Topic 4 Gate G",
        learner_title="Sources of Information on the Internet",
        syllabus_focus="Topic 4: access, manage, integrate, evaluate, and create information using internet sources.",
        learner_task="Evaluate internet information sources for usefulness, reliability, and scenario fit.",
        lecturer_assessment="Mark source evaluation, reliability reasoning, and whether the learner can reject weak sources with evidence.",
        leak_code="VERIFICATION_DISCIPLINE",
        evidence=["source evaluation table", "worked example correction", "35-mark challenge response"],
        progression=["Guided recovery: identify weak source clues", "Supported application: select the better source", "Independent exam proof: justify reliability and usefulness"],
        primary_sources=[TOPIC4_SOURCES["3a_guide"], TOPIC4_SOURCES["3a_worked"]],
        support_sources=[SUPPORT_SOURCES[2]],
        assessment_sources=[TOPIC4_SOURCES["3a_challenge"]],
        data_folders=[],
    ),
    GateSpec(
        id="topic4-section3b",
        topic="Topic 4",
        section="Section 3B",
        gate_label="Topic 4 Gate H",
        learner_title="Search Queries and Website Evaluation",
        syllabus_focus="Topic 4: use the World Wide Web to obtain information, control search results, evaluate website quality, and avoid plagiarism.",
        learner_task="Choose the correct search query type or operator, then evaluate a website using authority, accuracy, objectivity, and currency.",
        lecturer_assessment="Mark query control, operator choice, website-evaluation criteria, and whether the learner can explain plagiarism risk in plain language.",
        leak_code="VERIFICATION_DISCIPLINE",
        evidence=["search operator table", "website evaluation paragraph", "45-mark challenge response"],
        progression=["Guided recovery: identify the search need", "Supported application: choose the correct operator or evaluation criterion", "Independent exam proof: justify the query and website decision"],
        primary_sources=[TOPIC4_SOURCES["3b_guide"], TOPIC4_SOURCES["3b_worked"]],
        support_sources=[SUPPORT_SOURCES[2]],
        assessment_sources=[TOPIC4_SOURCES["3b_challenge"]],
        data_folders=[],
    ),
    GateSpec(
        id="topic4-section4",
        topic="Topic 4",
        section="Section 4",
        gate_label="Topic 4 Gate I",
        learner_title="Topic 4 Consolidation and Revision Map",
        syllabus_focus="Topic 4: consolidate internet applications, internet service technologies, sources of information, search queries, and website evaluation.",
        learner_task="Build a revision map that links each Topic 4 keyword to a scenario clue, common wrong answer, and correction rule.",
        lecturer_assessment="Mark whether the learner connects definitions, examples, and scenario clues instead of listing labels without reasons.",
        leak_code="INSTRUCTION_CONTROL",
        evidence=["Topic 4 revision map", "keyword correction bank", "scenario clue table"],
        progression=["Guided recovery: find the weak Topic 4 block", "Supported application: correct the clue-to-concept match", "Independent exam proof: explain the answer path across sections"],
        primary_sources=[TOPIC4_SOURCES["section4_consolidation"]],
        support_sources=SUPPORT_SOURCES[2:],
        assessment_sources=[TOPIC4_SOURCES["3a_challenge"], TOPIC4_SOURCES["3b_challenge"], *RECENT_N5_EXAM_PATTERN_SOURCES],
        data_folders=[],
    ),
    GateSpec(
        id="topic4-mastery",
        topic="Topic 4",
        section="Mastery",
        gate_label="Topic 4 Mastery Gate",
        learner_title="Internet and Communication Skills Mastery",
        syllabus_focus="Topic 4: final readiness across syllabus blocks 4.1, 4.2, and 4.3 using theory, scenarios, and integrated search evaluation.",
        learner_task="Complete the 150-mark mastery assessment and produce a learning-path decision from the repeated leak categories.",
        lecturer_assessment="Use the mastery score, scenario explanations, and leak evidence to decide whether the learner progresses or returns to a targeted Topic 4 gate.",
        leak_code="TIME_DISCIPLINE",
        evidence=["150-mark mastery script", "leak correction table", "lecturer readiness decision"],
        progression=["Guided recovery: isolate the weakest Topic 4 block", "Supported application: close repeated search, service, or evaluation leaks", "Independent exam proof: sustain timed scenario reasoning across Topic 4"],
        primary_sources=[TOPIC4_SOURCES["section4_consolidation"]],
        support_sources=SUPPORT_SOURCES[2:],
        assessment_sources=[TOPIC4_SOURCES["mastery_150"], *RECENT_N5_EXAM_PATTERN_SOURCES],
        data_folders=[],
    ),
    GateSpec(
        id="topic5-emerging-tech",
        topic="Topic 5",
        section="Section 1A",
        gate_label="Topic 5 Gate A",
        learner_title="Emerging Technology Scenario Control",
        syllabus_focus="Topic 5 extends syllabus-safe ICT theory into emerging technologies, real scenario consequences, and exam wording discipline.",
        learner_task="Build a guided emerging-technology scenario table, then explain the benefit, risk, and best-fit use case without buzzword answers.",
        lecturer_assessment="Mark whether the learner can separate definition, impact, and scenario fit before moving from guided recall into exam explanation.",
        leak_code="THEORY_EXPLANATION",
        evidence=[
            "emerging-technology scenario table",
            "three benefit-risk-use case explanations",
            "one corrected weak buzzword answer",
        ],
        progression=[
            "Guided recovery: remove vague technology labels and unsupported claims",
            "Supported application: choose the best technology from close scenario distractors",
            "Independent exam proof: justify impact, risk, and use case in examiner language",
        ],
        primary_sources=[
            src("Topic 5 1A Emerging Tech Guide", topic5 / "CPN5_T5_1A_EmergingTech_Guide_SAFE_B1.docx", "primary"),
            src("Topic 5 1A Emerging Tech Worked Example", topic5 / "CPN5_T5_1A1_EmergingTech_Worked_SAFE_B1.docx", "primary"),
        ],
        support_sources=[
            src("Topic 5 Concept Atlas", topic5 / "CPN5_T5_ConceptAtlas_SAFE_A1.docx", "support"),
            src("Topic 5 Compare Matrix", topic5 / "CPN5_T5_CompareMatrix_SAFE_A1.docx", "support"),
        ],
        assessment_sources=[
            src("Topic 5 Emerging Tech Scenario Lab", topic5 / "CPN5_T5_1A2_EmergingTech_ScenarioLab_SAFE_B1.docx", "assessment"),
            src("Topic 5 Emerging Tech Challenge", topic5 / "CPN5_T5_1A3_EmergingTech_Challenge_SAFE_B2.docx", "assessment"),
            *RECENT_N5_EXAM_PATTERN_SOURCES,
        ],
        data_folders=[],
    ),
    GateSpec(
        id="topic5-ict-impact",
        topic="Topic 5",
        section="Section 1B",
        gate_label="Topic 5 Gate B",
        learner_title="ICT Impact and Human Decision Control",
        syllabus_focus="Topic 5 moves ICT impact beyond recall: learners must evaluate social, workplace, ethical, and prevention consequences in context.",
        learner_task="Compare ICT impact claims, identify the human consequence, then write a short prevention or ethical decision response.",
        lecturer_assessment="Mark impact reasoning, ethical wording, and whether the learner can recommend a defensible prevention action from the scenario.",
        leak_code="COMMUNICATION_THEORY",
        evidence=[
            "ICT impact compare matrix",
            "two scenario impact paragraphs",
            "one ethical or prevention recommendation",
        ],
        progression=[
            "Guided recovery: remove one-sided impact statements",
            "Supported application: choose the strongest consequence from similar distractors",
            "Independent exam proof: defend a prevention or ethical action with scenario evidence",
        ],
        primary_sources=[
            src("Topic 5 1B ICT Impact Guide", topic5 / "CPN5_T5_1B_ICTImpact_Guide_SAFE_B2.docx", "primary"),
            src("Topic 5 1B ICT Impact Worked Example", topic5 / "CPN5_T5_1B1_ICTImpact_Worked_SAFE_B2.docx", "primary"),
            src("Topic 5 Discussion Builder", topic5 / "CPN5_T5_MB3_DiscussionBuilder_SAFE_REGEN_G3.docx", "primary"),
        ],
        support_sources=[
            src("Topic 5 Master Guide", topic5 / "CPN5_T5_MasterGuide_SAFE_A1.docx", "support"),
            src("Topic 5 Ethics Guide", topic5 / "CPN5_T5_MB7_3A_ICT_Ethics_Guide_SAFE_E1.docx", "support"),
        ],
        assessment_sources=[
            src("Topic 5 ICT Impact Challenge", topic5 / "CPN5_T5_MB3_1B2_ICTImpact_Challenge_SAFE_REGEN_G3.docx", "assessment"),
            src("Topic 5 Ethics Challenge", topic5 / "CPN5_T5_MB7_3A2_ICT_Ethics_Challenge_SAFE_E1.docx", "assessment"),
            *RECENT_N5_EXAM_PATTERN_SOURCES,
        ],
        data_folders=[],
    ),
    GateSpec(
        id="topic5-human-impact-discussion",
        topic="Topic 5",
        section="Section 1B extension",
        gate_label="Topic 5 Gate C",
        learner_title="Human ICT Impact Debate Control",
        syllabus_focus="Topic 5 human-impact reasoning: learners must turn debate claims into balanced examiner arguments with evidence.",
        learner_task="Build a two-sided ICT impact debate answer, identify the human consequence, and write a final defensible judgement.",
        lecturer_assessment="Mark balance, evidence use, and whether the learner can explain a human consequence without opinion-only wording.",
        leak_code="COMMUNICATION_THEORY",
        evidence=[
            "two-sided human impact debate table",
            "balanced judgement paragraph",
            "one corrected opinion-only answer",
        ],
        progression=[
            "Guided recovery: remove opinion-only claims",
            "Supported application: choose the strongest evidence-backed human consequence",
            "Independent exam proof: defend a balanced judgement in examiner language",
        ],
        primary_sources=[
            src("Topic 5 Human Race Debate", topic5 / "CPN5_T5_MB3_HumanRaceDebate_SAFE_REGEN_G3.docx", "primary"),
        ],
        support_sources=[
            src("Topic 5 Discussion Builder", topic5 / "CPN5_T5_MB3_DiscussionBuilder_SAFE_REGEN_G3.docx", "support"),
        ],
        assessment_sources=[
            src("Topic 5 ICT Impact Challenge", topic5 / "CPN5_T5_MB3_1B2_ICTImpact_Challenge_SAFE_REGEN_G3.docx", "assessment"),
            *RECENT_N5_EXAM_PATTERN_SOURCES,
        ],
        data_folders=[],
    ),
    GateSpec(
        id="topic5-cybercriminal-methods",
        topic="Topic 5",
        section="Section 2A",
        gate_label="Topic 5 Gate D",
        learner_title="Cybercriminal Methods Scenario Decoder",
        syllabus_focus="Topic 5 cybercrime foundations: learners must recognise methods from scenario clues before naming the threat.",
        learner_task="Decode a cybercrime scenario, classify the cybercriminal method, and explain the evidence clue that proves the choice.",
        lecturer_assessment="Mark method classification, scenario clue use, and whether the learner avoids broad crime labels.",
        leak_code="THEORY_EXPLANATION",
        evidence=[
            "cybercriminal method decoder",
            "scenario clue explanation",
            "method-vs-effect correction note",
        ],
        progression=[
            "Guided recovery: remove broad cybercrime labels",
            "Supported application: match the method to the scenario clue",
            "Independent exam proof: justify the method and likely consequence under time",
        ],
        primary_sources=[
            src("Topic 5 2A Cybercrime Guide", topic5 / "CPN5_T5_MB4_2A_CybercrimeGuide_RENAME_J1.docx", "primary"),
            src("Topic 5 2A Cybercriminal Matrix", topic5 / "CPN5_T5_MB4_2A1_CybercriminalMatrix_RENAME_J1.docx", "primary"),
        ],
        support_sources=[src("Topic 5 Master Guide", topic5 / "CPN5_T5_MasterGuide_SAFE_A1.docx", "support")],
        assessment_sources=[
            src("Topic 5 2A Scenario Decoder", topic5 / "CPN5_T5_MB4_2A2_ScenarioDecoder_RENAME_J1.docx", "assessment"),
            *RECENT_N5_EXAM_PATTERN_SOURCES,
        ],
        data_folders=[],
    ),
    GateSpec(
        id="topic5-cybercrime-types",
        topic="Topic 5",
        section="Section 2B",
        gate_label="Topic 5 Gate E",
        learner_title="Cybercrime Type Spotting Control",
        syllabus_focus="Topic 5 cybercrime types: learners must identify the crime pattern and defend the wording precisely.",
        learner_task="Spot the cybercrime type from examples, separate similar distractors, and write a short reason for the chosen type.",
        lecturer_assessment="Mark precise type naming, distractor rejection, and scenario reason quality.",
        leak_code="THEORY_EXPLANATION",
        evidence=[
            "cybercrime type spotting table",
            "two distractor rejection notes",
            "type-and-reason answer paragraph",
        ],
        progression=[
            "Guided recovery: remove mismatched crime types",
            "Supported application: choose between close cybercrime distractors",
            "Independent exam proof: defend the type using exact scenario evidence",
        ],
        primary_sources=[
            src("Topic 5 2B Cybercrime Types Guide", topic5 / "CPN5_T5_MB5_2B_CybercrimeTypes_Guide_SAFE_K1.docx", "primary"),
            src("Topic 5 2B Spot Cybercrime Worked", topic5 / "CPN5_T5_MB5_2B1_SpotCybercrime_Worked_SAFE_K1.docx", "primary"),
        ],
        support_sources=[src("Topic 5 Compare Matrix", topic5 / "CPN5_T5_CompareMatrix_SAFE_A1.docx", "support")],
        assessment_sources=[
            src("Topic 5 2B Cybercrime Types Challenge", topic5 / "CPN5_T5_MB5_2B2_CybercrimeTypes_Challenge_SAFE_K1.docx", "assessment"),
            *RECENT_N5_EXAM_PATTERN_SOURCES,
        ],
        data_folders=[],
    ),
    GateSpec(
        id="topic5-effects-prevention",
        topic="Topic 5",
        section="Section 2C",
        gate_label="Topic 5 Gate F",
        learner_title="Cybercrime Effects and Prevention Control",
        syllabus_focus="Topic 5 prevention: learners must connect effect, prevention control, and technical wording.",
        learner_task="Classify the effect of a cybercrime event, select the prevention control, and explain why that control fits.",
        lecturer_assessment="Mark effect-control fit, prevention precision, and whether the learner avoids generic safety advice.",
        leak_code="COMMUNICATION_THEORY",
        evidence=[
            "effect-to-prevention control table",
            "technical prevention explanation",
            "generic-advice correction note",
        ],
        progression=[
            "Guided recovery: remove generic safety advice",
            "Supported application: match the prevention control to the effect",
            "Independent exam proof: defend the control with precise technical wording",
        ],
        primary_sources=[
            src("Topic 5 2C Effects Prevention Guide", topic5 / "CPN5_T5_2C_Effects_Prevention_Guide_SAFE_D1.docx", "primary"),
            src("Topic 5 2C Prevention Worked", topic5 / "CPN5_T5_2C1_Prevention_Worked_SAFE_D1.docx", "primary"),
        ],
        support_sources=[src("Topic 5 Master Guide", topic5 / "CPN5_T5_MasterGuide_SAFE_A1.docx", "support")],
        assessment_sources=[
            src("Topic 5 2C Effects Prevention Challenge", topic5 / "CPN5_T5_2C2_Effects_Prevention_Challenge_SAFE_D1.docx", "assessment"),
            *RECENT_N5_EXAM_PATTERN_SOURCES,
        ],
        data_folders=[],
    ),
    GateSpec(
        id="topic5-ethics-decisions",
        topic="Topic 5",
        section="Section 3A",
        gate_label="Topic 5 Gate G",
        learner_title="ICT Ethics Decision Discipline",
        syllabus_focus="Topic 5 ethics: learners must choose a defensible ICT decision and explain why it is ethical.",
        learner_task="Read an ICT ethics scenario, identify the decision point, choose the ethical action, and justify it.",
        lecturer_assessment="Mark decision-point recognition, ethical wording, and whether the learner can justify the action simply.",
        leak_code="COMMUNICATION_THEORY",
        evidence=[
            "ICT ethics decision table",
            "ethical action justification",
            "one corrected weak ethics answer",
        ],
        progression=[
            "Guided recovery: remove vague right-or-wrong claims",
            "Supported application: choose the ethical action from close options",
            "Independent exam proof: justify the decision using scenario evidence and technical wording",
        ],
        primary_sources=[
            src("Topic 5 Ethics Guide", topic5 / "CPN5_T5_MB7_3A_ICT_Ethics_Guide_SAFE_E1.docx", "primary"),
            src("Topic 5 3A Ethical Decisions Worked", topic5 / "CPN5_T5_MB7_3A1_Ethical_Decisions_Worked_SAFE_E1.docx", "primary"),
        ],
        support_sources=[src("Topic 5 Master Guide", topic5 / "CPN5_T5_MasterGuide_SAFE_A1.docx", "support")],
        assessment_sources=[
            src("Topic 5 Ethics Challenge", topic5 / "CPN5_T5_MB7_3A2_ICT_Ethics_Challenge_SAFE_E1.docx", "assessment"),
            *RECENT_N5_EXAM_PATTERN_SOURCES,
        ],
        data_folders=[],
    ),
]


STAGED_TOPIC5_GROUPS: list[StagedSourceGroup] = []


def classify_file(path: Path, used_sources: set[str]) -> str:
    rel = n5_rel(path)
    lower = rel.lower()
    if rel in used_sources:
        ref_roles = {ref.relative_path: ref.role for gate in GATES for group in (gate.primary_sources, gate.support_sources, gate.assessment_sources) for ref in group}
        return ref_roles.get(posix(path), "primary")
    if "past_papers/" in lower and "n6" in lower:
        return "exclude"
    if "past_papers/" in lower:
        return "assessment"
    if lower.startswith("cp n5 data files student_s book/"):
        return "data"
    if "recovery_pack/" in lower:
        return "archive"
    if path.parent == N5_ROOT:
        return "support"
    if "text_book/topic_1" in lower or "text_book/topic_2" in lower or "text_book/topic_5" in lower:
        if path.suffix.lower() in {".xlsx", ".accdb", ".jpg", ".png", ".txt", ".onepkg"}:
            return "data"
        return "primary"
    return "archive"


def gate_to_dict(gate: GateSpec) -> dict:
    refs = [*gate.primary_sources, *gate.support_sources, *gate.assessment_sources]
    missing_sources = [ref.relative_path for ref in refs if not source_path(ref).is_file()]
    primary_snippets: list[str] = []
    for ref in gate.primary_sources[:3]:
        primary_snippets.extend(read_docx_snippet(source_path(ref), 8))
    if not primary_snippets:
        primary_snippets = [gate.syllabus_focus, gate.learner_task]

    return {
        "releaseState": "staged" if missing_sources else "ready",
        "missingSources": missing_sources,
        "id": gate.id,
        "topic": gate.topic,
        "section": gate.section,
        "gateLabel": gate.gate_label,
        "learnerTitle": gate.learner_title,
        "syllabusFocus": gate.syllabus_focus,
        "syllabusSnippet": syllabus_snippet(gate.topic, gate.learner_title.split()[0]),
        "primarySnippet": primary_snippets[:24],
        "learnerTask": gate.learner_task,
        "lecturerAssessment": gate.lecturer_assessment,
        "leakCode": gate.leak_code,
        "evidence": gate.evidence,
        "progression": nated_progression(gate.progression),
        "primarySources": [ref.__dict__ for ref in gate.primary_sources],
        "supportSources": [ref.__dict__ for ref in gate.support_sources],
        "assessmentSources": [ref.__dict__ for ref in gate.assessment_sources],
        "dataFolders": gate.data_folders,
    }


def build_manifest(gates: list[dict]) -> list[dict]:
    used_sources = {
        Path(ref["relative_path"]).relative_to(posix(N5_ROOT)).as_posix()
        for gate in gates
        for group in ("primarySources", "supportSources", "assessmentSources")
        for ref in gate[group]
        if ref["relative_path"].startswith(posix(N5_ROOT))
    }
    source_gate_ids: dict[str, list[str]] = {}
    for gate in gates:
        for group in ("primarySources", "supportSources", "assessmentSources"):
            for ref in gate[group]:
                if ref["relative_path"].startswith(posix(N5_ROOT)):
                    rel = Path(ref["relative_path"]).relative_to(posix(N5_ROOT)).as_posix()
                    source_gate_ids.setdefault(rel, []).append(gate["id"])
    entries: list[dict] = []
    for path in sorted(N5_ROOT.rglob("*")):
        if not path.is_file():
            continue
        if is_transient_source(path):
            continue
        rel = n5_rel(path)
        classification = classify_file(path, used_sources)
        promoted_gate_ids = sorted(set(source_gate_ids.get(rel, [])))
        reproducibility_status = "local_verified" if path.exists() else "missing"
        entries.append(
            {
                "relativePath": rel,
                "classification": classification,
                "used": rel in used_sources or classification in {"data", "assessment", "support"},
                "snippetUsed": rel in used_sources and path.suffix.lower() == ".docx",
                "sizeBytes": path.stat().st_size,
                "hash": file_hash(path),
                "reproducibilityStatus": reproducibility_status,
                "severity": "critical" if promoted_gate_ids and reproducibility_status != "local_verified" else "info",
                "artifactIds": ["nated5-learner-gates", "nated5-lecturer-pack", "nated5-content-manifest"] if promoted_gate_ids else [],
                "promotedGateIds": promoted_gate_ids,
            }
        )
    return entries


def build_external_evidence(gates: list[dict]) -> list[dict]:
    refs = {
        ref["relative_path"]: ref
        for gate in gates
        for group in ("primarySources", "supportSources", "assessmentSources")
        for ref in gate[group]
        if ref["relative_path"].startswith("external/")
    }
    entries: list[dict] = []
    for display_path, ref in sorted(refs.items()):
        path = SOURCE_PATH_LOOKUP[display_path]
        entries.append(
            {
                "relativePath": display_path,
                "sourceOrigin": "external",
                "sourceLocatorId": display_path,
                "classification": ref["role"],
                "used": True,
                "snippetUsed": path.suffix.lower() == ".docx",
                "sizeBytes": path.stat().st_size if path.exists() else 0,
                "hash": file_hash(path),
                "reproducibilityStatus": "external_verified" if path.exists() else "external_missing_retained_snippet",
                "severity": "warning" if not path.exists() else "info",
                "artifactIds": ["nated5-learner-gates", "nated5-lecturer-pack", "nated5-content-manifest"],
                "promotedGateIds": sorted(
                    {
                        gate["id"]
                        for gate in gates
                        for group in ("primarySources", "supportSources", "assessmentSources")
                        for source_ref in gate[group]
                        if source_ref["relative_path"] == display_path
                    }
                ),
            }
        )
    return entries


def build_staged_topic5_sources() -> list[dict]:
    groups: list[dict] = []
    for group in STAGED_TOPIC5_GROUPS:
        missing = [ref.relative_path for ref in group.sources if not source_path(ref).exists()]
        snippets: list[str] = []
        for ref in group.sources[:2]:
            snippets.extend(read_docx_snippet(source_path(ref), 2))
        groups.append(
            {
                "id": group.id,
                "topic": group.topic,
                "section": group.section,
                "title": group.title,
                "readiness": group.readiness,
                "warning": group.warning,
                "sources": [ref.__dict__ for ref in group.sources],
                "missingSources": missing,
                "snippetPreview": snippets[:4],
            }
        )
    return groups


def write_json(gates: list[dict], manifest: list[dict], external_evidence: list[dict], staged_topic5_sources: list[dict]) -> None:
    DATA_OUT.parent.mkdir(parents=True, exist_ok=True)
    payload = {
        "generatedAt": datetime.now().isoformat(timespec="seconds"),
        "syllabusSource": posix(SYLLABUS_PATH),
        "sourceRoot": posix(N5_ROOT),
        "strategy": "Extract snippets; do not publish full uploaded source documents unless the gate requires a data file or assessment reference.",
        "gates": gates,
        "manifest": manifest,
        "externalPrimaryEvidence": external_evidence,
        "topic5StagedSources": staged_topic5_sources,
        "pastPaperMastery": {
            "priority": "last",
            "executionWindow": "2 days after core Nated_5 gates are verified",
            "questionTypeRule": "Use recent mastery patterns first: N5 2025, N5 Farming 2023, then 2021 and 2022 papers. Keep 2019 papers historical only.",
            "sources": [ref.__dict__ for ref in PAST_PAPERS],
        },
    }
    DATA_OUT.write_text(json.dumps(payload, indent=2), encoding="utf-8")


def write_html(gates: list[dict], staged_topic5_sources: list[dict]) -> None:
    PUBLIC_OUT.parent.mkdir(parents=True, exist_ok=True)
    cards = []
    for gate in gates:
        snippets = "".join(f"<li>{html.escape(item)}</li>" for item in gate["primarySnippet"][:4])
        evidence = "".join(f"<span>{html.escape(item)}</span>" for item in gate["evidence"])
        progression = "".join(f"<li>{html.escape(item)}</li>" for item in gate["progression"])
        cards.append(
            f"""
            <article class="gate" id="{html.escape(gate['id'])}">
              <div class="gate-top">
                <p>{html.escape(gate['topic'])} / {html.escape(gate['section'])}</p>
                <strong>{html.escape(gate['gateLabel'])}</strong>
              </div>
              <h2>{html.escape(gate['learnerTitle'])}</h2>
              <p class="focus">{html.escape(gate['syllabusFocus'])}</p>
              <h3>Source Snippet</h3>
              <ul>{snippets}</ul>
              <h3>Learner Task</h3>
              <p>{html.escape(gate['learnerTask'])}</p>
              <h3>Lecturer Marking Cue</h3>
              <p>{html.escape(gate['lecturerAssessment'])}</p>
              <div class="chips">{evidence}</div>
              <h3>CBT Progression</h3>
              <ol>{progression}</ol>
              <p class="leak">Leak identifier: {html.escape(gate['leakCode'])}</p>
            </article>
            """
        )
    html_doc = f"""<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Nated 5 Source-Led Gates</title>
  <style>
    :root {{ color-scheme: light; --ink:#0f172a; --muted:#475569; --line:#d7dee8; --warm:#b45309; --green:#047857; --blue:#1d4ed8; }}
    * {{ box-sizing:border-box; }}
    body {{ margin:0; font-family:Arial, Helvetica, sans-serif; background:linear-gradient(180deg,#f8fafc,#fff7ed 48%,#ecfdf5); color:var(--ink); }}
    main {{ max-width:1120px; margin:0 auto; padding:24px 16px 48px; }}
    header {{ border:1px solid white; background:rgba(255,255,255,.94); border-radius:18px; padding:24px; box-shadow:0 18px 45px rgba(180,83,9,.14); }}
    h1 {{ margin:8px 0 12px; font-size:clamp(2rem,7vw,4rem); line-height:.95; }}
    p {{ line-height:1.65; }}
    .meta {{ color:var(--warm); font-weight:800; text-transform:uppercase; letter-spacing:.16em; font-size:.78rem; }}
    .workflow {{ display:grid; gap:12px; grid-template-columns:repeat(auto-fit,minmax(180px,1fr)); margin:18px 0; }}
    .workflow div, .gate {{ border:1px solid var(--line); background:white; border-radius:16px; padding:18px; }}
    .gate {{ margin-top:18px; }}
    .gate-top {{ display:flex; gap:10px; justify-content:space-between; align-items:start; color:var(--muted); text-transform:uppercase; font-size:.74rem; letter-spacing:.12em; }}
    .gate-top p {{ margin:0; }}
    .gate h2 {{ margin:12px 0; font-size:1.55rem; }}
    .gate h3 {{ margin:18px 0 6px; font-size:.82rem; text-transform:uppercase; letter-spacing:.14em; color:var(--green); }}
    .focus {{ border-left:4px solid var(--warm); padding-left:12px; color:#1f2937; }}
    .chips {{ display:flex; flex-wrap:wrap; gap:8px; margin-top:12px; }}
    .chips span {{ border:1px solid #bfdbfe; background:#eff6ff; color:#1e3a8a; border-radius:999px; padding:7px 10px; font-size:.82rem; font-weight:700; }}
    .leak {{ font-weight:800; color:var(--blue); }}
    .staged {{ margin-top:18px; border:1px dashed #f59e0b; background:#fffbeb; border-radius:16px; padding:18px; }}
    .staged ul {{ padding-left:20px; }}
    @media (max-width:640px) {{ .gate-top {{ display:block; }} .gate {{ padding:15px; }} }}
  </style>
</head>
<body>
  <main>
    <header>
      <div class="meta">Computer Practice N5 / Source-led gate library</div>
      <h1>Nated 5 gates built from textbook snippets</h1>
      <p>The full uploaded sources stay out of the learner route. Each gate uses syllabus-aligned snippets, CBT framing, guided recovery to supported application to independent exam proof progression, and lecturer-visible evidence checks.</p>
    </header>
    <section class="workflow">
      <div><strong>Read</strong><p>Start with the extracted source snippet and syllabus focus.</p></div>
      <div><strong>Practise</strong><p>Use the named data folder only where practical evidence is required.</p></div>
      <div><strong>Attempt</strong><p>Submit the exact evidence listed in the gate.</p></div>
      <div><strong>Reflect</strong><p>Leak identifiers drive the next custom learning path.</p></div>
    </section>
    <section class="staged">
      <h2>Topic 5 Staged Source Warnings</h2>
      <p>These repo-local Topic 5 files are ingested into the Sankofa manifest and snippet library, but remain warning-only until their live learner gate, marking script, and leak path are complete.</p>
      <ul>{''.join(f"<li><strong>{html.escape(group['section'])}: {html.escape(group['title'])}</strong> - {html.escape(group['warning'])}</li>" for group in staged_topic5_sources)}</ul>
    </section>
    {''.join(cards)}
  </main>
</body>
</html>
"""
    PUBLIC_OUT.write_text(
        "\n".join(line.rstrip() for line in html_doc.splitlines()) + "\n",
        encoding="utf-8",
    )


def write_manifest_md(manifest: list[dict], gates: list[dict], external_evidence: list[dict], staged_topic5_sources: list[dict]) -> None:
    DOCS_OUT.mkdir(parents=True, exist_ok=True)
    counts: dict[str, int] = {}
    for item in manifest:
        counts[item["classification"]] = counts.get(item["classification"], 0) + 1
    lines = [
        "# Nated 5 Content Manifest",
        "",
        "Strategy: extract syllabus-aligned snippets for learner and lecturer artifacts. Do not publish full uploaded source documents unless they are required as data or assessment references.",
        "",
        "## Classification Counts",
        "",
        "| Classification | Count |",
        "| --- | ---: |",
    ]
    for key in sorted(counts):
        lines.append(f"| {key} | {counts[key]} |")
    lines.extend(["", "## Gate Coverage", "", "| Gate | Primary Sources | Data Folders | Leak |", "| --- | --- | --- | --- |"])
    for gate in gates:
        primary = "<br>".join(ref["label"] for ref in gate["primarySources"])
        data = ", ".join(gate["dataFolders"]) or "None"
        lines.append(f"| {gate['topic']} {gate['section']} - {gate['learnerTitle']} | {primary} | {data} | {gate['leakCode']} |")
    lines.extend(["", "## Topic 5 Staged Warnings", "", "| Section | Staged Source Group | Warning | Files |", "| --- | --- | --- | --- |"])
    for group in staged_topic5_sources:
        files = "<br>".join(f"`{ref['relative_path']}`" for ref in group["sources"])
        lines.append(f"| {group['section']} | {group['title']} | {group['warning']} | {files} |")
    lines.extend(["", "## File Inventory", "", "| Classification | Used | Snippet | File | Size | Hash | Reproducibility | Severity | Promoted Gates |", "| --- | --- | --- | --- | ---: | --- | --- | --- | --- |"])
    for item in manifest:
        lines.append(
            f"| {item['classification']} | {str(item['used']).lower()} | {str(item['snippetUsed']).lower()} | `{item['relativePath']}` | {item['sizeBytes']} | `{item['hash'][:12]}` | {item['reproducibilityStatus']} | {item['severity']} | {', '.join(item['promotedGateIds']) or '-'} |"
        )
    lines.extend(["", "## External Primary Evidence", "", "| Classification | Snippet | File | Locator | Size | Hash | Reproducibility | Severity | Promoted Gates |", "| --- | --- | --- | --- | ---: | --- | --- | --- | --- |"])
    for item in external_evidence:
        lines.append(
            f"| {item['classification']} | {str(item['snippetUsed']).lower()} | `{item['relativePath']}` | `{item['sourceLocatorId']}` | {item['sizeBytes']} | `{item['hash'][:12]}` | {item['reproducibilityStatus']} | {item['severity']} | {', '.join(item['promotedGateIds']) or '-'} |"
        )
    MANIFEST_MD.write_text("\n".join(lines) + "\n", encoding="utf-8")


def write_critic_md(gates: list[dict], manifest: list[dict], external_evidence: list[dict], staged_topic5_sources: list[dict]) -> None:
    gaps = []
    for gate in gates:
        missing = []
        for key in ("primarySources", "evidence", "progression"):
            if not gate[key]:
                missing.append(key)
        if not gate["leakCode"]:
            missing.append("leakCode")
        if missing:
            gaps.append(f"- {gate['id']}: missing {', '.join(missing)}")
    excluded = [item for item in manifest if item["classification"] == "exclude"]
    lines = [
        "# Nated 5 Critic Loop",
        "",
        "## Pass 1 - Syllabus Against Sources",
        "Topic 1 and Topic 2 are directly backed by Nated_5 textbook folders. Topic 4 is backed by supplied primary-evidence DOCX files from OneDrive and the 2026-05-10 Downloads safe files. Topic 5 now starts with the repo-local Emerging Tech and ICT Impact source slice, while later cybercrime, prevention, and ethics files are ingested as explicit staged warnings until live-gate evidence is complete.",
        "",
        "## Pass 2 - Gate Completeness",
        "Every implemented gate has a primary source, learner task, lecturer assessment cue, leak identifier, evidence list, and CBT progression.",
        "",
        "## Pass 3 - Space Control",
        "Generated learner and lecturer artifacts use snippets. Full public source copies are not required for the online route. Topic 4 full DOCX files remain in their source folders and are not copied into public.",
        "",
        "## Gaps",
    ]
    lines.extend(gaps or ["- No gate-level completeness gaps found."])
    lines.extend(["", "## Explicit Exclusions", ""])
    if excluded:
        lines.extend(f"- `{item['relativePath']}`: reserved for Nated_6, not Nated_5." for item in excluded)
    else:
        lines.append("- None.")
    lines.extend(["", "## External Primary Evidence Count", "", f"- Topic 4 external primary/assessment files processed: {len(external_evidence)}"])
    lines.extend(["", "## Topic 5 Warning-Only Groups", ""])
    for group in staged_topic5_sources:
        lines.append(f"- {group['section']} - {group['title']}: {group['warning']}")
    CRITIC_MD.write_text("\n".join(lines) + "\n", encoding="utf-8")


def write_exam_md() -> None:
    lines = [
        "# Nated 5 Exam Mastery Outline",
        "",
        "Priority: last. Execute after the core Nated_5 gates are verified, with a two-day build window.",
        "",
        "## Source Years",
        "",
        "| Year | Sitting | Included Source | Memo |",
        "| --- | --- | --- | --- |",
        "| 2025 | June | 897067923-N220-COMPUTER-PRACTICE-N5-QP-JUNE-2025-tvetpapers-co-za.pdf | 897068273-N220-COMPUTER-PRACTICE-N5-MEMO-JUNE-2025-tvetpapers-co-za.pdf |",
        "| 2023 | November Farming | N000 COMPUTER PRACTICE FARMING N5 QP NOV 2023-EduCoast.pdf | N000 COMPUTER PRACTICE FARMING N5 MEMO NOV 2023-EduCoast.pdf |",
        "| 2021 | June | N5 Computer Practice June 2021.pdf | N5 Computer Practice June 2021 Memorandum.pdf |",
        "| 2022 | June | COMPUTER PRACTICE N5 QP JUNE 2022-EduCoast.pdf | Pending memo in upload set |",
        "| 2022 | November | COMPUTER PRACTICE N5 QP NOV 2022-EduCoast.pdf | COMPUTER PRACTICE N5 MEMO NOV 2022-EduCoast.pdf |",
        "| 2019 | June/November | Historical comparison only | Not used as the primary mastery basis |",
        "",
        "## Mastery Rule",
        "Compile one syllabus-wide assessment with two examples of each recurring question type: theory recall, file management, word processing/layout, mail merge/integration, spreadsheet formulas/functions, spreadsheet output, network concepts, and scenario justification.",
    ]
    EXAM_MD.write_text("\n".join(lines) + "\n", encoding="utf-8")


def write_docx(gates: list[dict], staged_topic5_sources: list[dict]) -> None:
    DOCS_OUT.mkdir(parents=True, exist_ok=True)
    doc = Document()
    section = doc.sections[0]
    section.top_margin = Inches(0.7)
    section.bottom_margin = Inches(0.7)
    section.left_margin = Inches(0.75)
    section.right_margin = Inches(0.75)
    styles = doc.styles
    styles["Normal"].font.name = "Arial"
    styles["Normal"].font.size = Pt(10)
    title = doc.add_heading("Nated 5 Lecturer Gate Pack", 0)
    title.alignment = WD_ALIGN_PARAGRAPH.CENTER
    doc.add_paragraph("Source-led teaching script, CBT progression, marking cues, and leak identifiers for Computer Practice N5.")
    doc.add_heading("Table of Contents", level=1)
    for gate in gates:
        doc.add_paragraph(f"{gate['id']} - {gate['topic']} {gate['section']}: {gate['learnerTitle']}", style="List Bullet")
    doc.add_heading("Lecturer Method", level=1)
    doc.add_paragraph("Use the snippet as the low-pressure entry point. Ask the learner to explain the idea in plain language, then move into a controlled attempt. Mark the evidence, not the student's confidence.")
    doc.add_paragraph("CBT framing: reduce panic by making the task visible, separating recall from execution, and using correction as the next learning path instead of a punishment.")
    doc.add_heading("Topic 5 Staged Warnings", level=1)
    doc.add_paragraph("The following Topic 5 source groups are ingested into the manifest and snippet library, but remain warning-only until their live learner gate, marking script, and leak path are complete.")
    for group in staged_topic5_sources:
        doc.add_paragraph(f"{group['section']}: {group['title']} - {group['warning']}", style="List Bullet")
    for gate in gates:
        doc.add_heading(f"{gate['topic']} {gate['section']}: {gate['learnerTitle']}", level=1)
        doc.add_paragraph(f"Gate ID: {gate['id']}")
        doc.add_paragraph(f"Gate: {gate['gateLabel']}")
        doc.add_paragraph(f"Syllabus focus: {gate['syllabusFocus']}")
        doc.add_heading("Conceptual Why", level=2)
        doc.add_paragraph(f"This matters because {gate['learnerTask'].lower()} The learner must be able to explain the decision before the next gate opens.")
        doc.add_heading("Teaching Script", level=2)
        doc.add_paragraph("1. Read the source snippet aloud and ask the learner to underline the command or concept clue.")
        doc.add_paragraph("2. Ask the learner to explain the task in one plain sentence.")
        doc.add_paragraph("3. Let the learner attempt the evidence task under a short timed window.")
        doc.add_paragraph("4. Mark the evidence and identify the leak code before assigning the next path.")
        doc.add_heading("Source Snippet", level=2)
        for snippet in gate["primarySnippet"][:4]:
            doc.add_paragraph(snippet, style="List Bullet")
        doc.add_heading("Marking and Evidence", level=2)
        table = doc.add_table(rows=1, cols=3)
        table.style = "Table Grid"
        hdr = table.rows[0].cells
        hdr[0].text = "Evidence"
        hdr[1].text = "Marking Cue"
        hdr[2].text = "Leak"
        for evidence in gate["evidence"]:
            row = table.add_row().cells
            row[0].text = evidence
            row[1].text = gate["lecturerAssessment"]
            row[2].text = gate["leakCode"]
        doc.add_heading("Progression", level=2)
        for item in gate["progression"]:
            doc.add_paragraph(item, style="List Number")
    doc.save(str(LECTURER_DOCX))


def main() -> None:
    gates = [gate_to_dict(gate) for gate in GATES]
    previous_missing: set[str] = set()
    if DATA_OUT.exists():
        previous_data = json.loads(DATA_OUT.read_text(encoding="utf-8"))
        previous_missing = {
            source
            for gate in previous_data.get("gates", [])
            for source in gate.get("missingSources", [])
        }
    current_missing = {source for gate in gates for source in gate["missingSources"]}
    unexpected_missing = sorted(current_missing - previous_missing)
    if unexpected_missing:
        raise FileNotFoundError(
            "Generation stopped because previously available Nated_5 sources disappeared:\n- "
            + "\n- ".join(unexpected_missing)
        )
    manifest = build_manifest(gates)
    external_evidence = build_external_evidence(gates)
    staged_topic5_sources = build_staged_topic5_sources()
    write_json(gates, manifest, external_evidence, staged_topic5_sources)
    ready_gates = [gate for gate in gates if gate["releaseState"] == "ready"]
    write_html(ready_gates, staged_topic5_sources)
    write_manifest_md(manifest, gates, external_evidence, staged_topic5_sources)
    write_critic_md(gates, manifest, external_evidence, staged_topic5_sources)
    write_exam_md()
    write_docx(gates, staged_topic5_sources)
    for path in (LECTURER_DOCX, MANIFEST_MD, CRITIC_MD, EXAM_MD):
        shutil.copyfile(path, PUBLIC_OUT.parent / path.name)
    print(
        f"Generated {len(gates)} Nated_5 gates ({len(ready_gates)} ready), {len(manifest)} manifest entries, {len(external_evidence)} external Topic 4 evidence entries, and {len(staged_topic5_sources)} staged Topic 5 source groups."
    )


if __name__ == "__main__":
    main()
