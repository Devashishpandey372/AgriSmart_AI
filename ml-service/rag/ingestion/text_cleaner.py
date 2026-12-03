"""
Agricultural text normalization and cleaning utilities.
Preserves Hindi Devanagari script, units (kg/ha, mm, pH), nutrients (N, P, K),
scientific names, and structured bullet/table lines while removing extraction noise.
"""

from __future__ import annotations

import re
import unicodedata

# Strip ASCII/C1 control chars except newline (\n) and tab (\t)
_CONTROL_CHARS_RE = re.compile(r"[\x00-\x08\x0b\x0c\x0e-\x1f\x7f-\x9f\ufeff]")
# Rejoin soft-wrapped English words broken by line-end hyphenation
_HYPHEN_WRAP_RE = re.compile(r"([A-Za-z]{2,})-\s*\n\s*([a-z]{2,})")
# Pure standalone page number line (e.g., "12" or "Page 12" or "- 12 -")
_PAGE_NUMBER_LINE_RE = re.compile(
    r"^(?:[-–—]\s*)?(?:page\s*)?\d{1,4}(?:\s*of\s*\d{1,4})?(?:\s*[-–—])?$",
    re.IGNORECASE,
)
# Collapse 2+ horizontal whitespace characters (spaces / non-breaking spaces / tabs)
_MULTI_HSPACE_RE = re.compile(r"[ \t\u00a0\u200b]+")
# Normalize 3+ consecutive newlines down to 2 newlines (paragraph break)
_MULTI_NEWLINE_RE = re.compile(r"\n{3,}")


def clean_text(raw_text: str | None) -> str:
    """
    Clean raw PDF/HTML extracted text while preserving agricultural notations,
    measurements, numbers, tabular structure, and Hindi Devanagari text.
    """
    if not raw_text:
        return ""

    text = unicodedata.normalize("NFC", str(raw_text))
    text = text.replace("\r\n", "\n").replace("\r", "\n")
    text = _CONTROL_CHARS_RE.sub("", text)
    text = _HYPHEN_WRAP_RE.sub(r"\1\2", text)

    cleaned_lines: list[str] = []
    for line in text.split("\n"):
        normalized_line = _MULTI_HSPACE_RE.sub(" ", line).strip()
        if not normalized_line:
            cleaned_lines.append("")
            continue
        if _PAGE_NUMBER_LINE_RE.match(normalized_line):
            continue
        cleaned_lines.append(normalized_line)

    result = "\n".join(cleaned_lines)
    result = _MULTI_NEWLINE_RE.sub("\n\n", result).strip()
    return result
