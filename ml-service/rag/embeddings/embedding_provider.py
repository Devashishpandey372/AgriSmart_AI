"""
Embedding provider abstraction and local multilingual-e5-small implementation.
"""

from __future__ import annotations

import logging
import os
import shutil
import threading
from abc import ABC, abstractmethod
from pathlib import Path
from typing import Any, Sequence

logger = logging.getLogger(__name__)

DEFAULT_EMBEDDING_MODEL = "intfloat/multilingual-e5-small"
DEFAULT_EMBEDDING_DIMENSION = 384


class EmbeddingUnavailableError(RuntimeError):
    """Raised when embedding model weights cannot be loaded or downloaded."""


class EmbeddingDimensionError(ValueError):
    """Raised when generated embeddings do not match the configured dimension."""


class BaseEmbeddingProvider(ABC):
    """Abstract base class for embedding generators."""

    model_name: str
    dimension: int
    model_revision: str | None

    @abstractmethod
    def embed_documents(
        self, texts: Sequence[str], batch_size: int | None = None
    ) -> list[list[float]]:
        """Embed a batch of document passages."""

    @abstractmethod
    def embed_query(self, query: str) -> list[float]:
        """Embed a single user search query."""

    def get_tokenizer(self) -> Any | None:
        """Return an optional Hugging Face tokenizer matching the embedding model."""
        return None


