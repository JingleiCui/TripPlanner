#!/usr/bin/env python3
"""Read-only repository verification gate for Trip Planner dual-edition skills."""

from __future__ import annotations

import hashlib
import pathlib
import re
import sys
import unicodedata


REPO_ROOT = pathlib.Path(__file__).resolve().parent.parent
ALLOWED_UGREEN_CLI_AGENTS = {
    "ug-photo": "photo-agent",
    "ug-filesystem": "file-agent",
    "ug-document": "document-agent",
}
REQUIRED_UGREEN_SECTIONS = [
    (re.compile(r"^# (?:目标|Goal)\s*$", re.MULTILINE | re.IGNORECASE), "目标"),
    (re.compile(r"^# (?:必需输入|Required input)\s*$", re.MULTILINE | re.IGNORECASE), "必需输入"),
    (re.compile(r"^# (?:专家编排|Workflow|Orchestration)\s*$", re.MULTILINE | re.IGNORECASE), "专家编排"),
    (re.compile(r"^# (?:完成与失败|Failure handling|Completion and failure)\s*$", re.MULTILINE | re.IGNORECASE), "完成与失败"),
    (re.compile(r"^# (?:生成期能力依据|Generation-time capability evidence)\s*$", re.MULTILINE | re.IGNORECASE), "生成期能力依据"),
]
REQUIRED_STATUS_TOKENS = ["completed", "failed", "cancelled", "waiting_user", "waiting_approval"]


def gfm_slug(heading: str) -> str:
    s = heading.strip().lower()
    out: list[str] = []
    for ch in s:
        cat = unicodedata.category(ch)
        if ch in (" ", "-"):
            out.append("-")
        elif ch == "_":
            out.append("_")
        elif cat.startswith(("L", "N")):
            out.append(ch)
    return "".join(out)


def collect_anchors(text: str) -> set[str]:
    anchors: set[str] = set()
    in_fence = False
    for line in text.splitlines():
        if line.strip().startswith(("```", "~~~")):
            in_fence = not in_fence
            continue
        if in_fence:
            continue
        m = re.match(r"^#{1,6}\s+(.+?)\s*$", line)
        if m:
            anchors.add(gfm_slug(m.group(1)))
    return anchors


def check_markdown_files(errors: list[str]) -> None:
    link_re = re.compile(r"!?\[[^\]]*\]\(([^)]+)\)")
    nested_quote_re = re.compile(r"“[^”]*“")
    for md in sorted(REPO_ROOT.rglob("*.md")):
        if ".git" in md.parts or ".idea" in md.parts or ".workbuddy" in md.parts:
            continue
        rel = md.relative_to(REPO_ROOT)
        raw = md.read_bytes()
        if raw.startswith(b"\xef\xbb\xbf"):
            errors.append(f"UTF-8 BOM found in {rel}")
        try:
            text = raw.decode("utf-8")
        except UnicodeDecodeError as exc:
            errors.append(f"Invalid UTF-8 in {rel}: {exc}")
            continue

        for forbidden in ("「", "」", "『", "』", "长者", "OWNER/REPO"):
            if forbidden in text:
                errors.append(f"Forbidden token {forbidden!r} found in {rel}")

        if nested_quote_re.search(text):
            errors.append(f"Nested same-level double quote found in {rel}")

        for m in re.finditer(r"复盘", text):
            start = m.start()
            if text[max(0, start - 2) : start] != "旅行":
                snippet = text[max(0, start - 8) : start + 8].replace("\n", " ")
                errors.append(f"Bare '复盘' found in {rel}: {snippet!r}")

        own_anchors = collect_anchors(text)
        for m in link_re.finditer(text):
            target = m.group(1).strip()
            if target.startswith(("http://", "https://", "mailto:")):
                continue
            if target.startswith("#"):
                if target[1:] not in own_anchors:
                    errors.append(f"Broken anchor in {rel}: {target}")
                continue
            parts = target.split("#", 1)
            resolved = (md.parent / parts[0]).resolve()
            if not resolved.exists():
                errors.append(f"Broken relative link in {rel}: {target}")
                continue
            if len(parts) == 2 and resolved.is_file() and resolved.suffix == ".md":
                if parts[1] not in collect_anchors(resolved.read_text("utf-8")):
                    errors.append(f"Broken cross-file anchor in {rel}: {target}")
            for pkg in ("skills/trip-planner", "skills/trip-planner-ugreen"):
                pkg_root = (REPO_ROOT / pkg).resolve()
                if md.resolve().is_relative_to(pkg_root) and not resolved.is_relative_to(pkg_root):
                    errors.append(f"Out-of-package link in {rel}: {target}")


