#!/usr/bin/env python3
"""Dual-port open-world RDF/SHACL verifier for HAHA Workbench JSON-LD projections.

Runs alongside closed-world `cue vet -c ./...` (Arena #1 tool:pyshacl dogfooding).
Usage:
  uv run --with pyshacl --with rdflib python3 ./scripts/verify-ontology-shacl.py [file1.jsonld ...]
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

from pyshacl import validate
from rdflib import Graph

REPO_ROOT = Path(__file__).resolve().parent.parent
SHAPES_PATH = REPO_ROOT / "ontology" / "shapes" / "haha.shapes.ttl"
DEFAULT_GEN_DIR = REPO_ROOT / "ontology" / "generated"


def main() -> int:
    if len(sys.argv) > 1:
        targets = [Path(p).resolve() for p in sys.argv[1:]]
    else:
        targets = sorted(DEFAULT_GEN_DIR.glob("*.jsonld"))

    shapes_graph = Graph().parse(str(SHAPES_PATH), format="turtle")
    violations: list[dict[str, str]] = []
    total_triples = 0

    for target in targets:
        data_graph = Graph()
        try:
            data_graph.parse(str(target), format="json-ld")
        except Exception as exc:  # pragma: no cover - surfaced in report
            violations.append(
                {
                    "file": target.name,
                    "kind": "jsonld_parse_error",
                    "message": str(exc),
                }
            )
            continue

        total_triples += len(data_graph)
        conforms, results_graph, results_text = validate(
            data_graph,
            shacl_graph=shapes_graph,
            inference="none",
            abort_on_first=False,
        )
        if not conforms:
            violations.append(
                {
                    "file": target.name,
                    "kind": "shacl_violation",
                    "message": results_text.strip(),
                }
            )

    report = {
        "ok": len(violations) == 0,
        "engine": "pyshacl+rdflib",
        "shapes": str(SHAPES_PATH.relative_to(REPO_ROOT)),
        "graphsChecked": len(targets),
        "totalTriples": total_triples,
        "violationCount": len(violations),
        "violations": violations,
    }
    print(json.dumps(report, indent=2))
    return 0 if report["ok"] else 1


if __name__ == "__main__":
    raise SystemExit(main())
