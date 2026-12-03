"""
AgriSmart AI — Plant Disease Detection Training Script (MobileNetV2 Transfer Learning)

Workflow:
1. Loads verified RGB images from ml-service/disease/datasets/plantvillage_subset/
2. Deduplicates exact (SHA-256) and near-duplicate (8x8 perceptual dHash) images BEFORE splitting
   to prevent train/validation/test data leakage.
3. Performs stratified 70% train / 15% validation / 15% test split (random_state=42).
4. Builds MobileNetV2 transfer-learning architecture (224x224x3 RGB, [-1, 1] normalization,
   GlobalAveragePooling2D, Dropout, Dense head).
5. Stage 1: Trains classification head with frozen MobileNetV2 base + data augmentation + EarlyStopping.
6. Stage 2: Fine-tunes top 20 layers (keeping BatchNormalization layers frozen) at low LR (1e-5).
7. Evaluates strictly on the held-out test set and exports metrics, confusion matrix, and training plots.
"""

import hashlib
import json
from collections import Counter
from datetime import datetime, timezone
from pathlib import Path

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
import tensorflow as tf
from PIL import Image
from sklearn.metrics import (
    accuracy_score,
    classification_report,
    confusion_matrix,
    f1_score,
    precision_score,
    recall_score,
)
from sklearn.model_selection import train_test_split

SEED = 42
tf.keras.utils.set_random_seed(SEED)
np.random.seed(SEED)

BASE_DIR = Path(__file__).resolve().parent.parent
DATASET_DIR = BASE_DIR / "datasets" / "plantvillage_subset"
MODELS_DIR = BASE_DIR / "models"
REPORTS_DIR = BASE_DIR / "reports"

IMG_SIZE = (224, 224)
BATCH_SIZE = 32
STAGE1_EPOCHS = 10
STAGE2_EPOCHS = 5
CONFIDENCE_THRESHOLD = 0.60
MODEL_VERSION = "disease-mobilenetv2-v1.0.0"

CLASS_DISPLAY_MAP = {
    "Corn_(maize)___Common_rust_": ("Corn (Maize)", "Common Rust"),
    "Corn_(maize)___Northern_Leaf_Blight": ("Corn (Maize)", "Northern Leaf Blight"),
    "Corn_(maize)___healthy": ("Corn (Maize)", "Healthy"),
    "Pepper,_bell___Bacterial_spot": ("Bell Pepper", "Bacterial Spot"),
    "Pepper,_bell___healthy": ("Bell Pepper", "Healthy"),
    "Potato___Early_blight": ("Potato", "Early Blight"),
    "Potato___Late_blight": ("Potato", "Late Blight"),
    "Potato___healthy": ("Potato", "Healthy"),
    "Tomato___Bacterial_spot": ("Tomato", "Bacterial Spot"),
    "Tomato___Early_blight": ("Tomato", "Early Blight"),
    "Tomato___Late_blight": ("Tomato", "Late Blight"),
    "Tomato___healthy": ("Tomato", "Healthy"),
}


def compute_dhash(img: Image.Image, hash_size: int = 8) -> str:
    gray = img.convert("L").resize((hash_size + 1, hash_size), Image.Resampling.LANCZOS)
    pixels = np.asarray(gray, dtype=np.int16)
    diff = pixels[:, 1:] > pixels[:, :-1]
    bits = "".join("1" if b else "0" for b in diff.flatten())
    return hex(int(bits, 2))


def collect_verified_images() -> tuple[list[Path], list[int], list[str], dict]:
    if not DATASET_DIR.exists():
        raise FileNotFoundError(f"Disease dataset directory not found: {DATASET_DIR}")

    class_dirs = sorted([d for d in DATASET_DIR.iterdir() if d.is_dir()], key=lambda d: d.name)
    class_names = [d.name for d in class_dirs]

    seen_sha: set[str] = set()
    seen_dhash: set[str] = set()
    corrupted_files = 0
    exact_dups = 0
    near_dups = 0

    file_paths: list[Path] = []
    labels: list[int] = []

    for label_idx, class_dir in enumerate(class_dirs):
        files = sorted(
            [p for p in class_dir.iterdir() if p.is_file() and p.suffix.lower() in {".jpg", ".jpeg", ".png"}]
        )
        for img_path in files:
            try:
                raw_bytes = img_path.read_bytes()
                sha = hashlib.sha256(raw_bytes).hexdigest()
                if sha in seen_sha:
                    exact_dups += 1
                    continue

                with Image.open(img_path) as img:
                    rgb_img = img.convert("RGB")
                    dhash = compute_dhash(rgb_img)

                if dhash in seen_dhash:
                    near_dups += 1
                    continue

                seen_sha.add(sha)
                seen_dhash.add(dhash)
                file_paths.append(img_path)
                labels.append(label_idx)
            except Exception:
                corrupted_files += 1

    audit = {
        "totalUniqueVerifiedImages": len(file_paths),
        "corruptedSkipped": corrupted_files,
        "exactDuplicatesSkipped": exact_dups,
        "nearDuplicatesSkipped": near_dups,
        "numClasses": len(class_names),
        "classDistribution": {
            class_names[idx]: count for idx, count in sorted(Counter(labels).items())
        },
    }
    return file_paths, labels, class_names, audit


