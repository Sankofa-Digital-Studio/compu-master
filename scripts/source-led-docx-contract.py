from __future__ import annotations

import json
import zipfile
from pathlib import Path
from xml.etree import ElementTree


ROOT = Path(__file__).resolve().parents[1]


def docx_text(path: Path) -> str:
    with zipfile.ZipFile(path) as archive:
        xml = archive.read("word/document.xml")
    root = ElementTree.fromstring(xml)
    return " ".join(node.text or "" for node in root.iter() if node.tag.endswith("}t"))


def load_json(path: Path) -> dict:
    return json.loads(path.read_text(encoding="utf-8"))


def check_pack(subject: str, data_path: Path, docx_paths: list[Path]) -> list[str]:
    failures: list[str] = []
    data = load_json(data_path)
    gates = data["gates"]
    for docx_path in docx_paths:
        if not docx_path.exists():
            failures.append(f"Missing {subject} lecturer DOCX: {docx_path}")
            continue
        text = docx_text(docx_path)
        for required in ["Table of Contents", "CBT", "Conceptual"]:
            if required.lower() not in text.lower():
                failures.append(f"{docx_path} is missing required lecturer section: {required}")
        for gate in gates:
            for token in [
                gate["id"],
                gate.get("gateLabel", ""),
                gate["learnerTitle"],
                gate["leakCode"],
                *gate["evidence"],
            ]:
                if token and token not in text:
                    failures.append(f"{docx_path} is missing {subject} gate token: {token}")
    return failures


def main() -> None:
    failures = []
    failures.extend(
        check_pack(
            "Nated_5",
            ROOT / "src" / "data" / "nated5GateSnippets.json",
            [
                ROOT / "docs" / "Nated_5_Lecturer_Gate_Pack.docx",
                ROOT / "public" / "nated5" / "Nated_5_Lecturer_Gate_Pack.docx",
            ],
        )
    )
    failures.extend(
        check_pack(
            "Nated_6",
            ROOT / "src" / "data" / "nated6GateSnippets.json",
            [
                ROOT / "docs" / "Nated_6_Lecturer_Gate_Pack.docx",
                ROOT / "public" / "nated6" / "Nated_6_Lecturer_Gate_Pack.docx",
            ],
        )
    )
    failures.extend(
        check_pack(
            "CAT",
            ROOT / "src" / "data" / "catGateSnippets.json",
            [
                ROOT / "docs" / "CAT_Lecturer_Gate_Pack.docx",
                ROOT / "public" / "cat" / "CAT_Lecturer_Gate_Pack.docx",
            ],
        )
    )
    if failures:
        print("Source-led DOCX contract failed:")
        for failure in failures:
            print(f"- {failure}")
        raise SystemExit(1)
    print("Source-led DOCX contract passed for Nated_5, Nated_6, and CAT lecturer packs.")


if __name__ == "__main__":
    main()
