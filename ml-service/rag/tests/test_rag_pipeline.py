"""
Comprehensive unit tests for Phase 6A Step 2 RAG pipeline:
document loading, cleaning, chunking, SHA-256 deduplication, manifest/license governance,
embedding validation, ChromaDB persistence, and filtered/thresholded retrieval.
"""

from __future__ import annotations

import hashlib
import json
import shutil
import tempfile
import unittest
from pathlib import Path

from pypdf import PdfWriter

from rag.embeddings.embedding_provider import (
    BaseEmbeddingProvider,
    EmbeddingDimensionError,
    EmbeddingUnavailableError,
    MultilingualE5EmbeddingProvider,
)
from rag.ingestion.chunker import TextChunker
from rag.ingestion.document_loader import (
    DisallowedSourceError,
    DocumentExtractionError,
    load_from_file,
)
from rag.ingestion.ingest_knowledge_base import (
    compute_document_sha256,
    ingest_knowledge_base,
    is_entry_eligible,
)
from rag.ingestion.text_cleaner import clean_text
from rag.retrieval.retriever_service import RetrieverService
from rag.vector_store.vector_store_provider import (
    ChromaVectorStoreProvider,
    VectorDimensionError,
    VectorRecord,
)


class KeywordMockEmbeddingProvider(BaseEmbeddingProvider):
    """
    Deterministic lightweight 384-D mock embedder for offline unit tests.
    Encodes domain keywords into orthogonal basis slots on a 384-D unit vector.
    """

    model_name = "mock-384d-unit-test"
    dimension = 384
    model_revision = "unit-test-rev"

    TOPIC_TERMS = {
        0: ("irrigation", "water", "evapotranspiration", "etc", "moisture", "सिंचाई", "पानी", "sinchai"),
        1: ("pest", "ipm", "push-pull", "borer", "insect", "कीट", "keeda"),
        2: ("soil", "nitrogen", "phosphorus", "potassium", "ph", "npk", "kg/ha", "मिट्टी", "khad"),
        3: ("rice", "paddy", "धान", "chawal"),
        4: ("wheat", "गेहूं", "gehu"),
        5: ("potato", "blight", "आलू", "aloo"),
    }

    def _vectorize(self, text: str) -> list[float]:
        vec = [0.0] * self.dimension
        low = text.lower()
        for slot, terms in self.TOPIC_TERMS.items():
            for term in terms:
                if term in low:
                    vec[slot] += 1.0
        # Fallback tiny hash slot for non-matching orthogonal queries
        if sum(vec) == 0.0:
            idx = 10 + (int(hashlib.sha256(low.encode("utf-8")).hexdigest()[:4], 16) % 300)
            vec[idx] = 1.0
        norm = sum(x * x for x in vec) ** 0.5
        return [x / norm for x in vec]

    def embed_documents(self, texts, batch_size=None):
        return [self._vectorize(f"passage: {t}") for t in texts]

    def embed_query(self, query: str):
        return self._vectorize(f"query: {query}")


def _create_sample_pdf(path: Path, page_texts: list[str]) -> None:
    """Create a synthetic PDF containing text streams and optional blank pages using ReportLab-free objects."""
    # pypdf PdfWriter.add_blank_page creates blank pages; write minimal PDF content stream on non-empty pages
    from pypdf.generic import DecodedStreamObject, DictionaryObject, NameObject

    writer = PdfWriter()
    for text in page_texts:
        page = writer.add_blank_page(width=612, height=792)
        if text.strip():
            font_dict = DictionaryObject(
                {
                    NameObject("/Type"): NameObject("/Font"),
                    NameObject("/Subtype"): NameObject("/Type1"),
                    NameObject("/BaseFont"): NameObject("/Helvetica"),
                }
            )
            page[NameObject("/Resources")] = DictionaryObject(
                {NameObject("/Font"): DictionaryObject({NameObject("/F1"): font_dict})}
            )
            safe_txt = text.replace("\\", "\\\\").replace("(", "\\(").replace(")", "\\)")
            stream = DecodedStreamObject()
            stream.set_data(f"BT /F1 12 Tf 72 720 Td ({safe_txt}) Tj ET".encode("latin-1", errors="replace"))
            page[NameObject("/Contents")] = writer._add_object(stream)
    with open(path, "wb") as f:
        writer.write(f)


