"""
Downloads a balanced, documented subset of the official PlantVillage dataset
from https://github.com/spMohanty/PlantVillage-Dataset (raw/color).
Features network pre-checks, HTTP retries with exponential backoff, safe resume,
Pillow image verification, and SHA-256 deduplication.
"""

import hashlib
import io
import json
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path

import requests
from PIL import Image
from requests.adapters import HTTPAdapter
from urllib3.util.retry import Retry

BASE_DIR = Path(__file__).resolve().parent.parent
DATASET_DIR = BASE_DIR / "datasets" / "plantvillage_subset"
MANIFEST_PATH = BASE_DIR / "datasets" / "dataset_manifest.json"

REPO_OWNER = "spMohanty"
REPO_NAME = "PlantVillage-Dataset"
MAX_IMAGES_PER_CLASS = 150

SELECTED_CLASSES = [
    "Corn_(maize)___Common_rust_",
    "Corn_(maize)___Northern_Leaf_Blight",
    "Corn_(maize)___healthy",
    "Pepper,_bell___Bacterial_spot",
    "Pepper,_bell___healthy",
    "Potato___Early_blight",
    "Potato___Late_blight",
    "Potato___healthy",
    "Tomato___Bacterial_spot",
    "Tomato___Early_blight",
    "Tomato___Late_blight",
    "Tomato___healthy",
]


def build_session() -> requests.Session:
    session = requests.Session()
    retry = Retry(
        total=4,
        backoff_factor=1.0,
        status_forcelist=[429, 500, 502, 503, 504],
        allowed_methods=["GET"],
    )
    adapter = HTTPAdapter(max_retries=retry, pool_connections=16, pool_maxsize=16)
    session.mount("https://", adapter)
    session.mount("http://", adapter)
    session.headers.update({"User-Agent": "AgriSmart-AI-Dataset-Fetcher"})
    return session


def check_connectivity(session: requests.Session) -> None:
    try:
        resp = session.get(
            f"https://api.github.com/repos/{REPO_OWNER}/{REPO_NAME}",
            timeout=15,
        )
        resp.raise_for_status()
    except Exception as exc:
        raise RuntimeError(
            f"Internet/GitHub connectivity check failed before download: {exc}"
        ) from exc


def fetch_class_file_list(session: requests.Session, class_name: str) -> list[dict]:
    url = f"https://api.github.com/repos/{REPO_OWNER}/{REPO_NAME}/contents/raw/color/{class_name}"
    res = session.get(url, timeout=25)
    res.raise_for_status()
    items = res.json()
    return [
        item
        for item in items
        if item.get("type") == "file"
        and item.get("name", "").lower().endswith((".jpg", ".jpeg", ".png"))
        and item.get("download_url")
    ]


def download_and_validate(
    session: requests.Session, item: dict, dest_dir: Path
) -> tuple[str, str | None, str | None]:
    dest_path = dest_dir / item["name"]
    if dest_path.exists() and dest_path.stat().st_size > 0:
        try:
            raw_bytes = dest_path.read_bytes()
            with Image.open(io.BytesIO(raw_bytes)) as img:
                img.verify()
            sha = hashlib.sha256(raw_bytes).hexdigest()
            return ("exists", str(dest_path), sha)
        except Exception:
            dest_path.unlink(missing_ok=True)

    try:
        resp = session.get(item["download_url"], timeout=25)
        resp.raise_for_status()
        raw_bytes = resp.content
        with Image.open(io.BytesIO(raw_bytes)) as img:
            img.verify()
        sha = hashlib.sha256(raw_bytes).hexdigest()
        dest_path.write_bytes(raw_bytes)
        return ("downloaded", str(dest_path), sha)
    except Exception as exc:
        return ("corrupted", None, str(exc))


def main() -> None:
    session = build_session()
    check_connectivity(session)

    DATASET_DIR.mkdir(parents=True, exist_ok=True)
    seen_hashes: set[str] = set()
    summary = {
        "sourceRepository": f"https://github.com/{REPO_OWNER}/{REPO_NAME}",
        "licenseNote": "PlantVillage dataset (CC0 1.0 Public Domain Dedication per original release)",
        "subsetPath": "raw/color",
        "maxImagesPerClass": MAX_IMAGES_PER_CLASS,
        "classes": {},
        "totalSavedImages": 0,
        "corruptedSkipped": 0,
        "duplicatesSkipped": 0,
    }

    for class_name in SELECTED_CLASSES:
        class_dir = DATASET_DIR / class_name
        class_dir.mkdir(parents=True, exist_ok=True)

        items = fetch_class_file_list(session, class_name)
        total_available = len(items)
        items.sort(key=lambda x: x["name"])
        if len(items) > MAX_IMAGES_PER_CLASS:
            step = len(items) / MAX_IMAGES_PER_CLASS
            selected = [items[int(i * step)] for i in range(MAX_IMAGES_PER_CLASS)]
        else:
            selected = items

        saved_count = 0
        corrupted = 0
        duplicates = 0

        with ThreadPoolExecutor(max_workers=8) as pool:
            futures = [
                pool.submit(download_and_validate, session, item, class_dir)
                for item in selected
            ]
            for fut in as_completed(futures):
                status, path_str, info = fut.result()
                if status == "corrupted":
                    corrupted += 1
                    continue
                sha = info
                if sha in seen_hashes and path_str:
                    duplicates += 1
                    Path(path_str).unlink(missing_ok=True)
                    continue
                if sha:
                    seen_hashes.add(sha)
                    saved_count += 1

        summary["classes"][class_name] = {
            "availableInSource": total_available,
            "savedImages": saved_count,
            "corruptedSkipped": corrupted,
            "duplicatesSkipped": duplicates,
        }
        summary["totalSavedImages"] += saved_count
        summary["corruptedSkipped"] += corrupted
        summary["duplicatesSkipped"] += duplicates
        print(
            f"{class_name:42s} | available={total_available:4d} | saved={saved_count:3d} | dup={duplicates} | bad={corrupted}"
        )

    MANIFEST_PATH.write_text(json.dumps(summary, indent=2), encoding="utf-8")
    print(f"\nTotal saved PlantVillage subset images: {summary['totalSavedImages']}")
    print(f"Manifest written to: {MANIFEST_PATH}")


if __name__ == "__main__":
    main()
