"""
Metadata-filtered, threshold-enforced, source-deduplicated semantic retrieval service.
Never fabricates citations or returns chunks below the cosine similarity threshold.
"""

from __future__ import annotations

import logging
import os
from dataclasses import dataclass, field
from typing import Any

from rag.embeddings.embedding_provider import BaseEmbeddingProvider
from rag.vector_store.vector_store_provider import BaseVectorStoreProvider, VectorMatch

logger = logging.getLogger(__name__)

# Unit-normalized `intfloat/multilingual-e5-small` vectors typically score ~0.79-0.90 on
# topically aligned agricultural chunks, whereas off-topic English queries tested at ~0.77-0.78.
# Cosine similarity is NOT a calibrated confidence probability.
DEFAULT_TOP_K = 5
DEFAULT_SIMILARITY_THRESHOLD = float(os.getenv("RAG_SIMILARITY_THRESHOLD", "0.79"))


@dataclass
class RetrievedChunk:
    """Grounded knowledge passage along with exact citation metadata."""

    chunk_id: str
    text: str
    similarity_score: float
    chroma_distance: float
    source_id: str
    title: str
    publisher: str
    source_url: str
    page_number: int | None
    language: str
    categories: list[str]
    crop_tags: list[str]
    publication_date: str | None = None

    def to_citation_dict(self) -> dict[str, Any]:
        return {
            "chunk_id": self.chunk_id,
            "text": self.text,
            "similarity_score": self.similarity_score,
            "chroma_distance": self.chroma_distance,
            "metric": "cosine_similarity",
            "source_id": self.source_id,
            "title": self.title,
            "publisher": self.publisher,
            "source_url": self.source_url,
            "page_number": self.page_number,
            "language": self.language,
            "categories": self.categories,
            "crop_tags": self.crop_tags,
            "publication_date": self.publication_date,
        }


@dataclass
class RetrievalResult:
    """Structured output returned by RetrieverService for downstream RAG or testing."""

    query: str
    has_relevant_context: bool
    similarity_metric: str
    similarity_threshold: float
    top_k: int
    applied_filters: dict[str, str] = field(default_factory=dict)
    chunks: list[RetrievedChunk] = field(default_factory=list)
    no_context_reason: str | None = None

    def to_dict(self) -> dict[str, Any]:
        return {
            "query": self.query,
            "has_relevant_context": self.has_relevant_context,
            "similarity_metric": self.similarity_metric,
            "similarity_threshold": self.similarity_threshold,
            "top_k": self.top_k,
            "applied_filters": self.applied_filters,
            "returned_count": len(self.chunks),
            "no_context_reason": self.no_context_reason,
            "chunks": [c.to_citation_dict() for c in self.chunks],
        }


