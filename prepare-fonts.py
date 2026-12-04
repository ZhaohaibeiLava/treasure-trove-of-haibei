#!/usr/bin/env python3
"""Publish one verified font without changing the archived source package."""
import copy
import hashlib
import json
import shutil
import zipfile
from pathlib import Path

SITE = Path(__file__).resolve().parent
SOURCE = SITE.parents[1] / "outputs" / "haibei-font-web"
DESTINATION = SITE / "assets" / "fonts"
TTF_SHA = "75f88e7393533532a7148f9b74f36654905e01e347fb4ac2b47ce229e8ce07d3"
ZIP_SHA = "c6c75c7bbb327b60c5c4771310b7c79347439e5f21e41ac24792cfa0502a75b6"


def json_bytes(value):
    return (json.dumps(value, ensure_ascii=False, indent=2) + "\n").encode("utf-8")


def file_info(path):
    data = path.read_bytes()
    return {"sha256": hashlib.sha256(data).hexdigest(), "bytes": len(data)}


def prepare():
    source_manifest = json.loads((SOURCE / "manifest.json").read_text())
    face = source_manifest["versions"]["v0.6"]
    assert source_manifest["name"] == "海贝字体"
    source_metadata = json.loads((SOURCE / face["metadata"]).read_text())
    source_coverage = json.loads((SOURCE / face["coverage"]).read_text())
    assert len(set(source_coverage["hanzi"])) == 6500
    assert len(set(source_coverage["punctuation"])) == 20
    assert len(set(source_coverage["characters"])) == 6521
    assert len(set(source_coverage["composed"])) == 149
    DESTINATION.mkdir(parents=True, exist_ok=True)
    shutil.copy2(SOURCE / face["ttf"], DESTINATION / "HaibeiFont.ttf")
    shutil.copy2(SOURCE / face["webfont"], DESTINATION / "HaibeiFont.woff")
    shutil.copy2(SOURCE / face["notice"], DESTINATION / "FONT-NOTICE.txt")
    assert file_info(DESTINATION / "HaibeiFont.ttf")["sha256"] == TTF_SHA

    # Reproduce the already-published download byte for byte. Its full
    # provenance, coverage, and technical records remain inside the ZIP.
    zip_metadata = copy.deepcopy(source_metadata)
    zip_metadata["files"]["ttf"]["path"] = "HaibeiFont.ttf"
    with zipfile.ZipFile(SOURCE / face["zip"]) as original, zipfile.ZipFile(DESTINATION / "HaibeiFont.zip", "w") as output:
        for source_info in original.infolist():
            info = copy.copy(source_info)
            data = original.read(source_info.filename)
            if source_info.filename == face["ttf"]:
                info.filename = "HaibeiFont.ttf"
            elif source_info.filename == "README.txt":
                data = data.decode("utf-8").replace(face["ttf"], "HaibeiFont.ttf").encode("utf-8")
            elif source_info.filename == "metadata.json":
                data = json_bytes(zip_metadata)
            output.writestr(info, data, compress_type=source_info.compress_type, compresslevel=9)
    assert file_info(DESTINATION / "HaibeiFont.zip")["sha256"] == ZIP_SHA

    # Browser coverage is only used to report missing input characters.
    coverage = {"name": "海贝字体", "characters": source_coverage["characters"]}
    (DESTINATION / "coverage.json").write_bytes(json_bytes(coverage))
    resource_names = {"ttf": "HaibeiFont.ttf", "webfont": "HaibeiFont.woff", "zip": "HaibeiFont.zip", "coverage": "coverage.json"}
    metadata = {
        "name": "海贝字体", "family": "HaibeiFont", "internalFamily": "海贝字体",
        "hanziCount": 6500, "punctuationCount": 20, "characterCount": 6520, "containsSpace": True,
        "files": {kind: {"path": name, **file_info(DESTINATION / name)} for kind, name in resource_names.items()},
        "validation": source_metadata["validation"],
    }
    (DESTINATION / "metadata.json").write_bytes(json_bytes(metadata))
    filenames = {"HaibeiFont.ttf", "HaibeiFont.woff", "HaibeiFont.zip", "coverage.json", "metadata.json", "FONT-NOTICE.txt"}
    manifest = {
        "name": "海贝字体", "family": "HaibeiFont", **resource_names,
        "webfontFormat": "woff", "metadata": "metadata.json", "notice": "FONT-NOTICE.txt",
        "hanziCount": 6500, "punctuationCount": 20, "characterCount": 6520, "encodedCharacterCount": 6521,
        "ttfBytes": (DESTINATION / "HaibeiFont.ttf").stat().st_size,
        "zipBytes": (DESTINATION / "HaibeiFont.zip").stat().st_size,
        "files": {name: file_info(DESTINATION / name) for name in sorted(filenames)},
    }
    (DESTINATION / "manifest.json").write_bytes(json_bytes(manifest))
    # Remove superseded generated public copies only; SOURCE is never mutated.
    obsolete = [
        "FONT-NOTICE-v0.5.1.txt", "FONT-NOTICE-v0.6.txt",
        "HaibeiFont-v0.5.1.ttf", "HaibeiFont-v0.5.1.woff", "HaibeiFont-v0.5.1.zip",
        "HaibeiFont-v0.6.ttf", "HaibeiFont-v0.6.woff", "HaibeiFont-v0.6.zip",
        "coverage-v0.5.1.json", "coverage-v0.6.json", "metadata-v0.5.1.json", "metadata-v0.6.json",
    ]
    for name in obsolete:
        (DESTINATION / name).unlink(missing_ok=True)
    exported = [p for p in DESTINATION.iterdir() if p.is_file()]
    assert {p.name for p in exported} == filenames | {"manifest.json"}
    print(json.dumps({"files": len(exported), "bytes": sum(p.stat().st_size for p in exported), "hanzi": 6500, "ttf_sha256": TTF_SHA, "zip_sha256": ZIP_SHA}, ensure_ascii=False))


if __name__ == "__main__":
    prepare()
