#!/usr/bin/env python3
"""Copy only the reviewed font publication package into this standalone site."""
import json
import copy
import hashlib
import shutil
import zipfile
from pathlib import Path

SITE = Path(__file__).resolve().parent
SOURCE = SITE.parents[1] / "outputs" / "haibei-font-web"
DESTINATION = SITE / "assets" / "fonts"


def prepare():
    manifest_path = SOURCE / "manifest.json"
    manifest = json.loads(manifest_path.read_text())
    assert manifest["name"] == "海贝字体"
    assert set(manifest["versions"]) == {"v0.6", "v0.5.1"}
    filenames = {"FONT-NOTICE.txt"}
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
    for name in sorted(filenames):
        file_path = (SOURCE / name).resolve()
        assert file_path.is_relative_to(SOURCE.resolve()), name
        assert file_path.is_file(), name
        assert file_path.stat().st_size < 25 * 1024 * 1024, name
        target = DESTINATION / name
        target.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(file_path, target)

    # Keep the reviewed source archive unchanged. Only the public main-version
    # filenames are simplified, including the actual TTF inside its ZIP.
    face = manifest["versions"]["v0.6"]
    old_ttf, old_zip = face["ttf"], face["zip"]
    public_ttf, public_zip = "HaibeiFont.ttf", "HaibeiFont.zip"
    shutil.copy2(SOURCE / old_ttf, DESTINATION / public_ttf)
    metadata_path = DESTINATION / face["metadata"]
    metadata = json.loads(metadata_path.read_text())
    metadata["files"]["ttf"]["path"] = public_ttf
    metadata_bytes = (json.dumps(metadata, ensure_ascii=False, indent=2) + "\n").encode("utf-8")
    metadata_path.write_bytes(metadata_bytes)
    with zipfile.ZipFile(SOURCE / old_zip) as original, zipfile.ZipFile(DESTINATION / public_zip, "w") as output:
        for source_info in original.infolist():
            info = copy.copy(source_info)
            data = original.read(source_info.filename)
            if source_info.filename == old_ttf:
                info.filename = public_ttf
            elif source_info.filename == "README.txt":
                data = data.decode("utf-8").replace(old_ttf, public_ttf).encode("utf-8")
            elif source_info.filename == "metadata.json":
                data = metadata_bytes
            output.writestr(info, data, compress_type=source_info.compress_type, compresslevel=9)
    face["ttf"], face["zip"] = public_ttf, public_zip
    face["files"].pop(old_ttf)
    face["files"].pop(old_zip)
    for name in [public_ttf, public_zip, face["metadata"]]:
        data = (DESTINATION / name).read_bytes()
        face["files"][name] = {"sha256": hashlib.sha256(data).hexdigest(), "bytes": len(data)}
    (DESTINATION / "manifest.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n")
    # Remove only the two superseded, generated public copies.
    (DESTINATION / old_ttf).unlink(missing_ok=True)
    (DESTINATION / old_zip).unlink(missing_ok=True)
    exported = [p for p in DESTINATION.iterdir() if p.is_file()]
    print(json.dumps({"files": len(exported), "bytes": sum(p.stat().st_size for p in exported), "hanzi": [6500, 3503], "hupo_in_both_versions": True, "main_ttf": public_ttf, "main_zip": public_zip}, ensure_ascii=False))


if __name__ == "__main__":
    prepare()