class RetrieverService:
    """Executes thresholded, filtered semantic retrieval over persistent ChromaDB."""

    def __init__(
        self,
        embedding_provider: BaseEmbeddingProvider,
        vector_store: BaseVectorStoreProvider,
        default_top_k: int = DEFAULT_TOP_K,
        default_similarity_threshold: float = DEFAULT_SIMILARITY_THRESHOLD,
        default_max_chunks_per_source: int = 2,
    ) -> None:
        self.embedding_provider = embedding_provider
        self.vector_store = vector_store
        self.default_top_k = int(default_top_k)
        self.default_similarity_threshold = float(default_similarity_threshold)
        self.default_max_chunks_per_source = int(default_max_chunks_per_source)

    @staticmethod
    def _build_where_filter(filters: dict[str, str] | None) -> tuple[dict[str, Any] | None, dict[str, str]]:
        if not filters:
            return None, {}

        clauses: list[dict[str, Any]] = []
        clean_applied: dict[str, str] = {}

        for key in ("language", "publisher", "source_id"):
            val = filters.get(key)
            if val is not None and str(val).strip():
                v = str(val).strip()
                clean_applied[key] = v
                clauses.append({key: v})

        if filters.get("crop") and str(filters["crop"]).strip():
            crop_val = str(filters["crop"]).strip()
            clean_applied["crop"] = crop_val
            clauses.append({"crop_tags": {"$contains": crop_val}})

        if filters.get("category") and str(filters["category"]).strip():
            cat_val = str(filters["category"]).strip()
            clean_applied["category"] = cat_val
            clauses.append({"categories": {"$contains": cat_val}})

        if not clauses:
            return None, {}
        if len(clauses) == 1:
            return clauses[0], clean_applied
        return {"$and": clauses}, clean_applied

    @staticmethod
    def _to_retrieved_chunk(match: VectorMatch) -> RetrievedChunk:
        meta = match.metadata
        cats = meta.get("categories") or []
        crops = meta.get("crop_tags") or []
        return RetrievedChunk(
            chunk_id=match.chunk_id,
            text=match.document,
            similarity_score=match.similarity_score,
            chroma_distance=match.distance,
            source_id=str(meta.get("source_id") or ""),
            title=str(meta.get("title") or ""),
            publisher=str(meta.get("publisher") or ""),
            source_url=str(meta.get("source_url") or ""),
            page_number=int(meta["page_number"]) if meta.get("page_number") is not None else None,
            language=str(meta.get("language") or "en"),
            categories=[str(c) for c in cats] if isinstance(cats, list) else [str(cats)],
            crop_tags=[str(c) for c in crops] if isinstance(crops, list) else [str(crops)],
            publication_date=str(meta["publication_date"]) if meta.get("publication_date") else None,
        )

    def retrieve(
        self,
        query: str,
        top_k: int | None = None,
        similarity_threshold: float | None = None,
        filters: dict[str, str] | None = None,
        deduplicate_sources: bool = True,
        max_chunks_per_source: int | None = None,
    ) -> RetrievalResult:
        cleaned_query = str(query or "").strip()
        if not cleaned_query:
            raise ValueError("Retrieval query cannot be empty.")

        k = int(top_k if top_k is not None else self.default_top_k)
        if k <= 0:
            raise ValueError("top_k must be greater than 0.")

        threshold = float(
            similarity_threshold
            if similarity_threshold is not None
            else self.default_similarity_threshold
        )
        per_source_cap = int(
            max_chunks_per_source
            if max_chunks_per_source is not None
            else (1 if deduplicate_sources else self.default_max_chunks_per_source)
        )

        where, applied_filters = self._build_where_filter(filters)
        query_embedding = self.embedding_provider.embed_query(cleaned_query)

        # Over-fetch candidates so thresholding and per-source deduplication still fill top_k cleanly
        fetch_k = max(k * 4, 20)
        candidates = self.vector_store.query(
            query_embedding=query_embedding,
            n_results=fetch_k,
            where=where,
        )

        accepted: list[RetrievedChunk] = []
        source_counts: dict[str, int] = {}

        for match in candidates:
            if match.similarity_score < threshold:
                continue

            item = self._to_retrieved_chunk(match)
            if deduplicate_sources:
                used = source_counts.get(item.source_id, 0)
                if used >= per_source_cap:
                    continue
                source_counts[item.source_id] = used + 1

            accepted.append(item)
            if len(accepted) >= k:
                break

        if not accepted:
            reason = (
                "Vector store is empty."
                if self.vector_store.count() == 0
                else f"No indexed knowledge-base chunks met cosine_similarity >= {threshold:.2f}."
            )
            logger.info("RAG retrieval found no relevant context: %s", reason)
            return RetrievalResult(
                query=cleaned_query,
                has_relevant_context=False,
                similarity_metric="cosine_similarity",
                similarity_threshold=threshold,
                top_k=k,
                applied_filters=applied_filters,
                chunks=[],
                no_context_reason=reason,
            )

        logger.info(
            "RAG retrieval returned %s chunk(s) (top_score=%.4f, threshold=%.2f, filters=%s)",
            len(accepted),
            accepted[0].similarity_score,
            threshold,
            applied_filters,
        )
        return RetrievalResult(
            query=cleaned_query,
            has_relevant_context=True,
            similarity_metric="cosine_similarity",
            similarity_threshold=threshold,
            top_k=k,
            applied_filters=applied_filters,
            chunks=accepted,
            no_context_reason=None,
        )