def decode_and_resize(path_tensor: tf.Tensor, label_tensor: tf.Tensor):
    raw = tf.io.read_file(path_tensor)
    img = tf.image.decode_image(raw, channels=3, expand_animations=False)
    img = tf.image.resize(img, IMG_SIZE)
    img = tf.cast(img, tf.float32)
    return img, label_tensor


def make_dataset(
    paths: list[Path],
    labels: list[int],
    training: bool = False,
    augment_layer: tf.keras.Sequential | None = None,
) -> tf.data.Dataset:
    str_paths = [str(p) for p in paths]
    ds = tf.data.Dataset.from_tensor_slices((str_paths, labels))
    if training:
        ds = ds.shuffle(buffer_size=len(str_paths), seed=SEED, reshuffle_each_iteration=True)
    ds = ds.map(decode_and_resize, num_parallel_calls=tf.data.AUTOTUNE)
    ds = ds.batch(BATCH_SIZE)
    if training and augment_layer is not None:
        ds = ds.map(
            lambda x, y: (augment_layer(x, training=True), y),
            num_parallel_calls=tf.data.AUTOTUNE,
        )
    return ds.prefetch(tf.data.AUTOTUNE)


def build_model(num_classes: int) -> tuple[tf.keras.Model, tf.keras.Model]:
    inputs = tf.keras.Input(shape=(224, 224, 3), name="rgb_image")
    # MobileNetV2 expects pixel values scaled to [-1, 1]
    x = tf.keras.layers.Rescaling(scale=1.0 / 127.5, offset=-1.0, name="mobilenet_rescale")(inputs)

    base_model = tf.keras.applications.MobileNetV2(
        input_shape=(224, 224, 3),
        include_top=False,
        weights="imagenet",
    )
    base_model.trainable = False

    x = base_model(x, training=False)
    x = tf.keras.layers.GlobalAveragePooling2D(name="global_avg_pool")(x)
    x = tf.keras.layers.Dropout(0.3, name="head_dropout_1")(x)
    x = tf.keras.layers.Dense(128, activation="relu", name="head_dense")(x)
    x = tf.keras.layers.Dropout(0.2, name="head_dropout_2")(x)
    outputs = tf.keras.layers.Dense(num_classes, activation="softmax", name="predictions")(x)

    model = tf.keras.Model(inputs=inputs, outputs=outputs, name="agrismart_disease_mobilenetv2")
    return model, base_model


