# AgriSmart AI — Phase 6 Local Agricultural RAG Subsystem

This package implements the local Retrieval-Augmented Generation (RAG) knowledge foundation inside `ml-service/rag/`.

---

## 1. Architecture & Directory Layout

```text
ml-service/rag/
├── embeddings/
│   └── embedding_provider.py    # Lazy CPU-first `intfloat/multilingual-e5-small` (384-D) with `passage:` / `query:` prefixes
├── ingestion/
│   ├── document_loader.py       # pypdf page-by-page PDF loader + O(N) DOM-walking BeautifulSoup HTML extractor + TXT
│   ├── text_cleaner.py          # NFC Unicode, Hindi Devanagari, NPK/pH/unit preservation, control-char/page-number cleanup
│   ├── chunker.py               # Token-aware overlapping chunker (~700 tokens, 100 overlap) + deterministic SHA-256 IDs
│   └── ingest_knowledge_base.py # Governance-enforced, SHA-256 deduplicated, idempotent CLI & pipeline
├── knowledge_base/
│   ├── corpus_manifest.json     # 19 inspected official agricultural entries with provenance & license audit
│   ├── downloads/               # Gitignored cached raw downloads of approved (`verified_ingestable`) sources
│   └── README.md                # Source catalog & ingestion eligibility summary
├── retrieval/
│   └── retriever_service.py     # Filtered, source-deduplicated, threshold-enforced semantic retrieval
├── storage/
│   ├── .gitkeep                 # Persistent ChromaDB index (`storage/chroma/`) & `ingestion_state.json` (gitignored)
├── tests/
│   ├── test_phase6a_dependencies.py
│   └── test_rag_pipeline.py
└── vector_store/
    └── vector_store_provider.py # Abstract `BaseVectorStoreProvider` + persistent `ChromaVectorStoreProvider`
```

---

## 2. Embedding & Vector Database Configuration

- **Embedding Model:** `intfloat/multilingual-e5-small` (`384`-dimensional normalized dense vectors)
- **Verified Cached Model Revision:** `614241f622f53c4eeff9890bdc4f31cfecc418b3`
- **Device & Batching:** Defaults to CPU (`RAG_EMBEDDING_DEVICE=cpu`, `RAG_EMBEDDING_BATCH_SIZE=16`), lazy-loaded once via thread lock, never downloaded on application startup once cached locally.
- **E5 Instruction Prefixes:** Passages use `"passage: <text>"`; search queries use `"query: <text>"`.
- **Tokenizer Window Note:** `TextChunker` targets `700` tokens per chunk (`100` overlap) using the E5 Hugging Face tokenizer (`chunk_tokens=700, overlap_tokens=100`). Note that `multilingual-e5-small` has a `512`-token transformer context limit during forward encoding; chunks longer than `512` tokens truncate tail tokens cleanly when embedded, and chunk size can be tuned down (e.g. `450` tokens) in future optimization passes without changing the architecture.
- **Vector Store:** Persistent ChromaDB (`chromadb==1.5.9`) under `ml-service/rag/storage/chroma/`, collection **`agrismart_agriculture_kb`**, HNSW `cosine` space (`metadata={"hnsw:space": "cosine"}`).
- **Stored Chunk Metadata:** `source_id`, `title`, `publisher`, `source_url`, `document_type`, `language`, `categories`, `crop_tags`, `license_status`, `reuse_permission`, `chunk_index`, `token_count`, `chunk_sha256` (SHA-256 content hash), optional `page_number`, `section_title`, and `publication_date`. No farmer PII metadata keys are accepted (`FORBIDDEN_PII_KEYS` guard).

---

## 3. Similarity Metric & Threshold Semantics

- ChromaDB returns cosine distance (`1.0 - cosine_similarity`) for normalized vectors in cosine space.
- `ChromaVectorStoreProvider` converts distance back into **`cosine_similarity` (`1.0 - distance`, bounded in `[-1.0, 1.0]`)**.
- **Important:** Cosine similarity is **not** a calibrated confidence percentage. Normalized `multilingual-e5-small` vectors typically score `~0.77–0.78` even on unrelated English queries and `~0.80–0.89` on aligned agricultural passages.
- **Default Threshold (`0.79`):** Configurable via `RAG_SIMILARITY_THRESHOLD`. Verified empirically: unrelated off-topic technical query (`"How do I configure a Kubernetes ingress TLS certificate?"`) scored `0.7765` and is rejected (`has_relevant_context=False`), while aligned English (`0.8834–0.8908`), Hinglish (`0.8294`), and Hindi Devanagari (`0.8038`) irrigation/IPM queries pass cleanly.

---

## 4. Strict Source Governance & Ingestion Workflow

1. Only manifest entries in `corpus_manifest.json` with `verification_status == "verified_ingestable"`, permitted `reuse_permission`, and non-restricted `license_status` can enter the ingestion pipeline.
2. Unapproved sources (`verified_link_only`, `needs_manual_review`, `inaccessible`, or `all_rights_reserved`) are strictly rejected (`14` entries skipped in dry-run and live ingestion).
3. Canonical `doc_sha256` digests and deterministic chunk IDs (`<source_id>__chunk_<idx>_<sha[:12]>`) prevent duplicate chunks on repeated runs and safely replace chunks when a document updates.

### Running Ingestion & Tests

```bash
cd ml-service

# Check manifest eligibility without downloading or modifying ChromaDB
python -m rag.ingestion.ingest_knowledge_base --dry-run

# Run idempotent ingestion into ml-service/rag/storage/chroma/
python -m rag.ingestion.ingest_knowledge_base

# Run Phase 6A RAG + dependency tests
python -m unittest discover -s rag/tests -v

# Run Phase 3 & Phase 5 regression suite
python -m unittest discover -s tests -v
```

---

## 5. Known Limitations & Unapproved Sources

- **Indexed Knowledge Scope (`5` FAO Sources, `70` Chunks):** Current indexed passages cover FAO Irrigation Paper 56 (water stress & evapotranspiration ETc/ET0 concepts) and FAO Integrated Pest Management / Maize Push-Pull guides in English.
- **Sources Not Approved for Ingestion (`14` entries):** ICAR, CRRI, IIRR, CPRI (`Technical Bulletin 108`, `Disease and Pest Management` marked *All Rights Reserved*), IIVR, *Indian Farming* journal, MoA&FW portal, and the client-rendered Soil Health Card SPA remain excluded pending explicit reuse licensing/manual review; `iiwbr.org.in` and `agritech.tnau.ac.in` timed out from this environment.
- **Language Coverage Limitation:** Cross-lingual retrieval (`multilingual-e5-small`) matched Hindi Devanagari (`0.8038`) and Hinglish with English domain terms (`0.8294`) against English FAO chunks, but full semantic accuracy on pure Hindi/colloquial Hinglish without English loanwords (and Indian Soil Health Card / crop PoP topics not yet in the index) requires Hindi/Indian open-licensed documents and Phase 6B RAG evaluation.
