"""
SHA-256 deduplicated, idempotent knowledge-base ingestion CLI and pipeline.
Strictly restricts automatic ingestion to manifest entries marked `verified_ingestable`
with explicit permitted reuse rights.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import logging
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from rag.embeddings.embedding_provider import (
    BaseEmbeddingProvider,
    MultilingualE5EmbeddingProvider,
)
from rag.ingestion.chunker import TextChunker
from rag.ingestion.document_loader import (
    DisallowedSourceError,
    DocumentExtractionError,
    LoadedDocument,
    fetch_and_load_source,
)
from rag.ingestion.text_cleaner import clean_text
from rag.vector_store.vector_store_provider import (
    BaseVectorStoreProvider,
    ChromaVectorStoreProvider,
    VectorRecord,
)

logger = logging.getLogger(__name__)

RAG_DIR = Path(__file__).resolve().parent.parent
DEFAULT_MANIFEST_PATH = RAG_DIR / "knowledge_base" / "corpus_manifest.json"
DEFAULT_DOWNLOAD_DIR = RAG_DIR / "knowledge_base" / "downloads"
DEFAULT_STATE_PATH = RAG_DIR / "storage" / "ingestion_state.json"

ALLOWED_VERIFICATION_STATUS = "verified_ingestable"
ALLOWED_REUSE_PERMISSIONS = {
    "permitted_non_commercial_with_attribution",
    "open_access",
    "cc_by",
    "cc_by_sa",
    "cc0",
    "public_domain",
}
DISALLOWED_LICENSE_STATUSES = {
    "all_rights_reserved",
    "restricted",
    "unclear",
    "prohibited",
}


def is_entry_eligible(entry: dict[str, Any]) -> tuple[bool, str]:
    """Validate strict manifest provenance and license/reuse eligibility before ingestion."""
    v_status = str(entry.get("verification_status") or "").strip()
    if v_status != ALLOWED_VERIFICATION_STATUS:
        return False, f"verification_status='{v_status}' (required '{ALLOWED_VERIFICATION_STATUS}')"

    lic_status = str(entry.get("license_status") or "").strip().lower()
    if lic_status in DISALLOWED_LICENSE_STATUSES:
        return False, f"license_status='{lic_status}' is disallowed"

    reuse = str(entry.get("reuse_permission") or "").strip().lower()
    if reuse not in ALLOWED_REUSE_PERMISSIONS:
        return False, f"reuse_permission='{reuse}' is not explicitly approved"

    return True, "eligible"


def compute_document_sha256(document: LoadedDocument) -> str:
    """Compute canonical SHA-256 digest of cleaned extracted page text for change detection."""
    normalized_parts = []
    for p in document.pages:
        cleaned = clean_text(p.text)
        if cleaned:
            prefix = f"[page:{p.page_number}]" if p.page_number is not None else "[html]"
            normalized_parts.append(f"{prefix}\n{cleaned}")
    joined = "\n\n".join(normalized_parts)
    if not joined.strip():
        raise DocumentExtractionError(f"Document '{document.source_id}' has empty normalized content.")
    return hashlib.sha256(joined.encode("utf-8")).hexdigest()


def _load_state(state_path: Path) -> dict[str, Any]:
    if not state_path.exists():
        return {"sources": {}, "last_run_at": None}
    try:
        return json.loads(state_path.read_text(encoding="utf-8"))
    except Exception:
        return {"sources": {}, "last_run_at": None}


def _save_state(state_path: Path, state: dict[str, Any]) -> None:
    state_path.parent.mkdir(parents=True, exist_ok=True)
    state_path.write_text(json.dumps(state, indent=2, ensure_ascii=False), encoding="utf-8")


def ingest_knowledge_base(
    manifest_path: str | Path = DEFAULT_MANIFEST_PATH,
    download_dir: str | Path = DEFAULT_DOWNLOAD_DIR,
    state_path: str | Path = DEFAULT_STATE_PATH,
    embedding_provider: BaseEmbeddingProvider | None = None,
    vector_store: BaseVectorStoreProvider | None = None,
    source_id: str | None = None,
    dry_run: bool = False,
    refresh: bool = False,
    chunk_tokens: int = 700,
    overlap_tokens: int = 100,
    batch_size: int = 16,
) -> dict[str, Any]:
    """
    Execute idempotent ingestion over manifest entries marked `verified_ingestable`.
    Skips unchanged documents using SHA-256 digests and deletes/replaces modified ones.
    """
    m_path = Path(manifest_path)
    if not m_path.exists():
        raise FileNotFoundError(f"Corpus manifest not found at {m_path}")

    manifest = json.loads(m_path.read_text(encoding="utf-8"))
    entries: list[dict[str, Any]] = manifest.get("sources", [])

    if source_id:
        matching = [e for e in entries if e.get("source_id") == source_id]
        if not matching:
            raise ValueError(f"Source '{source_id}' not found in manifest.")
        eligible, reason = is_entry_eligible(matching[0])
        if not eligible:
            raise DisallowedSourceError(f"Source '{source_id}' is not approved for ingestion: {reason}")
        entries = matching

    embedder = embedding_provider if embedding_provider is not None else MultilingualE5EmbeddingProvider()
    store = vector_store if vector_store is not None else ChromaVectorStoreProvider()
    state_file = Path(state_path)
    state = _load_state(state_file)
    recorded_sources: dict[str, Any] = state.setdefault("sources", {})

    tokenizer = None if dry_run else embedder.get_tokenizer()
    chunker = TextChunker(
        chunk_tokens=chunk_tokens,
        overlap_tokens=overlap_tokens,
        tokenizer=tokenizer,
    )

    report: dict[str, Any] = {
        "started_at": datetime.now(timezone.utc).isoformat(),
        "dry_run": dry_run,
        "manifest_path": str(m_path),
        "total_manifest_entries": len(entries),
        "approved_eligible": 0,
        "ineligible_skipped": 0,
        "ingested_documents": 0,
        "updated_documents": 0,
        "duplicates_skipped": 0,
        "failed_documents": 0,
        "pages_processed": 0,
        "chunks_created": 0,
        "per_source": [],
    }

    for entry in entries:
        sid = str(entry.get("source_id") or "unknown")
        eligible, reason = is_entry_eligible(entry)
        if not eligible:
            report["ineligible_skipped"] += 1
            report["per_source"].append({
                "source_id": sid,
                "status": "skipped_ineligible",
                "reason": reason,
            })
            continue

        report["approved_eligible"] += 1

        if dry_run:
            report["per_source"].append({
                "source_id": sid,
                "status": "dry_run_eligible",
                "document_type": entry.get("document_type"),
                "source_url": entry.get("source_url"),
            })
            continue

        try:
            doc = fetch_and_load_source(entry, download_dir=download_dir, refresh=refresh)
            doc_hash = compute_document_sha256(doc)
            prev = recorded_sources.get(sid)

            # Check if document content and stored ChromaDB chunks are already up to date
            if prev and prev.get("doc_sha256") == doc_hash and prev.get("chunk_ids"):
                existing_ids = store.get_existing_ids(prev["chunk_ids"])
                if len(existing_ids) == len(prev["chunk_ids"]):
                    report["duplicates_skipped"] += 1
                    report["per_source"].append({
                        "source_id": sid,
                        "status": "skipped_unchanged",
                        "doc_sha256": doc_hash,
                        "chunk_count": len(existing_ids),
                    })
                    continue

            chunks = chunker.chunk_document(doc)
            if not chunks:
                raise DocumentExtractionError(f"Zero non-empty chunks produced for '{sid}'.")

            # Safe replacement for updated or partially indexed documents
            is_update = bool(prev)
            if prev and prev.get("chunk_ids"):
                store.delete(ids=prev["chunk_ids"])
            else:
                store.delete(where={"source_id": sid})

            texts = [c.text for c in chunks]
            embeddings = embedder.embed_documents(texts, batch_size=batch_size)
            records = [
                VectorRecord(
                    chunk_id=c.chunk_id,
                    document=c.text,
                    embedding=emb,
                    metadata=c.metadata,
                )
                for c, emb in zip(chunks, embeddings)
            ]
            inserted = store.upsert(records)

            now_iso = datetime.now(timezone.utc).isoformat()
            recorded_sources[sid] = {
                "source_id": sid,
                "title": doc.title,
                "publisher": doc.publisher,
                "doc_sha256": doc_hash,
                "page_count": len(doc.pages),
                "total_pdf_pages": doc.total_pages,
                "chunk_count": inserted,
                "chunk_ids": [c.chunk_id for c in chunks],
                "embedding_model": embedder.model_name,
                "embedding_revision": embedder.model_revision,
                "ingested_at": now_iso,
                "status": "ingested",
            }

            report["pages_processed"] += len(doc.pages)
            report["chunks_created"] += inserted
            if is_update:
                report["updated_documents"] += 1
            else:
                report["ingested_documents"] += 1

            report["per_source"].append({
                "source_id": sid,
                "status": "updated" if is_update else "ingested",
                "loaded_from": doc.loaded_from,
                "pages_extracted": len(doc.pages),
                "chunks_created": inserted,
                "doc_sha256": doc_hash,
            })

        except Exception as exc:
            logger.exception("Ingestion failed for source '%s'", sid)
            report["failed_documents"] += 1
            recorded_sources[sid] = {
                "source_id": sid,
                "status": "failed",
                "error": str(exc),
                "failed_at": datetime.now(timezone.utc).isoformat(),
            }
            report["per_source"].append({
                "source_id": sid,
                "status": "failed",
                "error": str(exc),
            })

    report["finished_at"] = datetime.now(timezone.utc).isoformat()
    report["vector_store_total_chunks"] = store.count() if not dry_run else None
    report["embedding_model"] = embedder.model_name
    report["embedding_revision"] = embedder.model_revision
    report["embedding_dimension"] = embedder.dimension

    if not dry_run:
        state["last_run_at"] = report["finished_at"]
        _save_state(state_file, state)

    return report


def main() -> None:
    logging.basicConfig(level=logging.INFO, format="%(levelname)s %(message)s")
    parser = argparse.ArgumentParser(
        description="Ingest verified agricultural knowledge-base documents into ChromaDB."
    )
    parser.add_argument("--manifest", type=Path, default=DEFAULT_MANIFEST_PATH)
    parser.add_argument("--source-id", type=str, default=None, help="Ingest a single approved source_id")
    parser.add_argument("--dry-run", action="store_true", help="Inspect eligibility without downloading or indexing")
    parser.add_argument("--refresh", action="store_true", help="Re-download cached source files")
    parser.add_argument("--chunk-tokens", type=int, default=700)
    parser.add_argument("--overlap-tokens", type=int, default=100)
    parser.add_argument("--batch-size", type=int, default=16)
    args = parser.parse_args()

    result = ingest_knowledge_base(
        manifest_path=args.manifest,
        source_id=args.source_id,
        dry_run=args.dry_run,
        refresh=args.refresh,
        chunk_tokens=args.chunk_tokens,
        overlap_tokens=args.overlap_tokens,
        batch_size=args.batch_size,
    )
    print(json.dumps(result, indent=2, ensure_ascii=False))


if __name__ == "__main__":
    main()
