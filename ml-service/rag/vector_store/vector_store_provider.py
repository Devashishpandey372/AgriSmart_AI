"""
Vector store provider abstraction and local persistent ChromaDB backend.
"""

from __future__ import annotations

import logging
from abc import ABC, abstractmethod
from dataclasses import dataclass
from pathlib import Path
from typing import Any, Sequence

logger = logging.getLogger(__name__)

DEFAULT_STORAGE_DIR = Path(__file__).resolve().parent.parent / "storage" / "chroma"
DEFAULT_COLLECTION_NAME = "agrismart_agriculture_kb"
DEFAULT_EMBEDDING_DIMENSION = 384

FORBIDDEN_PII_KEYS = {
    "userid",
    "user_id",
    "email",
    "phone",
    "mobile",
    "password",
    "pincode",
    "farmername",
    "farmer_name",
}


class VectorStoreUnavailableError(RuntimeError):
    """Raised when persistent ChromaDB initialization or operations fail."""


class VectorDimensionError(ValueError):
    """Raised when embedding dimensions do not match the configured collection dimension."""


@dataclass
class VectorRecord:
    """Record to upsert into a vector store."""

    chunk_id: str
    document: str
    embedding: list[float]
    metadata: dict[str, Any]


@dataclass
class VectorMatch:
    """Single semantic search hit returned by the vector store."""

    chunk_id: str
    document: str
    metadata: dict[str, Any]
    distance: float
    similarity_score: float


class BaseVectorStoreProvider(ABC):
    """Abstract interface allowing vector store replacement without rewriting RAG callers."""

    expected_dimension: int
    metric_space: str

    @abstractmethod
    def upsert(self, records: Sequence[VectorRecord]) -> int:
        """Upsert records into the vector store."""

    @abstractmethod
    def delete(self, ids: Sequence[str] | None = None, where: dict[str, Any] | None = None) -> None:
        """Delete chunks by IDs or metadata filter."""

    @abstractmethod
    def count(self) -> int:
        """Return total stored chunks."""

    @abstractmethod
    def get_existing_ids(self, ids: Sequence[str]) -> set[str]:
        """Return subset of provided IDs that already exist in storage."""

    @abstractmethod
    def query(
        self,
        query_embedding: Sequence[float],
        n_results: int = 5,
        where: dict[str, Any] | None = None,
    ) -> list[VectorMatch]:
        """Run similarity search with optional metadata filters."""

    @abstractmethod
    def health_check(self) -> dict[str, Any]:
        """Return storage readiness details."""


