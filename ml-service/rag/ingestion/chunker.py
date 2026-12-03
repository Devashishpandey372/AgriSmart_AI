"""
Token-aware overlapping text chunker preserving document, page, and section metadata.
"""

from __future__ import annotations

import hashlib
import re
from dataclasses import dataclass
from typing import Any

from rag.ingestion.document_loader import LoadedDocument
from rag.ingestion.text_cleaner import clean_text

_WORD_SPLIT_RE = re.compile(r"\S+")


@dataclass
class DocumentChunk:
    """Single text chunk ready for SHA-256 deterministic indexing & embedding."""

    chunk_id: str
    text: str
    chunk_index: int
    token_count: int
    chunk_sha256: str
    metadata: dict[str, Any]


class TextChunker:
    """
    Splits cleaned document pages into overlapping token windows (~700 tokens, 100 overlap)
    while retaining source/page/section metadata and avoiding empty chunks.
    """

    def __init__(
        self,
        chunk_tokens: int = 700,
        overlap_tokens: int = 100,
        tokenizer: Any | None = None,
    ) -> None:
        if chunk_tokens <= 0:
            raise ValueError("chunk_tokens must be greater than 0.")
        if overlap_tokens < 0 or overlap_tokens >= chunk_tokens:
            raise ValueError("overlap_tokens must be >= 0 and < chunk_tokens.")

        self.chunk_tokens = int(chunk_tokens)
        self.overlap_tokens = int(overlap_tokens)
        self.tokenizer = tokenizer

    def count_tokens(self, text: str) -> int:
        if not text.strip():
            return 0
        if self.tokenizer is not None:
            try:
                encoded = self.tokenizer(
                    text,
                    add_special_tokens=False,
                    truncation=False,
                    verbose=False,
                )
                return len(encoded["input_ids"])
            except Exception:
                pass
        # Deterministic subword approximation for multilingual text when tokenizer isn't passed
        words = _WORD_SPLIT_RE.findall(text)
        return len(words)

    def _encode_tokens(self, text: str) -> list[int] | None:
        if self.tokenizer is None:
            return None
        try:
            encoded = self.tokenizer(
                text,
                add_special_tokens=False,
                truncation=False,
                verbose=False,
            )
            return list(encoded["input_ids"])
        except Exception:
            return None

    def _split_long_unit(self, unit_text: str) -> list[str]:
        """Split a single paragraph/block larger than chunk_tokens using token or word windows."""
        token_ids = self._encode_tokens(unit_text)
        step = self.chunk_tokens - self.overlap_tokens
        if token_ids is not None and len(token_ids) > self.chunk_tokens:
            pieces: list[str] = []
            for start in range(0, len(token_ids), step):
                window = token_ids[start : start + self.chunk_tokens]
                if not window:
                    break
                decoded = self.tokenizer.decode(window, skip_special_tokens=True).strip()
                if decoded:
                    pieces.append(decoded)
                if start + self.chunk_tokens >= len(token_ids):
                    break
            return pieces

        words = _WORD_SPLIT_RE.findall(unit_text)
        if not words:
            return []
        if len(words) <= self.chunk_tokens:
            return [unit_text.strip()]

        pieces = []
        for start in range(0, len(words), step):
            window = words[start : start + self.chunk_tokens]
            if not window:
                break
            pieces.append(" ".join(window))
            if start + self.chunk_tokens >= len(words):
                break
        return pieces

    def chunk_text(self, raw_text: str) -> list[tuple[str, int]]:
        """
        Split arbitrary text into overlapping `(chunk_text, token_count)` pairs,
        respecting paragraph boundaries where feasible.
        """
        cleaned = clean_text(raw_text)
        if not cleaned:
            return []

        paragraphs = [p.strip() for p in cleaned.split("\n\n") if p.strip()]
        # Expand oversized paragraphs first so every atomic unit <= chunk_tokens
        atomic_units: list[str] = []
        for para in paragraphs:
            if self.count_tokens(para) > self.chunk_tokens:
                atomic_units.extend(self._split_long_unit(para))
            else:
                atomic_units.append(para)

        if not atomic_units:
            return []

        chunks: list[tuple[str, int]] = []
        current_units: list[str] = []
        current_tokens = 0

        for unit in atomic_units:
            unit_tokens = self.count_tokens(unit)
            if unit_tokens == 0:
                continue

            if current_units and current_tokens + unit_tokens > self.chunk_tokens:
                chunk_str = "\n\n".join(current_units).strip()
                if chunk_str:
                    chunks.append((chunk_str, self.count_tokens(chunk_str)))

                # Build overlap tail from the end of current_units
                overlap_units: list[str] = []
                overlap_tok = 0
                if self.overlap_tokens > 0:
                    for prev in reversed(current_units):
                        prev_tok = self.count_tokens(prev)
                        if overlap_tok + prev_tok <= self.overlap_tokens or not overlap_units:
                            if prev_tok <= self.chunk_tokens - unit_tokens:
                                overlap_units.insert(0, prev)
                                overlap_tok += prev_tok
                            else:
                                break
                        else:
                            break
                current_units = overlap_units
                current_tokens = overlap_tok

            current_units.append(unit)
            current_tokens += unit_tokens

        if current_units:
            final_str = "\n\n".join(current_units).strip()
            if final_str:
                chunks.append((final_str, self.count_tokens(final_str)))

        return chunks

    def chunk_document(self, document: LoadedDocument) -> list[DocumentChunk]:
        """Chunk all non-empty pages of a LoadedDocument with deterministic SHA-256 IDs."""
        output: list[DocumentChunk] = []
        global_chunk_idx = 0

        for page in document.pages:
            page_chunks = self.chunk_text(page.text)
            for chunk_text, tok_count in page_chunks:
                if not chunk_text.strip():
                    continue
                chunk_hash = hashlib.sha256(chunk_text.encode("utf-8")).hexdigest()
                chunk_id = f"{document.source_id}__chunk_{global_chunk_idx:04d}_{chunk_hash[:12]}"

                meta: dict[str, Any] = {
                    "source_id": document.source_id,
                    "title": document.title,
                    "publisher": document.publisher,
                    "source_url": document.source_url,
                    "document_type": document.document_type,
                    "language": document.language,
                    "categories": list(document.categories),
                    "crop_tags": list(document.crop_tags),
                    "license_status": document.license_status,
                    "reuse_permission": document.reuse_permission,
                    "chunk_index": global_chunk_idx,
                    "token_count": int(tok_count),
                    "chunk_sha256": chunk_hash,
                }
                if page.page_number is not None:
                    meta["page_number"] = int(page.page_number)
                if page.section_title:
                    meta["section_title"] = str(page.section_title)
                if document.publication_date:
                    meta["publication_date"] = str(document.publication_date)

                output.append(
                    DocumentChunk(
                        chunk_id=chunk_id,
                        text=chunk_text,
                        chunk_index=global_chunk_idx,
                        token_count=int(tok_count),
                        chunk_sha256=chunk_hash,
                        metadata=meta,
                    )
                )
                global_chunk_idx += 1

        return output