class TestRAGPipeline(unittest.TestCase):
    def setUp(self):
        self.tmp_dir = Path(tempfile.mkdtemp(prefix="agrismart_rag_unit_"))

    def tearDown(self):
        shutil.rmtree(self.tmp_dir, ignore_errors=True)

    # 1 & 2. English extraction, Hindi Devanagari & notation preservation
    def test_english_and_hindi_text_preservation(self):
        sample = (
            "  Apply   Nitrogen (N: 120 kg/ha), Phosphorus (P2O5: 60 kg/ha), "
            "K2O: 40 kg/ha at pH 6.5 and rainfall 250 mm.\n\n"
            "12\n\n"
            "धान की फसल में सिंचाई प्रबंधन और मिट्टी की नमी बनाए रखें।\n"
            "1. Use drip irrigation when ETc exceeds readily available water.\n"
        )
        cleaned = clean_text(sample)
        self.assertIn("N: 120 kg/ha", cleaned)
        self.assertIn("pH 6.5", cleaned)
        self.assertIn("250 mm", cleaned)
        self.assertIn("धान की फसल में सिंचाई प्रबंधन", cleaned)
        self.assertIn("1. Use drip irrigation", cleaned)
        self.assertNotIn("\n\n12\n\n", cleaned)

        txt_path = self.tmp_dir / "agri_note.txt"
        txt_path.write_text(sample, encoding="utf-8")
        doc = load_from_file(
            txt_path,
            {
                "source_id": "test_en_hi",
                "title": "Bilingual Note",
                "publisher": "Test Org",
                "source_url": "https://example.org/note.txt",
                "document_type": "text",
                "language": "hi",
                "categories": ["irrigation"],
                "crop_tags": ["rice"],
                "license_status": "open_access",
                "reuse_permission": "open_access",
                "verification_status": "verified_ingestable",
            },
        )
        self.assertEqual(doc.source_id, "test_en_hi")
        self.assertIn("धान की फसल", doc.combined_text())

    # 3. PDF page metadata preservation & blank page skipping
    def test_pdf_extraction_page_metadata_and_blank_skipping(self):
        pdf_path = self.tmp_dir / "sample.pdf"
        _create_sample_pdf(
            pdf_path,
            [
                "Page one irrigation guidelines with 50 mm application.",
                "",  # blank page should be skipped
                "Page three soil moisture and root zone depth notes.",
            ],
        )
        doc = load_from_file(
            pdf_path,
            {
                "source_id": "pdf_001",
                "title": "Sample PDF Manual",
                "publisher": "FAO",
                "source_url": "https://example.org/sample.pdf",
                "document_type": "pdf",
                "language": "en",
                "publication_date": "2020",
                "categories": ["irrigation"],
                "crop_tags": ["rice"],
            },
        )
        self.assertEqual(doc.total_pages, 3)
        self.assertEqual(len(doc.pages), 2)
        self.assertEqual(doc.pages[0].page_number, 1)
        self.assertEqual(doc.pages[1].page_number, 3)

        chunks = TextChunker(chunk_tokens=100, overlap_tokens=20).chunk_document(doc)
        self.assertEqual(len(chunks), 2)
        self.assertEqual(chunks[0].metadata["page_number"], 1)
        self.assertEqual(chunks[1].metadata["page_number"], 3)
        self.assertEqual(chunks[0].metadata["source_url"], "https://example.org/sample.pdf")

    # 4. HTML extraction stripping script/style/nav boilerplate
    def test_html_extraction_strips_boilerplate_and_keeps_structure(self):
        html_path = self.tmp_dir / "sample.html"
        html_path.write_text(
            """
            <html>
              <head><title>Soil Water Stress Guide</title><style>.x{color:red}</style></head>
              <body>
                <nav>Skip Nav Link Menu</nav>
                <main>
                  <h1>Soil Water Balance</h1>
                  <p>Readily available water supports optimum crop transpiration.</p>
                  <table><tr><th>Crop</th><th>Kc</th></tr><tr><td>Rice</td><td>1.15</td></tr></table>
                </main>
                <footer>Copyright Footer Boilerplate</footer>
                <script>console.log('ignored script');</script>
              </body>
            </html>
            """,
            encoding="utf-8",
        )
        doc = load_from_file(
            html_path,
            {
                "source_id": "html_001",
                "title": "",
                "publisher": "FAO",
                "source_url": "https://example.org/guide.html",
                "document_type": "html",
                "language": "en",
            },
        )
        combined = doc.combined_text()
        self.assertEqual(doc.title, "Soil Water Stress Guide")
        self.assertIn("Soil Water Balance", combined)
        self.assertIn("Rice | 1.15", combined)
        self.assertNotIn("Skip Nav Link Menu", combined)
        self.assertNotIn("ignored script", combined)
        self.assertNotIn("Copyright Footer Boilerplate", combined)

    # 5. Text chunking, overlap & 6. Empty document handling
    def test_chunking_overlap_and_empty_handling(self):
        chunker = TextChunker(chunk_tokens=40, overlap_tokens=10)
        paras = [
            f"Paragraph {i} explains soil nitrogen retention and irrigation scheduling for smallholder farms."
            for i in range(1, 10)
        ]
        chunks = chunker.chunk_text("\n\n".join(paras))
        self.assertGreater(len(chunks), 2)
        # Verify adjacent chunks share overlapping tail paragraph text
        first_text, _ = chunks[0]
        second_text, _ = chunks[1]
        first_last_line = first_text.split("\n\n")[-1]
        self.assertIn(first_last_line, second_text)
        self.assertEqual(chunker.chunk_text("   \n\n  "), [])

        empty_html = self.tmp_dir / "empty.html"
        empty_html.write_text("<html><body><script>var x=1;</script></body></html>", encoding="utf-8")
        with self.assertRaises(DocumentExtractionError):
            load_from_file(
                empty_html,
                {"source_id": "empty_01", "title": "Empty", "publisher": "X", "source_url": "http://x"},
            )

    # 7. SHA-256 deterministic IDs
    def test_sha256_deterministic_chunk_ids_and_doc_hash(self):
        txt = self.tmp_dir / "det.txt"
        txt.write_text("Balanced phosphorus and potassium improve root vigor.", encoding="utf-8")
        meta = {
            "source_id": "det_src",
            "title": "Determinism",
            "publisher": "FAO",
            "source_url": "https://example.org/det",
            "document_type": "text",
            "language": "en",
        }
        doc1 = load_from_file(txt, meta)
        doc2 = load_from_file(txt, meta)
        self.assertEqual(compute_document_sha256(doc1), compute_document_sha256(doc2))

        chunker = TextChunker(chunk_tokens=700, overlap_tokens=100)
        c1 = chunker.chunk_document(doc1)
        c2 = chunker.chunk_document(doc2)
        self.assertEqual([c.chunk_id for c in c1], [c.chunk_id for c in c2])

    # 8. Duplicate ingestion prevention & 9-10. Manifest/License governance
    def test_manifest_governance_and_duplicate_ingestion_prevention(self):
        # Governance assertions
        self.assertFalse(
            is_entry_eligible(
                {
                    "verification_status": "verified_link_only",
                    "license_status": "unclear",
                    "reuse_permission": "not_confirmed",
                }
            )[0]
        )
        self.assertFalse(
            is_entry_eligible(
                {
                    "verification_status": "verified_ingestable",
                    "license_status": "all_rights_reserved",
                    "reuse_permission": "permitted_non_commercial_with_attribution",
                }
            )[0]
        )
        self.assertTrue(
            is_entry_eligible(
                {
                    "verification_status": "verified_ingestable",
                    "license_status": "fao_open_access_terms",
                    "reuse_permission": "permitted_non_commercial_with_attribution",
                }
            )[0]
        )

        # Build temp local download cache & manifest
        dl_dir = self.tmp_dir / "downloads"
        dl_dir.mkdir(parents=True, exist_ok=True)
        approved_html = dl_dir / "approved_fao_01.html"
        approved_html.write_text(
            "<html><head><title>FAO IPM Guide</title></head><body><p>Integrated pest management reduces unnecessary insecticide sprays in rice and maize.</p></body></html>",
            encoding="utf-8",
        )

        manifest_path = self.tmp_dir / "manifest.json"
        manifest_path.write_text(
            json.dumps(
                {
                    "manifest_version": "1.0",
                    "sources": [
                        {
                            "source_id": "approved_fao_01",
                            "title": "FAO IPM Guide",
                            "publisher": "FAO",
                            "source_url": "https://example.org/fao_ipm.html",
                            "document_type": "html",
                            "language": "en",
                            "publication_date": "2020",
                            "license_status": "fao_open_access_terms",
                            "reuse_permission": "permitted_non_commercial_with_attribution",
                            "verification_status": "verified_ingestable",
                            "categories": ["pest_management"],
                            "crop_tags": ["rice", "maize"],
                        },
                        {
                            "source_id": "restricted_icar_02",
                            "title": "Restricted Potato Manual",
                            "publisher": "ICAR-CPRI",
                            "source_url": "https://example.org/restricted.pdf",
                            "document_type": "pdf",
                            "language": "en",
                            "license_status": "all_rights_reserved",
                            "reuse_permission": "prohibited_without_author_permission",
                            "verification_status": "verified_link_only",
                            "categories": ["disease_management"],
                            "crop_tags": ["potato"],
                        },
                    ],
                }
            ),
            encoding="utf-8",
        )

        store = ChromaVectorStoreProvider(
            persist_dir=self.tmp_dir / "chroma_db",
            collection_name="unit_kb_test",
            expected_dimension=384,
        )
        embedder = KeywordMockEmbeddingProvider()
        state_path = self.tmp_dir / "state.json"

        # Trying to force an unapproved source must raise DisallowedSourceError
        with self.assertRaises(DisallowedSourceError):
            ingest_knowledge_base(
                manifest_path=manifest_path,
                download_dir=dl_dir,
                state_path=state_path,
                embedding_provider=embedder,
                vector_store=store,
                source_id="restricted_icar_02",
            )

        # First run: ingests approved source, skips unapproved
        rep1 = ingest_knowledge_base(
            manifest_path=manifest_path,
            download_dir=dl_dir,
            state_path=state_path,
            embedding_provider=embedder,
            vector_store=store,
        )
        self.assertEqual(rep1["ingested_documents"], 1)
        self.assertEqual(rep1["ineligible_skipped"], 1)
        self.assertEqual(store.count(), rep1["chunks_created"])

        # Second run (idempotent): skips unchanged document cleanly without adding duplicates
        rep2 = ingest_knowledge_base(
            manifest_path=manifest_path,
            download_dir=dl_dir,
            state_path=state_path,
            embedding_provider=embedder,
            vector_store=store,
        )
        self.assertEqual(rep2["ingested_documents"], 0)
        self.assertEqual(rep2["duplicates_skipped"], 1)
        self.assertEqual(store.count(), rep1["chunks_created"])

        # Updating source content refreshes chunks cleanly
        approved_html.write_text(
            "<html><head><title>FAO IPM Guide</title></head><body><p>Updated ecological IPM monitoring and biological control practices for tomato and rice crops.</p></body></html>",
            encoding="utf-8",
        )
        rep3 = ingest_knowledge_base(
            manifest_path=manifest_path,
            download_dir=dl_dir,
            state_path=state_path,
            embedding_provider=embedder,
            vector_store=store,
        )
        self.assertEqual(rep3["updated_documents"], 1)
        self.assertEqual(store.count(), rep3["chunks_created"])

    # 11 & 18. Embedding dimension validation & missing model error handling
    def test_embedding_dimension_validation_and_missing_model(self):
        store = ChromaVectorStoreProvider(
            persist_dir=self.tmp_dir / "chroma_dim",
            collection_name="dim_test_col",
            expected_dimension=384,
        )
        with self.assertRaises(VectorDimensionError):
            store.upsert(
                [
                    VectorRecord(
                        chunk_id="bad_dim",
                        document="test text",
                        embedding=[0.1, 0.2, 0.3],
                        metadata={"source_id": "s1"},
                    )
                ]
            )
        with self.assertRaises(VectorDimensionError):
            store.query([0.1, 0.2, 0.3], n_results=1)

        bad_embedder = MultilingualE5EmbeddingProvider(
            model_name="nonexistent-org/nonexistent-agri-e5-model",
            local_files_only=True,
        )
        with self.assertRaises(EmbeddingUnavailableError):
            bad_embedder.embed_query("rice irrigation")

        # Validate internal dimension check raises EmbeddingDimensionError
        e5 = MultilingualE5EmbeddingProvider()
        with self.assertRaises(EmbeddingDimensionError):
            e5._validate_vectors([[0.1] * 10])

    # 12-17. Persistence across reopen, metadata filter, top-K, source dedup, threshold & no-context
    def test_chromadb_persistence_filters_topk_dedup_threshold_and_nocontext(self):
        persist_path = self.tmp_dir / "chroma_persist"
        embedder = KeywordMockEmbeddingProvider()
        store1 = ChromaVectorStoreProvider(
            persist_dir=persist_path,
            collection_name="persist_col",
            expected_dimension=384,
        )

        docs_data = [
            (
                "s_irrig__chunk_0000_aaa",
                "Irrigation water stress and evapotranspiration ETc deficit scheduling in rice fields.",
                {
                    "source_id": "s_irrig",
                    "title": "FAO Paper 56 Irrigation",
                    "publisher": "FAO",
                    "source_url": "https://www.fao.org/4/x0490e/x0490e0e.htm",
                    "language": "en",
                    "page_number": 1,
                    "categories": ["irrigation"],
                    "crop_tags": ["rice"],
                },
            ),
            (
                "s_irrig__chunk_0001_bbb",
                "Soil water balance and readily available water thresholds for irrigation planning.",
                {
                    "source_id": "s_irrig",
                    "title": "FAO Paper 56 Irrigation",
                    "publisher": "FAO",
                    "source_url": "https://www.fao.org/4/x0490e/x0490e0e.htm",
                    "language": "en",
                    "page_number": 2,
                    "categories": ["irrigation"],
                    "crop_tags": ["general"],
                },
            ),
            (
                "s_ipm__chunk_0000_ccc",
                "Integrated pest management IPM reduces insect pest damage and preserves beneficial predators in rice.",
                {
                    "source_id": "s_ipm",
                    "title": "FAO Field Guide for IPM",
                    "publisher": "FAO",
                    "source_url": "https://www.fao.org/3/ca8334en/ca8334en.pdf",
                    "language": "en",
                    "page_number": 4,
                    "categories": ["pest_management"],
                    "crop_tags": ["rice"],
                },
            ),
            (
                "s_hi__chunk_0000_ddd",
                "धान की फसल में समय पर सिंचाई और पानी प्रबंधन की सलाह।",
                {
                    "source_id": "s_hi",
                    "title": "Hindi Rice Note",
                    "publisher": "Test Extension",
                    "source_url": "https://example.org/hi",
                    "language": "hi",
                    "categories": ["irrigation"],
                    "crop_tags": ["rice"],
                },
            ),
        ]
        vecs = embedder.embed_documents([d[1] for d in docs_data])
        store1.upsert(
            [
                VectorRecord(chunk_id=d[0], document=d[1], embedding=v, metadata=d[2])
                for d, v in zip(docs_data, vecs)
            ]
        )
        # Drop client and reopen persistent directory
        store1 = None
        store2 = ChromaVectorStoreProvider(
            persist_dir=persist_path,
            collection_name="persist_col",
            expected_dimension=384,
        )
        self.assertEqual(store2.count(), 4)

        retriever = RetrieverService(
            embedding_provider=embedder,
            vector_store=store2,
            default_top_k=5,
            default_similarity_threshold=0.50,
        )

        # Metadata filter (language=hi)
        hi_res = retriever.retrieve("सिंचाई", filters={"language": "hi"})
        self.assertTrue(hi_res.has_relevant_context)
        self.assertEqual(len(hi_res.chunks), 1)
        self.assertEqual(hi_res.chunks[0].source_id, "s_hi")

        # Crop + Category filter
        ipm_res = retriever.retrieve(
            "rice insect pest IPM",
            filters={"crop": "rice", "category": "pest_management"},
        )
        self.assertTrue(ipm_res.has_relevant_context)
        self.assertEqual(ipm_res.chunks[0].source_id, "s_ipm")

        # Source deduplication (s_irrig has 2 chunks -> cap to 1 per source)
        dedup_res = retriever.retrieve(
            "irrigation water stress rice",
            filters={"language": "en"},
            deduplicate_sources=True,
            max_chunks_per_source=1,
        )
        source_ids = [c.source_id for c in dedup_res.chunks]
        self.assertEqual(len(source_ids), len(set(source_ids)))

        # Top-K limit
        topk_res = retriever.retrieve("rice irrigation pest", top_k=2, deduplicate_sources=False)
        self.assertLessEqual(len(topk_res.chunks), 2)

        # Relevance threshold + No-context behavior for unrelated domain query
        no_ctx = retriever.retrieve(
            "quantum blockchain stock trading algorithm",
            similarity_threshold=0.80,
        )
        self.assertFalse(no_ctx.has_relevant_context)
        self.assertEqual(no_ctx.chunks, [])
        self.assertIsNotNone(no_ctx.no_context_reason)


if __name__ == "__main__":
    unittest.main(verbosity=2)
