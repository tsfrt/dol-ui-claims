"""Reads the ontology defined as code in ontology/ so the app can show what agents are grounded on."""

from functools import lru_cache
from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parent.parent / "ontology"


@lru_cache(maxsize=1)
def load() -> dict:
    pages = []
    for path in sorted((ROOT / "pages").glob("*.md")):
        _, front, body = path.read_text().split("---", 2)
        meta = yaml.safe_load(front)
        pages.append({**meta, "slug": path.stem, "body": body.strip()})
    views = []
    for path in sorted((ROOT / "metric_views").glob("*.yml")):
        spec = yaml.safe_load(path.read_text())
        views.append({
            "name": f"mv_{path.stem}",
            "comment": spec.get("comment"),
            "dimensions": [{"name": d["name"], "comment": d.get("comment"), "synonyms": d.get("synonyms", [])} for d in spec.get("dimensions", [])],
            "measures": [{"name": m["name"], "comment": m.get("comment"), "synonyms": m.get("synonyms", [])} for m in spec.get("measures", [])],
        })
    semantics = yaml.safe_load((ROOT / "semantics.yml").read_text())["tables"]
    return {
        "domain": yaml.safe_load((ROOT / "domain.yml").read_text()),
        "pages": pages,
        "metric_views": views,
        "semantics": {"tables": len(semantics), "columns": sum(len(t.get("columns") or {}) for t in semantics.values())},
    }
