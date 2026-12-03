"""
Document loader for approved agricultural PDFs, HTML pages, and plain text files.
"""

from __future__ import annotations

import logging
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any
from urllib.parse import urlparse

import requests
from bs4 import BeautifulSoup, Comment, NavigableString, Tag
from pypdf import PdfReader

logger = logging.getLogger(__name__)

DEFAULT_HEADERS = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AgriSmartAI-CorpusLoader/1.0"
}


class DocumentExtractionError(RuntimeError):
    """Raised when a document cannot be downloaded or yields no extractable text."""


class DisallowedSourceError(PermissionError):
    """Raised if attempting to fetch/ingest an unapproved or license-restricted source."""


@dataclass
class ExtractedPage:
    """Single logical page (PDF page or HTML document body) with provenance."""

    page_number: int | None
    text: str
    section_title: str | None = None


@dataclass
class LoadedDocument:
    """Extracted document along with complete source provenance metadata."""

    source_id: str
    title: str
    publisher: str
    source_url: str
    document_type: str
    language: str
    publication_date: str | None
    categories: list[str] = field(default_factory=list)
    crop_tags: list[str] = field(default_factory=list)
    license_status: str = "unknown"
    reuse_permission: str = "not_confirmed"
    verification_status: str = "unknown"
    pages: list[ExtractedPage] = field(default_factory=list)
    total_pages: int = 0
    raw_file_path: str | None = None
    loaded_from: str = "local"

    def combined_text(self) -> str:
        return "\n\n".join(p.text for p in self.pages if p.text.strip())


def _extract_pdf_pages(file_path: Path) -> tuple[list[ExtractedPage], int]:
    try:
        reader = PdfReader(str(file_path))
    except Exception as exc:
        raise DocumentExtractionError(f"Failed to open PDF '{file_path}': {exc}") from exc

    total_pages = len(reader.pages)
    if total_pages == 0:
        raise DocumentExtractionError(f"PDF '{file_path}' contains zero pages.")

    extracted: list[ExtractedPage] = []
    for idx, page in enumerate(reader.pages, start=1):
        try:
            text = (page.extract_text() or "").strip()
        except Exception as exc:
            logger.warning("PDF page %s extraction failed in %s: %s", idx, file_path.name, exc)
            continue

        if text:
            extracted.append(ExtractedPage(page_number=idx, text=text))

    if not extracted:
        raise DocumentExtractionError(
            f"PDF '{file_path}' yielded no extractable text across {total_pages} page(s)."
        )

    return extracted, total_pages


def _extract_html_document(file_path: Path) -> tuple[list[ExtractedPage], str | None]:
    try:
        raw_html = file_path.read_text(encoding="utf-8", errors="replace")
    except Exception as exc:
        raise DocumentExtractionError(f"Failed to read HTML '{file_path}': {exc}") from exc

    soup = BeautifulSoup(raw_html, "html.parser")
    html_title = soup.title.get_text(" ", strip=True) if soup.title else None

    for tag in soup(["script", "style", "noscript", "nav", "footer", "aside", "iframe", "form"]):
        tag.decompose()

    root = soup.find("main") or soup.find("article") or soup.body or soup

    block_tags = {
        "h1", "h2", "h3", "h4", "h5", "h6",
        "p", "li", "tr", "div", "section", "article", "blockquote", "pre", "hr", "br",
    }
    blocks: list[str] = []
    cur: list[str] = []

    def _flush() -> None:
        if not cur:
            return
        line = " ".join(" ".join(cur).split()).strip(" |")
        if line:
            blocks.append(line)
        cur.clear()

    def _walk(node: Any) -> None:
        if isinstance(node, Comment):
            return
        if isinstance(node, NavigableString):
            txt = str(node).strip()
            if txt:
                cur.append(txt)
            return
        if not isinstance(node, Tag):
            return

        name = node.name.lower() if node.name else ""
        if name in block_tags:
            _flush()
        for child in node.children:
            _walk(child)
        if name in {"td", "th"}:
            if cur and cur[-1] != "|":
                cur.append("|")
        elif name in block_tags:
            _flush()

    _walk(root)
    _flush()

    if not blocks:
        fallback_text = root.get_text("\n", strip=True)
        if not fallback_text.strip():
            raise DocumentExtractionError(f"HTML '{file_path}' yielded no extractable body text.")
        combined = fallback_text
    else:
        combined = "\n".join(blocks)

    return [ExtractedPage(page_number=None, text=combined, section_title=html_title)], html_title