def save_plots(
    audit: dict,
    class_names: list[str],
    history_1: dict,
    history_2: dict,
    cm: np.ndarray,
) -> None:
    REPORTS_DIR.mkdir(parents=True, exist_ok=True)

    # 1. Class distribution bar chart
    counts = [audit["classDistribution"][c] for c in class_names]
    short_labels = [
        f"{CLASS_DISPLAY_MAP.get(c, (c, ''))[0]} - {CLASS_DISPLAY_MAP.get(c, ('', c))[1]}"
        for c in class_names
    ]
    fig, ax = plt.subplots(figsize=(12, 5))
    ax.bar(range(len(short_labels)), counts, color="#166534")
    ax.set_xticks(range(len(short_labels)))
    ax.set_xticklabels(short_labels, rotation=35, ha="right", fontsize=8)
    ax.set_ylabel("Verified Images")
    ax.set_title("PlantVillage Subset Class Distribution (After Deduplication)")
    plt.tight_layout()
    fig.savefig(REPORTS_DIR / "disease_class_distribution.png", dpi=150)
    plt.close(fig)

    # 2. Combined Stage 1 + Stage 2 accuracy & loss curves
    acc = history_1.get("accuracy", []) + history_2.get("accuracy", [])
    val_acc = history_1.get("val_accuracy", []) + history_2.get("val_accuracy", [])
    loss = history_1.get("loss", []) + history_2.get("loss", [])
    val_loss = history_1.get("val_loss", []) + history_2.get("val_loss", [])
    epochs_range = range(1, len(acc) + 1)
    fine_tune_start = len(history_1.get("accuracy", []))

    fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(13, 5))
    ax1.plot(epochs_range, acc, label="Train Accuracy", color="#166534", marker="o")
    ax1.plot(epochs_range, val_acc, label="Val Accuracy", color="#EAB308", marker="s")
    if fine_tune_start > 0 and history_2.get("accuracy"):
        ax1.axvline(fine_tune_start + 0.5, color="#64748B", linestyle="--", label="Fine-Tuning Start")
    ax1.set_title("Training & Validation Accuracy")
    ax1.set_xlabel("Epoch")
    ax1.set_ylabel("Accuracy")
    ax1.legend()

    ax2.plot(epochs_range, loss, label="Train Loss", color="#166534", marker="o")
    ax2.plot(epochs_range, val_loss, label="Val Loss", color="#DC2626", marker="s")
    if fine_tune_start > 0 and history_2.get("loss"):
        ax2.axvline(fine_tune_start + 0.5, color="#64748B", linestyle="--", label="Fine-Tuning Start")
    ax2.set_title("Training & Validation Loss")
    ax2.set_xlabel("Epoch")
    ax2.set_ylabel("Sparse Categorical Crossentropy")
    ax2.legend()

    plt.tight_layout()
    fig.savefig(REPORTS_DIR / "disease_training_curves.png", dpi=150)
    plt.close(fig)

    # 3. Test confusion matrix
    fig, ax = plt.subplots(figsize=(11, 9))
    im = ax.imshow(cm, cmap="Greens")
    ax.set_xticks(range(len(short_labels)))
    ax.set_yticks(range(len(short_labels)))
    ax.set_xticklabels(short_labels, rotation=40, ha="right", fontsize=8)
    ax.set_yticklabels(short_labels, fontsize=8)
    ax.set_xlabel("Predicted Class")
    ax.set_ylabel("True Class")
    ax.set_title("MobileNetV2 Leaf Disease Confusion Matrix (Test Set)")
    thresh = cm.max() / 2.0 if cm.max() > 0 else 0.5
    for i in range(cm.shape[0]):
        for j in range(cm.shape[1]):
            val = int(cm[i, j])
            if val > 0:
                ax.text(
                    j,
                    i,
                    str(val),
                    ha="center",
                    va="center",
                    color="white" if val > thresh else "#0F172A",
                    fontsize=8,
                )
    fig.colorbar(im, ax=ax, fraction=0.046, pad=0.04)
    plt.tight_layout()
    fig.savefig(REPORTS_DIR / "disease_confusion_matrix.png", dpi=150)
    plt.close(fig)


