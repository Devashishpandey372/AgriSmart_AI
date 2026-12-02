"""
AgriSmart AI — Crop Recommendation Dataset Preprocessing, EDA & Model Training
Trains and compares 5 Scikit-learn classifiers using leak-free pipelines and
Stratified 5-Fold Cross-Validation, then exports the best model artifact.
"""

import json
from datetime import datetime, timezone
from pathlib import Path

import joblib
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (
    accuracy_score,
    classification_report,
    confusion_matrix,
    f1_score,
    precision_score,
    recall_score,
)
from sklearn.model_selection import StratifiedKFold, cross_validate, train_test_split
from sklearn.neighbors import KNeighborsClassifier
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.svm import SVC
from sklearn.tree import DecisionTreeClassifier

BASE_DIR = Path(__file__).resolve().parent.parent
DATASET_PATH = BASE_DIR / "datasets" / "Crop_recommendation.csv"
MODELS_DIR = BASE_DIR / "models"
REPORTS_DIR = MODELS_DIR / "reports"

FEATURE_COLUMNS = ["N", "P", "K", "temperature", "humidity", "ph", "rainfall"]
TARGET_COLUMN = "label"
MODEL_VERSION = "1.0.0"


def save_eda_plots(df: pd.DataFrame) -> None:
    REPORTS_DIR.mkdir(parents=True, exist_ok=True)

    # 1. Class distribution plot
    counts = df[TARGET_COLUMN].value_counts().sort_index()
    fig, ax = plt.subplots(figsize=(12, 5))
    counts.plot(kind="bar", color="#166534", ax=ax)
    ax.set_title("Crop Class Distribution in Dataset")
    ax.set_xlabel("Crop Label")
    ax.set_ylabel("Sample Count")
    plt.xticks(rotation=45, ha="right")
    plt.tight_layout()
    fig.savefig(REPORTS_DIR / "class_distribution.png", dpi=150)
    plt.close(fig)

    # 2. Feature histograms
    fig, axes = plt.subplots(2, 4, figsize=(14, 7))
    axes_flat = axes.flatten()
    for idx, col in enumerate(FEATURE_COLUMNS):
        axes_flat[idx].hist(df[col], bins=25, color="#15803D", edgecolor="white", alpha=0.88)
        axes_flat[idx].set_title(col)
        axes_flat[idx].set_ylabel("Frequency")
    axes_flat[-1].axis("off")
    fig.suptitle("Feature Distributions (Cleaned Dataset)", fontsize=13, fontweight="bold")
    plt.tight_layout()
    fig.savefig(REPORTS_DIR / "feature_distributions.png", dpi=150)
    plt.close(fig)

    # 3. Correlation heatmap
    corr = df[FEATURE_COLUMNS].corr()
    fig, ax = plt.subplots(figsize=(8, 6))
    im = ax.imshow(corr.values, cmap="YlGn", vmin=-1, vmax=1)
    ax.set_xticks(range(len(FEATURE_COLUMNS)))
    ax.set_yticks(range(len(FEATURE_COLUMNS)))
    ax.set_xticklabels(FEATURE_COLUMNS, rotation=45, ha="right")
    ax.set_yticklabels(FEATURE_COLUMNS)
    for i in range(len(FEATURE_COLUMNS)):
        for j in range(len(FEATURE_COLUMNS)):
            ax.text(j, i, f"{corr.values[i, j]:.2f}", ha="center", va="center", color="#0F172A", fontsize=9)
    fig.colorbar(im, ax=ax, fraction=0.046, pad=0.04)
    ax.set_title("Feature Correlation Matrix")
    plt.tight_layout()
    fig.savefig(REPORTS_DIR / "feature_correlation_heatmap.png", dpi=150)
    plt.close(fig)


