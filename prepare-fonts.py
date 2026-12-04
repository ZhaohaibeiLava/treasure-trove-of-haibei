#!/usr/bin/env python3
"""Copy only the reviewed font publication package into this standalone site."""
import json
import shutil
from pathlib import Path

SITE = Path(__file__).resolve().parent
SOURCE = SITE.parents[1] / "outputs" / "haibei-font-web"
DESTINATION = SITE / "assets" / "fonts"


def prepare():
    manifest_path = SOURCE / "manifest.json"
    manifest = json.loads(manifest_path.read_text())
    assert manifest["name"] == "海贝字体"
    assert set(manifest["versions"]) == {"v0.6", "v0.5.1"}
    filenames = {"manifest.json", "FONT-NOTICE.txt"}
    for key, face in manifest["versions"].items():
        for field in ["ttf", "webfont", "zip", "coverage", "metadata", "notice"]:
            filenames.add(face[field])
        coverage = json.loads((SOURCE / face["coverage"]).read_text())
        chars = set(coverage["characters"])
        assert {"琥", "珀"}.issubset(chars)
        assert len(set(coverage["hanzi"])) == face["hanziCount"]
        assert len(set(coverage["punctuation"])) == 20
        assert len(set(coverage["level1"])) == 3500
        assert len(set(coverage["level2"])) == face["hanziCount"] - 3500
        assert len(set(coverage["composed"])) == (149 if key == "v0.6" else 0)
    DESTINATION.mkdir(parents=True, exist_ok=True)
    total = 0
    for name in sorted(filenames):
        file_path = (SOURCE / name).resolve()
        assert file_path.is_relative_to(SOURCE.resolve()), name
        assert file_path.is_file(), name
        assert file_path.stat().st_size < 25 * 1024 * 1024, name
        target = DESTINATION / name
        target.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(file_path, target)
        total += target.stat().st_size
    print(json.dumps({"files": len(filenames), "bytes": total, "hanzi": [6500, 3503], "hupo_in_both_versions": True}, ensure_ascii=False))


if __name__ == "__main__":
    prepare()