def _extract_text_document(file_path: Path) -> list[ExtractedPage]:
    try:
        content = file_path.read_text(encoding="utf-8")
    except UnicodeDecodeError:
        content = file_path.read_text(encoding="latin-1", errors="replace")
    except Exception as exc:
        raise DocumentExtractionError(f"Failed to read text file '{file_path}': {exc}") from exc

    if not content.strip():
        raise DocumentExtractionError(f"Text file '{file_path}' is empty.")

    return [ExtractedPage(page_number=None, text=content)]


def load_from_file(
    file_path: str | Path,
    metadata: dict[str, Any],
    loaded_from: str = "local",
) -> LoadedDocument:
    """Extract text and preserve full provenance metadata from a local PDF/HTML/TXT file."""
    path = Path(file_path)
    if not path.exists():
        raise DocumentExtractionError(f"Document file does not exist: {path}")

    doc_type = str(metadata.get("document_type") or path.suffix.lstrip(".")).lower()
    suffix = path.suffix.lower()

    extracted_title = str(metadata.get("title") or "").strip()
    total_pages = 1

    if suffix == ".pdf" or doc_type == "pdf":
        pages, total_pages = _extract_pdf_pages(path)
        doc_type = "pdf"
    elif suffix in {".html", ".htm"} or doc_type == "html":
        pages, html_title = _extract_html_document(path)
        if not extracted_title and html_title:
            extracted_title = html_title
        doc_type = "html"
        total_pages = 1
    else:
        pages = _extract_text_document(path)
        doc_type = "text"
        total_pages = 1

    return LoadedDocument(
        source_id=str(metadata["source_id"]),
        title=extracted_title or path.stem,
        publisher=str(metadata.get("publisher") or "Unknown"),
        source_url=str(metadata.get("source_url") or ""),
        document_type=doc_type,
        language=str(metadata.get("language") or "en"),
        publication_date=metadata.get("publication_date"),
        categories=[str(c) for c in (metadata.get("categories") or [])],
        crop_tags=[str(c) for c in (metadata.get("crop_tags") or [])],
        license_status=str(metadata.get("license_status") or "unknown"),
        reuse_permission=str(metadata.get("reuse_permission") or "not_confirmed"),
        verification_status=str(metadata.get("verification_status") or "unknown"),
        pages=pages,
        total_pages=total_pages,
        raw_file_path=str(path),
        loaded_from=loaded_from,
    )


def fetch_and_load_source(
    manifest_entry: dict[str, Any],
    download_dir: str | Path,
    refresh: bool = False,
    timeout: int = 30,
) -> LoadedDocument:
    """
    Fetch an approved (`verified_ingestable`) manifest source if not cached locally,
    then extract text page-by-page. Refuses unapproved sources cleanly.
    """
    if manifest_entry.get("verification_status") != "verified_ingestable":
        raise DisallowedSourceError(
            f"Source '{manifest_entry.get('source_id')}' has verification_status="
            f"'{manifest_entry.get('verification_status')}' and cannot be downloaded/ingested."
        )

    source_id = str(manifest_entry["source_id"])
    doc_type = str(manifest_entry.get("document_type", "html")).lower()
    ext = ".pdf" if doc_type == "pdf" else ".html" if doc_type == "html" else ".txt"

    cache_dir = Path(download_dir)
    cache_dir.mkdir(parents=True, exist_ok=True)
    target_path = cache_dir / f"{source_id}{ext}"

    loaded_from = "cached_download"
    if refresh or not target_path.exists():
        url = str(manifest_entry.get("source_url") or "").strip()
        if not urlparse(url).scheme.startswith("http"):
            raise DocumentExtractionError(f"Invalid source URL for '{source_id}': {url}")

        try:
            resp = requests.get(url, headers=DEFAULT_HEADERS, timeout=timeout, allow_redirects=True)
            resp.raise_for_status()
            if not resp.content:
                raise DocumentExtractionError(f"Empty HTTP response for '{source_id}'.")
            target_path.write_bytes(resp.content)
            loaded_from = "remote_download"
        except DocumentExtractionError:
            raise
        except Exception as exc:
            raise DocumentExtractionError(
                f"Failed to download approved source '{source_id}' from {url}: {exc}"
            ) from exc

    return load_from_file(target_path, manifest_entry, loaded_from=loaded_from)
