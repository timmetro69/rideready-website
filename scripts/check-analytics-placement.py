#!/usr/bin/env python3
"""Fail if any cta_click or android_waitlist_click gtag call is missing placement."""

from __future__ import annotations

import argparse
import re
import sys
from pathlib import Path

EVENT_NAMES = ("cta_click", "android_waitlist_click")
EVENT_CALL = re.compile(
    r"""(?:window\.)?gtag\(\s*['"]event['"]\s*,\s*['"]("""
    + "|".join(EVENT_NAMES)
    + r""")['"]\s*,""",
    re.MULTILINE,
)
PLACEMENT_KEY = re.compile(r"""(?:^|[,{\s])placement(?:\s*:|\s*[,}])""")


def extract_object_literal(source: str, start: int) -> str | None:
    i = start
    while i < len(source) and source[i].isspace():
        i += 1
    if i >= len(source) or source[i] != "{":
        return None

    depth = 0
    in_single = False
    in_double = False
    in_template = False
    escape = False
    for j in range(i, len(source)):
        ch = source[j]
        if escape:
            escape = False
            continue
        if ch == "\\" and (in_single or in_double or in_template):
            escape = True
            continue
        if in_single:
            if ch == "'":
                in_single = False
            continue
        if in_double:
            if ch == '"':
                in_double = False
            continue
        if in_template:
            if ch == "`":
                in_template = False
            continue
        if ch == "'":
            in_single = True
            continue
        if ch == '"':
            in_double = True
            continue
        if ch == "`":
            in_template = True
            continue
        if ch == "{":
            depth += 1
        elif ch == "}":
            depth -= 1
            if depth == 0:
                return source[i : j + 1]
    return None


def line_number(source: str, index: int) -> int:
    return source.count("\n", 0, index) + 1


def check_file(path: Path) -> list[str]:
    source = path.read_text(encoding="utf-8")
    errors: list[str] = []
    found = {name: 0 for name in EVENT_NAMES}

    for match in EVENT_CALL.finditer(source):
        event_name = match.group(1)
        found[event_name] += 1
        payload = extract_object_literal(source, match.end())
        loc = f"{path}:{line_number(source, match.start())}"
        if payload is None:
            errors.append(f"{loc}: {event_name} call is missing an event payload object")
            continue
        if not PLACEMENT_KEY.search(payload):
            errors.append(f"{loc}: {event_name} call is missing placement")

    if found["cta_click"] == 0:
        errors.append(f"{path}: no cta_click calls found")
    if found["android_waitlist_click"] == 0:
        errors.append(f"{path}: no android_waitlist_click calls found")
    return errors


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "paths",
        nargs="*",
        default=["main.js"],
        help="JavaScript files to scan (default: main.js)",
    )
    args = parser.parse_args()

    errors: list[str] = []
    for raw in args.paths:
        path = Path(raw)
        if not path.is_file():
            errors.append(f"{path}: file not found")
            continue
        errors.extend(check_file(path))

    if errors:
        print("Analytics placement check failed:")
        for error in errors:
            print(f"  {error}")
        return 1

    print("Analytics placement check passed: every cta_click and android_waitlist_click call includes placement.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