def save_model_plots(results: list[dict], best_cm: np.ndarray, class_names: list[str], best_name: str) -> None:
    REPORTS_DIR.mkdir(parents=True, exist_ok=True)

    # 1. Model comparison bar chart
    names = [r["model_name"] for r in results]
    cv_scores = [r["cv_f1_macro_mean"] * 100 for r in results]
    test_scores = [r["test_accuracy"] * 100 for r in results]

    x = np.arange(len(names))
    width = 0.35
    fig, ax = plt.subplots(figsize=(10, 5))
    ax.bar(x - width / 2, cv_scores, width, label="5-Fold CV F1-Macro (%)", color="#166534")
    ax.bar(x + width / 2, test_scores, width, label="Test Accuracy (%)", color="#EAB308")
    ax.set_ylabel("Score (%)")
    ax.set_title("Crop Recommendation Model Comparison")
    ax.set_xticks(x)
    ax.set_xticklabels(names, rotation=15, ha="right")
    ax.set_ylim(0, 108)
    ax.legend()
    for rect in ax.patches:
        h = rect.get_height()
        ax.annotate(f"{h:.1f}%", (rect.get_x() + rect.get_width() / 2, h),
                    ha="center", va="bottom", fontsize=8)
    plt.tight_layout()
    fig.savefig(REPORTS_DIR / "model_comparison.png", dpi=150)
    plt.close(fig)

    # 2. Confusion matrix for selected best model
    fig, ax = plt.subplots(figsize=(11, 9))
    im = ax.imshow(best_cm, cmap="Greens")
    ax.set_xticks(range(len(class_names)))
    ax.set_yticks(range(len(class_names)))
    ax.set_xticklabels(class_names, rotation=45, ha="right", fontsize=8)
    ax.set_yticklabels(class_names, fontsize=8)
    ax.set_xlabel("Predicted Crop")
    ax.set_ylabel("True Crop")
    ax.set_title(f"Confusion Matrix — {best_name} (Test Set)")
    thresh = best_cm.max() / 2.0
    for i in range(best_cm.shape[0]):
        for j in range(best_cm.shape[1]):
            val = int(best_cm[i, j])
            if val > 0:
                ax.text(
                    j, i, str(val),
                    ha="center", va="center",
                    color="white" if val > thresh else "#0F172A",
                    fontsize=7,
                )
    fig.colorbar(im, ax=ax, fraction=0.046, pad=0.04)
    plt.tight_layout()
    fig.savefig(REPORTS_DIR / "best_model_confusion_matrix.png", dpi=150)
    plt.close(fig)


def build_candidate_models() -> dict[str, Pipeline]:
    return {
        "Logistic Regression": Pipeline([
            ("scaler", StandardScaler()),
            ("classifier", LogisticRegression(max_iter=2000, random_state=42)),
        ]),
        "Decision Tree": Pipeline([
            ("scaler", StandardScaler()),
            ("classifier", DecisionTreeClassifier(random_state=42)),
        ]),
        "Random Forest": Pipeline([
            ("scaler", StandardScaler()),
            ("classifier", RandomForestClassifier(n_estimators=200, random_state=42)),
        ]),
        "K-Nearest Neighbors": Pipeline([
            ("scaler", StandardScaler()),
            ("classifier", KNeighborsClassifier(n_neighbors=5)),
        ]),
        "Support Vector Machine": Pipeline([
            ("scaler", StandardScaler()),
            ("classifier", SVC(kernel="rbf", probability=True, random_state=42)),
        ]),
    }


