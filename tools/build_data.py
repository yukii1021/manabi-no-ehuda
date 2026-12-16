#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""data/questions.json を検証するスクリプト（問題データはJSONが正本）。

実行: python3 tools/build_data.py
- 6教科 × 難易度4・5・6 × 各10問 = 180問
- 各問4択・answerが0〜3・解説あり
"""
import json
import pathlib
import collections
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
DATA = json.loads((ROOT / "data" / "questions.json").read_text(encoding="utf-8"))
QS = DATA["questions"]
EXPECTED_SUBJECTS = ["japanese", "english", "math", "geography", "science", "it"]


def fail(msg):
    print("NG:", msg)
    sys.exit(1)


counts = collections.Counter((q["subject"], q["difficulty"]) for q in QS)
for subject in EXPECTED_SUBJECTS:
    for d in (4, 5, 6):
        if counts[(subject, d)] != 10:
            fail(f"{subject} difficulty {d}: {counts[(subject, d)]} questions (expected 10)")
if len(QS) != 180:
    fail(f"total {len(QS)} questions (expected 180)")
for q in QS:
    if len(q.get("choices", [])) != 4:
        fail(f"{q.get('id')}: choices != 4")
    if not (0 <= q.get("answer", -1) <= 3):
        fail(f"{q.get('id')}: answer out of range")
    if not q.get("explain"):
        fail(f"{q.get('id')}: explain missing")
    if q.get("difficulty") not in (4, 5, 6):
        fail(f"{q.get('id')}: difficulty must be 4-6")
print(f"ok: {len(QS)} questions / 6 subjects x 3 difficulties x 10")
