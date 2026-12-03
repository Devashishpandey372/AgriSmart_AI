# AgriSmart AI — Agricultural Knowledge Base Source Catalog

All candidate knowledge sources in [`corpus_manifest.json`](corpus_manifest.json) were inspected live via HTTP/PDF verification on **2026-12-03**.

## Source Approval Rules
- **`verified_ingestable`:** HTTP accessible, text extractable (`pypdf` / HTML parser verified), and carries explicit non-commercial academic/research reuse terms or open-access licensing.
- **`verified_link_only`:** Live HTTP `200`, useful official reference link/citation, but either lacks explicit republication/RAG ingestion terms or states `All Rights Reserved`. Must **not** be auto-ingested without permission.
- **`needs_manual_review`:** Client-rendered SPA or portal requiring manual inspection to locate downloadable static guides and license metadata.
- **`inaccessible`:** TLS hostname mismatch, DNS failure, HTTP 404, or connection timeout observed during verification.

---

## Verified Catalog Summary

| Status | Count |
| :--- | :---: |
| `verified_ingestable` | 5 |
| `verified_link_only` | 10 |
| `needs_manual_review` | 1 |
| `inaccessible` | 3 |
| **Total Inspected Entries** | **19** |

---

## Source Catalog

| Title | Publisher | Crop / Category | Language | Status | Source URL |
| :--- | :--- | :--- | :---: | :--- | :--- |
| Chapter 8 - ETc under soil water stress conditions (FAO Paper 56) | FAO | General / Irrigation, Soil Health | `en` | `verified_ingestable` | https://www.fao.org/4/x0490e/x0490e0e.htm |
| Crop evapotranspiration — Guidelines for computing crop water requirements (FAO Paper 56 TOC) | FAO | General / Irrigation, Climate | `en` | `verified_ingestable` | https://www.fao.org/4/x0490e/x0490e00.htm |
| Integrated Pest Management (IPM) — Pest and Pesticide Management | FAO | General / Pest & Disease Mgmt | `en` | `verified_ingestable` | https://www.fao.org/pest-and-pesticide-management/ipm/integrated-pest-management/en/ |
| Field Guide for IPM Training (Participatory Ecological Guide) | FAO | Rice, Vegetables / IPM, Soil | `en` | `verified_ingestable` | https://openknowledge.fao.org/server/api/core/bitstreams/8b9c6306-ebca-4814-8e99-4b032b62d076/content |
| Save and Grow Fact Sheet - 1: Push-pull Fights Pests | FAO | Maize / Pest Mgmt, Crop Prod | `en` | `verified_ingestable` | https://openknowledge.fao.org/server/api/core/bitstreams/ade4ebb2-fb42-4b8f-82dd-dc2d5921b64f/content |
| FAO Knowledge Repository (Home) | FAO | General Agriculture | `en` | `verified_link_only` | https://openknowledge.fao.org/ |
| ICAR Official Portal — English | ICAR | General / Crop Production | `en` | `verified_link_only` | https://icar.org.in/ |
| ICAR Official Portal — Hindi (हिन्दी) | ICAR | General / Soil & Crops | `hi` | `verified_link_only` | https://icar.org.in/hi |
| Agro-Advisory Service on Rice | ICAR-CRRI / NRRI, Cuttack | Rice / Production, IPM, Fertilizer | `en` | `verified_link_only` | https://icar-crri.in/agro-advisory-on-rice/ |
| ICAR-IIRR Vision 2050 | ICAR-IIRR, Hyderabad | Rice / Crop Production | `en` | `verified_link_only` | https://icar-iirr.org/IIRRVision2050.pdf |
| Good Agricultural Practices (GAP) for Potato (Tech. Bull. 108) | ICAR-CPRI, Shimla | Potato / GAP, Soil, Fertilizer | `en` | `verified_link_only` | https://icarcpri.res.in/WriteReadData/LINKS/GAP_Technical_Bulletin_108cf4149c3-240b-4452-9c1c-545d02c79e7f.pdf |
| Model Training Course on Disease & Pest Management in Potato | ICAR-CPRI, Shimla | Potato / Disease & Pest Mgmt | `en` | `verified_link_only` *(All Rights Reserved)* | https://icarcpri.res.in/WriteReadData/LINKS/Training_DiseasePestManagement26d933ee-6f0b-49ba-b5d5-f6bc5c58cd9ceb8e3ee7-af1e-497d-ba36-a5ca08fce89c.pdf |
| ICAR-IIVR Technical Bulletins | ICAR-IIVR, Varanasi | Tomato, Vegetables | `en` | `verified_link_only` | https://icariivr.org.in/publications/technical-bulletin/ |
| Indian Farming — ICAR e-Publications | ICAR | Wheat, Rice, Pulses | `en` | `verified_link_only` | https://epubs.icar.org.in/index.php/IndFarm |
| Department of Agriculture & Farmers Welfare Portal | MoA&FW, Govt. of India | General / Soil Health | `en` | `verified_link_only` | https://agriwelfare.gov.in/ |
| Soil Health Card (SHC) Portal | DAC&FW, Govt. of India | Soil Health, Fertilizer | `en` | `needs_manual_review` *(SPA)* | https://soilhealth.dac.gov.in/ |
| ICAR Legacy Domain | ICAR | General Agriculture | `en` | `inaccessible` *(TLS mismatch)* | https://icar.gov.in/ |
| ICAR-IIWBR Wheat Portal | ICAR-IIWBR, Karnal | Wheat / Crop Production | `en` | `inaccessible` *(Timeout)* | https://iiwbr.org.in/ |
| TNAU Agritech Portal | TNAU | Rice, Wheat, Maize, Tomato, Potato | `en` | `inaccessible` *(Connect timeout)* | https://agritech.tnau.ac.in/ |

---

## Current Ingestion Snapshot (ChromaDB `agrismart_agriculture_kb`)
- **Eligible & Successfully Ingested Sources:** **5** FAO sources (`42` PDF pages + `3` HTML documents = **45** extracted pages/documents)
- **Total Clean Chunks Indexed:** **70** (`21` Ch.8 HTML, `3` Paper-56 TOC HTML, `2` IPM Overview HTML, `40` IPM Field Guide PDF pages, `4` Save & Grow Push-Pull PDF pages)
- **Idempotency Check:** Second run skipped **5 / 5** unchanged documents (`duplicates_skipped: 5`, `chunks_created: 0`) and skipped all **14** unapproved/inaccessible entries.
- **Known Content Gap:** Crop-specific Indian Nutrient/NPK, Wheat/Potato/Tomato management, and Soil Health Card guidelines remain outside the indexed vector store until open-license Indian agricultural publications are verified for ingestion.