def main() -> None:
    if not DATASET_PATH.exists():
        raise FileNotFoundError(f"Dataset not found at {DATASET_PATH}")

    df_raw = pd.read_csv(DATASET_PATH)
    df_raw.columns = [c.strip() for c in df_raw.columns]

    missing_before = {col: int(df_raw[col].isnull().sum()) for col in df_raw.columns}
    duplicates_before = int(df_raw.duplicated().sum())

    # Clean dataset: drop rows with missing target/features and remove exact duplicates
    df = df_raw.dropna(subset=FEATURE_COLUMNS + [TARGET_COLUMN]).drop_duplicates().reset_index(drop=True)
    df[TARGET_COLUMN] = df[TARGET_COLUMN].astype(str).str.strip()

    class_distribution = {
        str(k): int(v) for k, v in df[TARGET_COLUMN].value_counts().sort_index().items()
    }
    feature_summary = {
        col: {
            "min": round(float(df[col].min()), 4),
            "max": round(float(df[col].max()), 4),
            "mean": round(float(df[col].mean()), 4),
            "std": round(float(df[col].std()), 4),
            "median": round(float(df[col].median()), 4),
        }
        for col in FEATURE_COLUMNS
    }

    save_eda_plots(df)

    X = df[FEATURE_COLUMNS]
    y = df[TARGET_COLUMN]

    # Stratified train/test split prevents data leakage
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42, stratify=y
    )

    cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=42)
    candidates = build_candidate_models()

    comparison_results = []
    trained_pipelines = {}
    confusion_matrices = {}
    classification_reports = {}

    for model_name, pipeline in candidates.items():
        cv_scores = cross_validate(
            pipeline,
            X_train,
            y_train,
            cv=cv,
            scoring=["accuracy", "f1_macro"],
            n_jobs=1,
        )

        # Fit strictly on X_train, y_train
        pipeline.fit(X_train, y_train)
        y_pred = pipeline.predict(X_test)
        class_labels = list(pipeline.classes_)

        cm = confusion_matrix(y_test, y_pred, labels=class_labels)
        cls_report = classification_report(y_test, y_pred, output_dict=True, zero_division=0)

        metrics = {
            "model_name": model_name,
            "cv_accuracy_mean": round(float(np.mean(cv_scores["test_accuracy"])), 6),
            "cv_accuracy_std": round(float(np.std(cv_scores["test_accuracy"])), 6),
            "cv_f1_macro_mean": round(float(np.mean(cv_scores["test_f1_macro"])), 6),
            "cv_f1_macro_std": round(float(np.std(cv_scores["test_f1_macro"])), 6),
            "test_accuracy": round(float(accuracy_score(y_test, y_pred)), 6),
            "test_precision_macro": round(float(precision_score(y_test, y_pred, average="macro", zero_division=0)), 6),
            "test_recall_macro": round(float(recall_score(y_test, y_pred, average="macro", zero_division=0)), 6),
            "test_f1_macro": round(float(f1_score(y_test, y_pred, average="macro", zero_division=0)), 6),
            "test_precision_weighted": round(float(precision_score(y_test, y_pred, average="weighted", zero_division=0)), 6),
            "test_recall_weighted": round(float(recall_score(y_test, y_pred, average="weighted", zero_division=0)), 6),
            "test_f1_weighted": round(float(f1_score(y_test, y_pred, average="weighted", zero_division=0)), 6),
        }

        comparison_results.append(metrics)
        trained_pipelines[model_name] = pipeline
        confusion_matrices[model_name] = cm
        classification_reports[model_name] = cls_report

    # Select best model based on 5-fold cross-validation macro F1 (tie-break by CV accuracy)
    comparison_results.sort(
        key=lambda r: (r["cv_f1_macro_mean"], r["cv_accuracy_mean"], r["test_f1_macro"]),
        reverse=True,
    )
    best_result = comparison_results[0]
    best_model_name = best_result["model_name"]
    best_pipeline = trained_pipelines[best_model_name]
    best_classes = [str(c) for c in best_pipeline.classes_]
    best_cm = confusion_matrices[best_model_name]

    save_model_plots(comparison_results, best_cm, best_classes, best_model_name)

    MODELS_DIR.mkdir(parents=True, exist_ok=True)
    pipeline_path = MODELS_DIR / "crop_recommendation_pipeline.joblib"
    metadata_path = MODELS_DIR / "crop_model_metadata.json"
    report_path = MODELS_DIR / "model_comparison_report.json"

    joblib.dump(best_pipeline, pipeline_path)

    trained_at = datetime.now(timezone.utc).isoformat()
    slug = best_model_name.lower().replace(" ", "-")
    model_version = f"crop-{slug}-v{MODEL_VERSION}"

    metadata = {
        "modelVersion": model_version,
        "selectedModel": best_model_name,
        "selectionCriterion": "Highest 5-fold Stratified Cross-Validation F1-Macro on training split",
        "featureOrder": FEATURE_COLUMNS,
        "targetColumn": TARGET_COLUMN,
        "classes": best_classes,
        "numClasses": len(best_classes),
        "trainSamples": int(len(X_train)),
        "testSamples": int(len(X_test)),
        "metrics": best_result,
        "confusionMatrix": {
            "labels": best_classes,
            "matrix": best_cm.tolist(),
        },
        "trainedAt": trained_at,
    }

    full_report = {
        "generatedAt": trained_at,
        "dataset": {
            "path": "datasets/Crop_recommendation.csv",
            "rowsRaw": int(len(df_raw)),
            "rowsCleaned": int(len(df)),
            "columns": list(df.columns),
            "missingValues": missing_before,
            "duplicateRowsRemoved": duplicates_before,
            "numClasses": len(class_distribution),
            "classDistribution": class_distribution,
            "featureSummary": feature_summary,
        },
        "split": {
            "strategy": "Stratified 80/20 Train-Test Split (random_state=42)",
            "cvStrategy": "5-Fold StratifiedKFold on Training Split Only",
            "trainRows": int(len(X_train)),
            "testRows": int(len(X_test)),
        },
        "selectedBestModel": best_model_name,
        "modelVersion": model_version,
        "modelComparison": comparison_results,
        "bestModelClassificationReport": classification_reports[best_model_name],
    }

    metadata_path.write_text(json.dumps(metadata, indent=2), encoding="utf-8")
    report_path.write_text(json.dumps(full_report, indent=2), encoding="utf-8")

    print("=== Dataset Summary ===")
    print(f"Raw rows: {len(df_raw)}, Cleaned rows: {len(df)}, Duplicates removed: {duplicates_before}")
    print(f"Missing values: {missing_before}")
    print(f"Classes ({len(class_distribution)}): {best_classes}")
    print("\n=== 5-Model Comparison (Sorted by CV F1-Macro) ===")
    for r in comparison_results:
        print(
            f"{r['model_name']:24s} | CV F1={r['cv_f1_macro_mean']:.4f} (±{r['cv_f1_macro_std']:.4f}) "
            f"| CV Acc={r['cv_accuracy_mean']:.4f} | Test Acc={r['test_accuracy']:.4f} | Test F1={r['test_f1_macro']:.4f}"
        )
    print(f"\nSelected Best Model: {best_model_name} ({model_version})")
    print(f"Saved pipeline: {pipeline_path}")
    print(f"Saved metadata: {metadata_path}")
    print(f"Saved report:   {report_path}")


if __name__ == "__main__":
    main()
