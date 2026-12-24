"""Extract and cross-check the GRIND 400 PDF. Requires pypdf."""
import json
import re
from pathlib import Path

from pypdf import PdfReader

ROOT = Path(__file__).resolve().parents[1]
pages = [page.extract_text().splitlines() for page in PdfReader(ROOT / "GRIND 400.pdf").pages]
index = []
for line, bounds, count in zip(pages[0], pages[0][1:], pages[0][2:]):
    if re.fullmatch(r"\d{3}-\d{3}", bounds):
        first, last = map(int, bounds.split("-"))
        assert last - first + 1 == int(count)
        index.append((line, first, last))

problems = []
topic = None
for page in pages[1:]:
    for line, following in zip(page, page[1:]):
        if re.fullmatch(r"\d+ problems", following):
            topic = line.removesuffix(" (continued)")
        if re.fullmatch(r"\d{3}\.", line):
            problems.append({"id": int(line[:3]), "title": following, "topic": topic})

assert len(index) == 31
assert [p["id"] for p in problems] == list(range(1, 401))
assert len({p["title"].casefold() for p in problems}) == 400
for topic, first, last in index:
    assert [p["id"] for p in problems if p["topic"] == topic] == list(range(first, last + 1))

(ROOT / "src/data/problems.json").write_text(
    json.dumps(problems, ensure_ascii=False, indent=2) + "\n"
)
print("Extracted 400 unique problems, cross-checked against all 31 index ranges.")