class ChromaVectorStoreProvider(BaseVectorStoreProvider):
    """
    Persistent local ChromaDB provider using cosine distance on unit-normalized vectors.
    Distance semantics: cosine_distance = 1.0 - cosine_similarity, so similarity_score = 1.0 - distance.
    """

    def __init__(
        self,
        persist_dir: str | Path = DEFAULT_STORAGE_DIR,
        collection_name: str = DEFAULT_COLLECTION_NAME,
        expected_dimension: int = DEFAULT_EMBEDDING_DIMENSION,
        metric_space: str = "cosine",
    ) -> None:
        self.persist_dir = Path(persist_dir)
        self.collection_name = str(collection_name)
        self.expected_dimension = int(expected_dimension)
        self.metric_space = str(metric_space)
        self._client: Any = None
        self._collection: Any = None

    def _ensure_collection(self) -> Any:
        if self._collection is not None:
            return self._collection

        try:
            import chromadb

            self.persist_dir.mkdir(parents=True, exist_ok=True)
            self._client = chromadb.PersistentClient(path=str(self.persist_dir))
            self._collection = self._client.get_or_create_collection(
                name=self.collection_name,
                metadata={"hnsw:space": self.metric_space},
            )
            return self._collection
        except Exception as exc:
            raise VectorStoreUnavailableError(
                f"Failed to initialize ChromaDB collection '{self.collection_name}' at '{self.persist_dir}': {exc}"
            ) from exc

    def _validate_dimension(self, embedding: Sequence[float], label: str) -> list[float]:
        vec = [float(x) for x in embedding]
        if len(vec) != self.expected_dimension:
            raise VectorDimensionError(
                f"Expected {self.expected_dimension}-D vector for {label}, got {len(vec)}-D."
            )
        return vec

    def _sanitize_metadata(self, metadata: dict[str, Any]) -> dict[str, Any]:
        sanitized: dict[str, Any] = {}
        for k, v in metadata.items():
            if str(k).lower() in FORBIDDEN_PII_KEYS:
                raise ValueError(
                    f"Forbidden private farmer PII metadata key '{k}' cannot enter the public knowledge store."
                )
            if v is None:
                continue
            if isinstance(v, (str, int, float, bool)):
                sanitized[k] = v
            elif isinstance(v, (list, tuple)):
                sanitized[k] = [str(item) for item in v if item is not None]
            else:
                sanitized[k] = str(v)
        return sanitized

    def upsert(self, records: Sequence[VectorRecord]) -> int:
        if not records:
            return 0

        collection = self._ensure_collection()
        ids: list[str] = []
        documents: list[str] = []
        embeddings: list[list[float]] = []
        metadatas: list[dict[str, Any]] = []

        for rec in records:
            if not str(rec.document or "").strip():
                raise ValueError(f"Refusing to index empty document text for chunk '{rec.chunk_id}'.")
            ids.append(str(rec.chunk_id))
            documents.append(str(rec.document))
            embeddings.append(self._validate_dimension(rec.embedding, rec.chunk_id))
            metadatas.append(self._sanitize_metadata(rec.metadata))

        try:
            collection.upsert(
                ids=ids,
                documents=documents,
                embeddings=embeddings,
                metadatas=metadatas,
            )
            return len(ids)
        except Exception as exc:
            raise VectorStoreUnavailableError(f"ChromaDB upsert failed: {exc}") from exc

    def delete(self, ids: Sequence[str] | None = None, where: dict[str, Any] | None = None) -> None:
        if not ids and not where:
            return
        collection = self._ensure_collection()
        try:
            kwargs: dict[str, Any] = {}
            if ids:
                kwargs["ids"] = [str(i) for i in ids]
            if where:
                kwargs["where"] = where
            collection.delete(**kwargs)
        except Exception as exc:
            raise VectorStoreUnavailableError(f"ChromaDB delete failed: {exc}") from exc

    def count(self) -> int:
        collection = self._ensure_collection()
        try:
            return int(collection.count())
        except Exception as exc:
            raise VectorStoreUnavailableError(f"ChromaDB count failed: {exc}") from exc

    def get_existing_ids(self, ids: Sequence[str]) -> set[str]:
        if not ids:
            return set()
        collection = self._ensure_collection()
        try:
            res = collection.get(ids=[str(i) for i in ids], include=[])
            return set(res.get("ids") or [])
        except Exception as exc:
            raise VectorStoreUnavailableError(f"ChromaDB get_existing_ids failed: {exc}") from exc

    def query(
        self,
        query_embedding: Sequence[float],
        n_results: int = 5,
        where: dict[str, Any] | None = None,
    ) -> list[VectorMatch]:
        if n_results <= 0:
            return []

        vec = self._validate_dimension(query_embedding, "query")
        collection = self._ensure_collection()
        total = self.count()
        if total == 0:
            return []

        k = min(int(n_results), total)
        try:
            kwargs: dict[str, Any] = {
                "query_embeddings": [vec],
                "n_results": k,
                "include": ["documents", "metadatas", "distances"],
            }
            if where:
                kwargs["where"] = where

            res = collection.query(**kwargs)
        except Exception as exc:
            raise VectorStoreUnavailableError(f"ChromaDB query failed: {exc}") from exc

        ids = (res.get("ids") or [[]])[0]
        docs = (res.get("documents") or [[]])[0]
        metas = (res.get("metadatas") or [[]])[0]
        dists = (res.get("distances") or [[]])[0]

        matches: list[VectorMatch] = []
        for cid, doc, meta, dist in zip(ids, docs, metas, dists):
            d_val = float(dist)
            if self.metric_space == "cosine":
                sim = max(-1.0, min(1.0, 1.0 - d_val))
            else:
                sim = 1.0 / (1.0 + max(0.0, d_val))

            matches.append(
                VectorMatch(
                    chunk_id=str(cid),
                    document=str(doc),
                    metadata=dict(meta or {}),
                    distance=round(d_val, 6),
                    similarity_score=round(sim, 6),
                )
            )
        return matches

    def health_check(self) -> dict[str, Any]:
        total = self.count()
        return {
            "provider": "chromadb_persistent",
            "collectionName": self.collection_name,
            "persistDir": str(self.persist_dir),
            "metricSpace": self.metric_space,
            "expectedDimension": self.expected_dimension,
            "chunkCount": total,
        }


VectorStoreProvider = ChromaVectorStoreProvider