def check_ugreen_package(errors: list[str]) -> list[tuple[str, str]]:
    pkg_dir = REPO_ROOT / "skills/trip-planner-ugreen"
    hashes: list[tuple[str, str]] = []
    if not pkg_dir.is_dir():
        errors.append("Missing skills/trip-planner-ugreen directory")
        return hashes

    for entry in sorted(pkg_dir.iterdir()):
        if entry.name == "SKILL.md":
            if not entry.is_file() or entry.is_symlink():
                errors.append("skills/trip-planner-ugreen/SKILL.md must be a regular file")
        elif entry.name == "references":
            if not entry.is_dir() or entry.is_symlink():
                errors.append("skills/trip-planner-ugreen/references must be a regular directory")
        else:
            errors.append(f"Unsupported root item in trip-planner-ugreen: {entry.name}")

    md_files = sorted(pkg_dir.rglob("*"))
    ref_files: set[str] = set()
    for item in md_files:
        if item.is_dir():
            continue
        rel = item.relative_to(pkg_dir).as_posix()
        if item.suffix != ".md" or (rel != "SKILL.md" and not rel.startswith("references/")):
            errors.append(f"Unsupported non-Markdown file in trip-planner-ugreen: {rel}")
            continue
        digest = hashlib.sha256(item.read_bytes()).hexdigest()
        hashes.append((rel, digest))
        if rel.startswith("references/"):
            ref_files.add(rel)

    skill_path = pkg_dir / "SKILL.md"
    if not skill_path.exists():
        errors.append("Missing skills/trip-planner-ugreen/SKILL.md")
        return hashes

    skill_text = skill_path.read_text("utf-8")
    fm_match = re.match(r"^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)", skill_text)
    if not fm_match:
        errors.append("trip-planner-ugreen/SKILL.md missing YAML frontmatter")
    else:
        fm_lines = fm_match.group(1).splitlines()
        kv = {}
        for line in fm_lines:
            if ":" in line:
                k, v = line.split(":", 1)
                kv[k.strip()] = v.strip()
        if set(kv.keys()) != {"name", "description"}:
            errors.append(f"Invalid frontmatter keys in trip-planner-ugreen: {sorted(kv.keys())}")
        if kv.get("name") != "trip-planner-ugreen":
            errors.append(f"Frontmatter name mismatch: {kv.get('name')!r}")
        if len(kv.get("description", "")) > 1024:
            errors.append("Frontmatter description exceeds 1024 chars")

    for pattern, label in REQUIRED_UGREEN_SECTIONS:
        if not pattern.search(skill_text):
            errors.append(f"trip-planner-ugreen/SKILL.md missing required section: {label}")

    for token in REQUIRED_STATUS_TOKENS:
        if token not in skill_text:
            errors.append(f"trip-planner-ugreen/SKILL.md missing delegation status token: {token}")

    linked_refs = set(re.findall(r"\]\((references/[A-Za-z0-9._/-]+\.md)(?:#[^)\s]+)?\)", skill_text))
    for unlinked in sorted(ref_files - linked_refs):
        errors.append(f"Unreferenced file in trip-planner-ugreen: {unlinked}")

    for cli, agent in ALLOWED_UGREEN_CLI_AGENTS.items():
        if f"- `{cli}` → `{agent}`" not in skill_text:
            errors.append(f"Missing capability evidence mapping: - `{cli}` → `{agent}`")

    return hashes


def main() -> int:
    errors: list[str] = []

    ds_stores = [str(p.relative_to(REPO_ROOT)) for p in REPO_ROOT.rglob(".DS_Store")]
    if ds_stores:
        errors.append(f"Found .DS_Store files: {ds_stores}")

    check_markdown_files(errors)

    r1 = REPO_ROOT / "skills/trip-planner/references/itinerary-rules.md"
    r2 = REPO_ROOT / "skills/trip-planner-ugreen/references/itinerary-rules.md"
    if r1.read_bytes() != r2.read_bytes():
        errors.append("itinerary-rules.md differs between trip-planner and trip-planner-ugreen")

    hashes = check_ugreen_package(errors)

    if errors:
        print("REPO CHECK FAILED:")
        for err in errors:
            print(f"  - {err}")
        return 1

    print("REPO CHECK PASSED:")
    print("  - UTF-8 (no BOM), links, GFM anchors, package isolation, terminology & quotes: OK")
    print("  - Double-package itinerary-rules.md byte parity: OK")
    print("  - UGREEN package pre-flight contract: OK")
    for rel, digest in hashes:
        print(f"  - {rel}: {digest}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