def main() -> None:
    MODELS_DIR.mkdir(parents=True, exist_ok=True)
    REPORTS_DIR.mkdir(parents=True, exist_ok=True)

    file_paths, labels, class_names, audit = collect_verified_images()
    print("=== Disease Dataset Audit ===")
    print(json.dumps(audit, indent=2))

    # Stratified 70% train / 15% val / 15% test split
    X_train, X_temp, y_train, y_temp = train_test_split(
        file_paths, labels, test_size=0.30, random_state=SEED, stratify=labels
    )
    X_val, X_test, y_val, y_test = train_test_split(
        X_temp, y_temp, test_size=0.50, random_state=SEED, stratify=y_temp
    )
    print(f"Split sizes -> Train: {len(X_train)}, Val: {len(X_val)}, Test: {len(X_test)}")

    augment_layer = tf.keras.Sequential(
        [
            tf.keras.layers.RandomFlip("horizontal", seed=SEED),
            tf.keras.layers.RandomRotation(0.12, seed=SEED),
            tf.keras.layers.RandomZoom(0.12, seed=SEED),
            tf.keras.layers.RandomContrast(0.1, seed=SEED),
        ],
        name="train_augmentation",
    )

    train_ds = make_dataset(X_train, y_train, training=True, augment_layer=augment_layer)
    val_ds = make_dataset(X_val, y_val, training=False)
    test_ds = make_dataset(X_test, y_test, training=False)

    model, base_model = build_model(len(class_names))
    best_model_path = MODELS_DIR / "disease_mobilenetv2.keras"

    # Stage 1: Frozen base model training
    print("\n--- Stage 1: Training MobileNetV2 Classification Head ---")
    model.compile(
        optimizer=tf.keras.optimizers.Adam(learning_rate=1e-3),
        loss="sparse_categorical_crossentropy",
        metrics=["accuracy"],
    )
    callbacks_1 = [
        tf.keras.callbacks.EarlyStopping(
            monitor="val_loss", patience=3, restore_best_weights=True
        ),
        tf.keras.callbacks.ModelCheckpoint(
            filepath=str(best_model_path),
            monitor="val_accuracy",
            save_best_only=True,
        ),
    ]
    h1 = model.fit(
        train_ds,
        validation_data=val_ds,
        epochs=STAGE1_EPOCHS,
        callbacks=callbacks_1,
        verbose=2,
    )

    # Stage 2: Fine-tuning top 20 layers (keeping BatchNormalization frozen)
    print("\n--- Stage 2: Fine-Tuning Top MobileNetV2 Layers ---")
    base_model.trainable = True
    for layer in base_model.layers[:-20]:
        layer.trainable = False
    for layer in base_model.layers:
        if isinstance(layer, tf.keras.layers.BatchNormalization):
            layer.trainable = False

    model.compile(
        optimizer=tf.keras.optimizers.Adam(learning_rate=1e-5),
        loss="sparse_categorical_crossentropy",
        metrics=["accuracy"],
    )
    callbacks_2 = [
        tf.keras.callbacks.EarlyStopping(
            monitor="val_loss", patience=2, restore_best_weights=True
        ),
        tf.keras.callbacks.ModelCheckpoint(
            filepath=str(best_model_path),
            monitor="val_accuracy",
            save_best_only=True,
        ),
    ]
    h2 = model.fit(
        train_ds,
        validation_data=val_ds,
        epochs=STAGE2_EPOCHS,
        callbacks=callbacks_2,
        verbose=2,
    )

    # Reload best checkpointed model for final held-out test evaluation
    best_model = tf.keras.models.load_model(best_model_path)
    y_prob = best_model.predict(test_ds, verbose=0)
    y_pred = np.argmax(y_prob, axis=1)
    y_true = np.array(y_test)

    cm = confusion_matrix(y_true, y_pred, labels=list(range(len(class_names))))
    cls_report = classification_report(
        y_true, y_pred, target_names=class_names, output_dict=True, zero_division=0
    )

    test_metrics = {
        "accuracy": round(float(accuracy_score(y_true, y_pred)), 6),
        "precisionMacro": round(float(precision_score(y_true, y_pred, average="macro", zero_division=0)), 6),
        "recallMacro": round(float(recall_score(y_true, y_pred, average="macro", zero_division=0)), 6),
        "f1Macro": round(float(f1_score(y_true, y_pred, average="macro", zero_division=0)), 6),
        "precisionWeighted": round(float(precision_score(y_true, y_pred, average="weighted", zero_division=0)), 6),
        "recallWeighted": round(float(recall_score(y_true, y_pred, average="weighted", zero_division=0)), 6),
        "f1Weighted": round(float(f1_score(y_true, y_pred, average="weighted", zero_division=0)), 6),
    }

    save_plots(audit, class_names, h1.history, h2.history, cm)

    supported_crops = sorted({CLASS_DISPLAY_MAP.get(c, (c, ""))[0] for c in class_names})
    formatted_classes = [
        {
            "rawLabel": c,
            "crop": CLASS_DISPLAY_MAP.get(c, (c, ""))[0],
            "disease": CLASS_DISPLAY_MAP.get(c, ("", c))[1],
        }
        for c in class_names
    ]

    metadata = {
        "modelName": "MobileNetV2 (ImageNet Transfer Learning)",
        "modelVersion": MODEL_VERSION,
        "architecture": "MobileNetV2 + GlobalAveragePooling2D + Dropout(0.3) + Dense(128, relu) + Dropout(0.2) + Softmax",
        "inputSize": list(IMG_SIZE),
        "confidenceThreshold": CONFIDENCE_THRESHOLD,
        "classes": class_names,
        "formattedClasses": formatted_classes,
        "supportedCrops": supported_crops,
        "numClasses": len(class_names),
        "datasetAudit": audit,
        "datasetSplit": {
            "strategy": "Stratified 70% Train / 15% Validation / 15% Test after SHA-256 & perceptual dHash deduplication",
            "trainImages": len(X_train),
            "validationImages": len(X_val),
            "testImages": len(X_test),
        },
        "trainingConfig": {
            "batchSize": BATCH_SIZE,
            "stage1MaxEpochs": STAGE1_EPOCHS,
            "stage1ExecutedEpochs": len(h1.history.get("loss", [])),
            "stage2MaxEpochs": STAGE2_EPOCHS,
            "stage2ExecutedEpochs": len(h2.history.get("loss", [])),
            "stage1LearningRate": 1e-3,
            "stage2LearningRate": 1e-5,
            "device": "CPU" if not tf.config.list_physical_devices("GPU") else "GPU",
        },
        "testMetrics": test_metrics,
        "classificationReport": cls_report,
        "confusionMatrix": {
            "labels": class_names,
            "matrix": cm.tolist(),
        },
        "trainedAt": datetime.now(timezone.utc).isoformat(),
    }

    metadata_path = MODELS_DIR / "disease_model_metadata.json"
    metadata_path.write_text(json.dumps(metadata, indent=2), encoding="utf-8")

    print("\n=== Test Set Evaluation ===")
    print(json.dumps(test_metrics, indent=2))
    print(f"\nSaved best model: {best_model_path}")
    print(f"Saved metadata:   {metadata_path}")


if __name__ == "__main__":
    main()