class MultilingualE5EmbeddingProvider(BaseEmbeddingProvider):
    """
    Lazy-loaded CPU-first embedding provider for `intfloat/multilingual-e5-small` (384-D).

    Uses E5 asymmetric instruction prefixes:
    - Documents: `passage: <text>`
    - Queries:   `query: <text>`
    """

    def __init__(
        self,
        model_name: str | None = None,
        dimension: int = DEFAULT_EMBEDDING_DIMENSION,
        device: str | None = None,
        batch_size: int | None = None,
        cache_dir: str | Path | None = None,
        local_files_only: bool | None = None,
    ) -> None:
        self.model_name = model_name or os.getenv("EMBEDDING_MODEL", DEFAULT_EMBEDDING_MODEL)
        self.dimension = int(dimension)
        self.device = device or os.getenv("RAG_EMBEDDING_DEVICE", "cpu")
        self.batch_size = int(batch_size or os.getenv("RAG_EMBEDDING_BATCH_SIZE", "16"))
        self.cache_dir = str(cache_dir) if cache_dir else os.getenv("RAG_EMBEDDING_CACHE_DIR")
        if local_files_only is None:
            self.local_files_only = (
                os.getenv("RAG_EMBEDDING_LOCAL_ONLY", "false").strip().lower() == "true"
            )
        else:
            self.local_files_only = bool(local_files_only)

        self._model: Any = None
        self._tokenizer: Any = None
        self.model_revision: str | None = None
        self._lock = threading.Lock()

    def is_loaded(self) -> bool:
        return self._model is not None

    def _detect_model_revision(self, model: Any) -> str | None:
        try:
            first_mod = model._first_module()
            auto_model = getattr(first_mod, "auto_model", None)
            cfg = getattr(auto_model, "config", None)
            commit_hash = getattr(cfg, "_commit_hash", None)
            if commit_hash:
                return str(commit_hash)
        except Exception:
            pass

        try:
            repo_dir_name = f"models--{self.model_name.replace('/', '--')}"
            hub_base = (
                Path(self.cache_dir)
                if self.cache_dir
                else Path.home() / ".cache" / "huggingface" / "hub"
            )
            for candidate in [
                hub_base / repo_dir_name / "refs" / "main",
                hub_base / "hub" / repo_dir_name / "refs" / "main",
            ]:
                if candidate.exists():
                    val = candidate.read_text(encoding="utf-8").strip()
                    if val:
                        return val
        except Exception:
            pass
        return None

    def _check_disk_space(self, min_free_mb: int = 800) -> None:
        target = Path(self.cache_dir) if self.cache_dir else Path.home()
        check_path = target if target.exists() else Path(__file__).resolve().parent
        free_bytes = shutil.disk_usage(check_path).free
        free_mb = free_bytes / (1024 * 1024)
        if free_mb < min_free_mb:
            raise EmbeddingUnavailableError(
                f"Insufficient disk space ({free_mb:.0f} MB free) to cache {self.model_name}."
            )

    def _ensure_loaded(self) -> Any:
        if self._model is not None:
            return self._model

        with self._lock:
            if self._model is not None:
                return self._model

            os.environ.setdefault("HF_HUB_DISABLE_SYMLINKS_WARNING", "1")
            self._check_disk_space()

            try:
                from sentence_transformers import SentenceTransformer

                kwargs: dict[str, Any] = {
                    "device": self.device,
                    "local_files_only": self.local_files_only,
                }
                if self.cache_dir:
                    kwargs["cache_folder"] = self.cache_dir

                try:
                    model = SentenceTransformer(self.model_name, **kwargs)
                except Exception as first_err:
                    # Fallback strictly to already-cached local weights if network is offline
                    if not self.local_files_only:
                        try:
                            offline_kwargs = {**kwargs, "local_files_only": True}
                            model = SentenceTransformer(self.model_name, **offline_kwargs)
                        except Exception:
                            raise first_err
                    else:
                        raise

                self._model = model
                self._tokenizer = getattr(model, "tokenizer", None)
                self.model_revision = self._detect_model_revision(model)

                dim_fn = getattr(model, "get_embedding_dimension", None) or getattr(
                    model, "get_sentence_embedding_dimension", None
                )
                actual_dim = dim_fn() if callable(dim_fn) else None
                if actual_dim is not None and int(actual_dim) != self.dimension:
                    raise EmbeddingDimensionError(
                        f"Expected {self.dimension}-D embeddings from {self.model_name}, got {actual_dim}-D."
                    )
                logger.info(
                    "Loaded embedding model %s (dim=%s, device=%s, revision=%s)",
                    self.model_name,
                    self.dimension,
                    self.device,
                    self.model_revision,
                )
                return self._model
            except EmbeddingDimensionError:
                raise
            except Exception as exc:
                raise EmbeddingUnavailableError(
                    f"Unable to load embedding model '{self.model_name}' on device '{self.device}': {exc}"
                ) from exc

    def get_tokenizer(self) -> Any | None:
        if self._tokenizer is not None:
            return self._tokenizer
        try:
            self._ensure_loaded()
        except EmbeddingUnavailableError:
            return None
        return self._tokenizer

    def _validate_vectors(self, vectors: list[list[float]]) -> list[list[float]]:
        for idx, vec in enumerate(vectors):
            if len(vec) != self.dimension:
                raise EmbeddingDimensionError(
                    f"Embedding vector at index {idx} has dimension {len(vec)}, expected {self.dimension}."
                )
        return vectors

    def embed_documents(
        self, texts: Sequence[str], batch_size: int | None = None
    ) -> list[list[float]]:
        if not texts:
            return []

        cleaned_inputs = []
        for idx, text in enumerate(texts):
            item = str(text or "").strip()
            if not item:
                raise ValueError(f"Document passage at index {idx} is empty.")
            cleaned_inputs.append(f"passage: {item}")

        model = self._ensure_loaded()
        effective_batch = int(batch_size or self.batch_size)
        raw = model.encode(
            cleaned_inputs,
            batch_size=effective_batch,
            normalize_embeddings=True,
            show_progress_bar=False,
        )
        vectors = [[float(x) for x in row] for row in raw]
        return self._validate_vectors(vectors)

    def embed_query(self, query: str) -> list[float]:
        cleaned = str(query or "").strip()
        if not cleaned:
            raise ValueError("Query text cannot be empty.")

        model = self._ensure_loaded()
        raw = model.encode(
            [f"query: {cleaned}"],
            batch_size=1,
            normalize_embeddings=True,
            show_progress_bar=False,
        )
        vectors = [[float(x) for x in row] for row in raw]
        return self._validate_vectors(vectors)[0]


# Convenience alias matching Task 1 naming
EmbeddingProvider = MultilingualE5EmbeddingProvider
