"""
Phase 6A Step 1 dependency verification & lightweight ChromaDB persistent-storage smoke test.
NOTE: The ChromaDB smoke test uses lightweight 4-D dummy numeric vectors purely to verify
local SQLite/HNSW persistent storage and teardown — NOT semantic retrieval quality.
"""

import shutil
import sys
import tempfile
import unittest
from pathlib import Path


class TestPhase6ADependencies(unittest.TestCase):
    def test_core_and_rag_imports(self):
        import chromadb
        import fastapi
        import numpy as np
        import pypdf
        import sentence_transformers
        import tensorflow as tf
        import torch

        self.assertEqual(sys.version_info.major, 3)
        self.assertGreaterEqual(sys.version_info.minor, 10)
        self.assertTrue(hasattr(chromadb, "PersistentClient"))
        self.assertTrue(hasattr(pypdf, "PdfReader"))
        self.assertTrue(hasattr(sentence_transformers, "SentenceTransformer"))
        self.assertTrue(fastapi.__version__)
        self.assertTrue(tf.__version__.startswith("2.18"))
        self.assertTrue(torch.__version__)
        self.assertTrue(np.__version__.startswith("1.26"))

    def test_chromadb_persistent_storage_smoke(self):
        import chromadb

        temp_dir = Path(tempfile.mkdtemp(prefix="agrismart_chroma_smoke_"))
        client = None
        try:
            client = chromadb.PersistentClient(path=str(temp_dir))
            collection = client.get_or_create_collection(name="smoke_test_collection")
            collection.upsert(
                ids=["doc_1", "doc_2"],
                embeddings=[
                    [0.95, 0.05, 0.0, 0.0],
                    [0.0, 0.05, 0.95, 0.0],
                ],
                documents=[
                    "Soil health card dummy storage check record 1.",
                    "Irrigation scheduling dummy storage check record 2.",
                ],
                metadatas=[
                    {"source_id": "smoke_001", "topic": "soil_health"},
                    {"source_id": "smoke_002", "topic": "irrigation"},
                ],
            )
            self.assertEqual(collection.count(), 2)
            res = collection.query(
                query_embeddings=[[0.94, 0.06, 0.0, 0.0]],
                n_results=1,
            )
            self.assertEqual(res["ids"][0][0], "doc_1")
        finally:
            client = None
            shutil.rmtree(temp_dir, ignore_errors=True)


if __name__ == "__main__":
    unittest.main(verbosity=2)
