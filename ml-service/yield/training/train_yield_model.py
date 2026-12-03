"""
AgriSmart AI — Crop Yield Prediction Preprocessing & Regression Training

Dataset: ml-service/yield/datasets/crop_yield.csv (Indian agricultural statistics, 1997–2020)
Features used (all strictly supported by the dataset, zero fabricated columns):
  - Categorical: Crop, Season, State
  - Numerical: Annual_Rainfall (mm), Fertilizer_Per_Hectare (kg/ha), Pesticide_Per_Hectare (kg/ha)
Target:
  - Yield (tonnes per hectare)

Leakage & Unit Integrity:
  - Excludes Production (direct target leakage) and raw Area (state-level totals).
  - Excludes Coconut (172 rows) because its yield is reported in nuts/hectare rather than tonnes/hectare.
  - Excludes Yield <= 0 or Yield > 180 tonnes/hectare unit-mismatch anomalies.
  - Uses a strict temporal split (Train <= 2015, Val 2016–2017, Test >= 2018) so future records do not leak into training.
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
from sklearn.compose import ColumnTransformer
from sklearn.ensemble import GradientBoostingRegressor, RandomForestRegressor
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LinearRegression
from sklearn.metrics import mean_absolute_error, r2_score, root_mean_squared_error
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler
from sklearn.tree import DecisionTreeRegressor

SEED = 42
BASE_DIR = Path(__file__).resolve().parent.parent
DATASET_PATH = BASE_DIR / "datasets" / "crop_yield.csv"
MODELS_DIR = BASE_DIR / "models"
REPORTS_DIR = BASE_DIR / "reports"

CATEGORICAL_FEATURES = ["Crop", "Season", "State"]
NUMERICAL_FEATURES = ["Annual_Rainfall", "Fertilizer_Per_Hectare", "Pesticide_Per_Hectare"]
FEATURE_COLUMNS = CATEGORICAL_FEATURES + NUMERICAL_FEATURES
TARGET_COLUMN = "Yield"
MODEL_VERSION = "yield-v1.0.0"


def make_preprocessor() -> ColumnTransformer:
    return ColumnTransformer(
        transformers=[
            (
                "num",
                Pipeline([
                    ("imputer", SimpleImputer(strategy="median")),
                    ("scaler", StandardScaler()),
                ]),
                NUMERICAL_FEATURES,
            ),
            (
                "cat",
                OneHotEncoder(handle_unknown="ignore", sparse_output=False),
                CATEGORICAL_FEATURES,
            ),
        ]
    )


def build_candidate_models() -> dict[str, Pipeline]:
    return {
        "Linear Regression": Pipeline([
            ("preprocessor", make_preprocessor()),
            ("regressor", LinearRegression()),
        ]),
        "Decision Tree Regressor": Pipeline([
            ("preprocessor", make_preprocessor()),
            ("regressor", DecisionTreeRegressor(max_depth=14, min_samples_leaf=5, random_state=SEED)),
        ]),
        "Random Forest Regressor": Pipeline([
            ("preprocessor", make_preprocessor()),
            (
                "regressor",
                RandomForestRegressor(
                    n_estimators=150,
                    max_depth=18,
                    min_samples_leaf=3,
                    random_state=SEED,
                    n_jobs=-1,
                ),
            ),
        ]),
        "Gradient Boosting Regressor": Pipeline([
            ("preprocessor", make_preprocessor()),
            (
                "regressor",
                GradientBoostingRegressor(
                    n_estimators=200,
                    learning_rate=0.08,
                    max_depth=5,
                    random_state=SEED,
                ),
            ),
        ]),
    }


def eval_metrics(y_true: np.ndarray, y_pred: np.ndarray) -> dict[str, float]:
    return {
        "mae": round(float(mean_absolute_error(y_true, y_pred)), 4),
        "rmse": round(float(root_mean_squared_error(y_true, y_pred)), 4),
        "r2": round(float(r2_score(y_true, y_pred)), 4),
    }


def save_plots(
    comparison: list[dict],
    best_name: str,
    best_pipeline: Pipeline,
    y_test: np.ndarray,
    y_test_pred: np.ndarray,
) -> None:
    REPORTS_DIR.mkdir(parents=True, exist_ok=True)

    # 1. Model comparison chart (Validation RMSE & R2)
    names = [r["modelName"] for r in comparison]
    val_rmses = [r["validation"]["rmse"] for r in comparison]
    test_rmses = [r["test"]["rmse"] for r in comparison]

    x = np.arange(len(names))
    width = 0.35
    fig, ax = plt.subplots(figsize=(10, 5))
    ax.bar(x - width / 2, val_rmses, width, label="Validation RMSE (t/ha)", color="#166534")
    ax.bar(x + width / 2, test_rmses, width, label="Test RMSE (t/ha)", color="#EAB308")
    ax.set_ylabel("RMSE (tonnes / hectare) — Lower is Better")
    ax.set_title("Crop Yield Regression Model Comparison")
    ax.set_xticks(x)
    ax.set_xticklabels(names, rotation=15, ha="right")
    ax.legend()
    for rect in ax.patches:
        h = rect.get_height()
        ax.annotate(f"{h:.2f}", (rect.get_x() + rect.get_width() / 2, h),
                    ha="center", va="bottom", fontsize=8)
    plt.tight_layout()
    fig.savefig(REPORTS_DIR / "yield_model_comparison.png", dpi=150)
    plt.close(fig)

    # 2. Actual vs Predicted scatter plot
    fig, ax = plt.subplots(figsize=(7, 6))
    ax.scatter(y_test, y_test_pred, alpha=0.35, color="#166534", edgecolors="none", s=18)
    max_val = float(max(np.max(y_test), np.max(y_test_pred)))
    ax.plot([0, max_val], [0, max_val], color="#EAB308", linestyle="--", linewidth=2, label="Ideal Fit (y = x)")
    ax.set_xlabel("Actual Yield (tonnes/hectare)")
    ax.set_ylabel("Predicted Yield (tonnes/hectare)")
    ax.set_title(f"Actual vs. Predicted Yield — {best_name} (Test Set 2018–2020)")
    ax.legend()
    plt.tight_layout()
    fig.savefig(REPORTS_DIR / "yield_actual_vs_predicted.png", dpi=150)
    plt.close(fig)

    # 3. Residual plot
    residuals = y_test - y_test_pred
    fig, ax = plt.subplots(figsize=(8, 5))
    ax.scatter(y_test_pred, residuals, alpha=0.35, color="#0284C7", edgecolors="none", s=18)
    ax.axhline(0, color="#DC2626", linestyle="--", linewidth=1.5)
    ax.set_xlabel("Predicted Yield (tonnes/hectare)")
    ax.set_ylabel("Residual (Actual - Predicted)")
    ax.set_title(f"Residual Plot — {best_name} (Test Set)")
    plt.tight_layout()
    fig.savefig(REPORTS_DIR / "yield_residuals.png", dpi=150)
    plt.close(fig)

    # 4. Top 15 Feature Importances (if supported by regressor)
    reg = best_pipeline.named_steps["regressor"]
    if hasattr(reg, "feature_importances_"):
        prep = best_pipeline.named_steps["preprocessor"]
        cat_names = list(prep.named_transformers_["cat"].get_feature_names_out(CATEGORICAL_FEATURES))
        all_names = NUMERICAL_FEATURES + cat_names
        importances = reg.feature_importances_
        top_idx = np.argsort(importances)[-15:]

        fig, ax = plt.subplots(figsize=(9, 6))
        ax.barh([all_names[i] for i in top_idx], importances[top_idx], color="#166534")
        ax.set_xlabel("Relative Importance")
        ax.set_title(f"Top 15 Feature Importances — {best_name}")
        plt.tight_layout()
        fig.savefig(REPORTS_DIR / "yield_feature_importance.png", dpi=150)
        plt.close(fig)


def main() -> None:
    if not DATASET_PATH.exists():
        raise FileNotFoundError(f"Yield dataset not found at {DATASET_PATH}")

    df_raw = pd.read_csv(DATASET_PATH)
    df_raw.columns = [c.strip() for c in df_raw.columns]

    missing_before = {col: int(df_raw[col].isnull().sum()) for col in df_raw.columns}
    duplicates_before = int(df_raw.duplicated().sum())

    df = df_raw.copy()
    for col in CATEGORICAL_FEATURES:
        df[col] = df[col].astype(str).str.strip()

    coconut_rows = int((df["Crop"] == "Coconut").sum())
    df = df[df["Crop"] != "Coconut"].copy()

    non_positive_rows = int(((df["Area"] <= 0) | (df["Yield"] <= 0)).sum())
    df = df[(df["Area"] > 0) & (df["Yield"] > 0)].copy()

    extreme_outlier_rows = int((df["Yield"] > 180).sum())
    df = df[df["Yield"] <= 180].copy()

    df["Fertilizer_Per_Hectare"] = df["Fertilizer"] / df["Area"]
    df["Pesticide_Per_Hectare"] = df["Pesticide"] / df["Area"]
    df = df.dropna(subset=FEATURE_COLUMNS + [TARGET_COLUMN]).drop_duplicates().reset_index(drop=True)

    # Temporal split prevents same-year regional leakage across train and test
    train_df = df[df["Crop_Year"] <= 2015].copy()
    val_df = df[(df["Crop_Year"] >= 2016) & (df["Crop_Year"] <= 2017)].copy()
    test_df = df[df["Crop_Year"] >= 2018].copy()

    X_train, y_train = train_df[FEATURE_COLUMNS], train_df[TARGET_COLUMN].to_numpy()
    X_val, y_val = val_df[FEATURE_COLUMNS], val_df[TARGET_COLUMN].to_numpy()
    X_test, y_test = test_df[FEATURE_COLUMNS], test_df[TARGET_COLUMN].to_numpy()

    candidates = build_candidate_models()
    comparison = []
    fitted = {}

    for name, pipeline in candidates.items():
        pipeline.fit(X_train, y_train)
        y_val_pred = np.clip(pipeline.predict(X_val), 0, None)
        y_test_pred = np.clip(pipeline.predict(X_test), 0, None)

        val_m = eval_metrics(y_val, y_val_pred)
        test_m = eval_metrics(y_test, y_test_pred)

        comparison.append({
            "modelName": name,
            "validation": val_m,
            "test": test_m,
        })
        fitted[name] = (pipeline, y_test_pred)

    # Select best model strictly based on Validation RMSE (lowest), tie-breaking on Validation R2
    comparison.sort(key=lambda r: (r["validation"]["rmse"], -r["validation"]["r2"]))
    best_entry = comparison[0]
    best_name = best_entry["modelName"]
    best_pipeline, best_test_pred = fitted[best_name]

    save_plots(comparison, best_name, best_pipeline, y_test, best_test_pred)

    MODELS_DIR.mkdir(parents=True, exist_ok=True)
    pipeline_path = MODELS_DIR / "yield_prediction_pipeline.joblib"
    metadata_path = MODELS_DIR / "yield_model_metadata.json"
    report_path = MODELS_DIR / "yield_comparison_report.json"

    joblib.dump(best_pipeline, pipeline_path)

    supported_crops = sorted(df["Crop"].unique().tolist())
    supported_seasons = sorted(df["Season"].unique().tolist())
    supported_states = sorted(df["State"].unique().tolist())

    default_medians = {
        "Annual_Rainfall": round(float(train_df["Annual_Rainfall"].median()), 2),
        "Fertilizer_Per_Hectare": round(float(train_df["Fertilizer_Per_Hectare"].median()), 2),
        "Pesticide_Per_Hectare": round(float(train_df["Pesticide_Per_Hectare"].median()), 4),
    }

    trained_at = datetime.now(timezone.utc).isoformat()
    slug = best_name.lower().replace(" ", "-")
    model_version = f"yield-{slug}-v1.0.0"

    metadata = {
        "modelName": best_name,
        "modelVersion": model_version,
        "targetVariable": TARGET_COLUMN,
        "yieldUnit": "tonnes/hectare",
        "featureOrder": FEATURE_COLUMNS,
        "categoricalFeatures": CATEGORICAL_FEATURES,
        "numericalFeatures": NUMERICAL_FEATURES,
        "supportedCrops": supported_crops,
        "supportedSeasons": supported_seasons,
        "supportedStates": supported_states,
        "trainingMedians": default_medians,
        "datasetAudit": {
            "rowsRaw": int(len(df_raw)),
            "rowsCleaned": int(len(df)),
            "missingValues": missing_before,
            "duplicateRowsRemoved": duplicates_before,
            "coconutRowsExcludedUnitMismatch": coconut_rows,
            "nonPositiveRowsExcluded": non_positive_rows,
            "extremeOutliersExcludedAbove180": extreme_outlier_rows,
            "yearRange": [int(df["Crop_Year"].min()), int(df["Crop_Year"].max())],
            "numCrops": len(supported_crops),
            "numSeasons": len(supported_seasons),
            "numStates": len(supported_states),
        },
        "splitStrategy": {
            "type": "Temporal Split (Prevents regional/year leakage)",
            "trainYears": "1997–2015",
            "validationYears": "2016–2017",
            "testYears": "2018–2020",
            "trainRows": int(len(train_df)),
            "validationRows": int(len(val_df)),
            "testRows": int(len(test_df)),
        },
        "validationMetrics": best_entry["validation"],
        "testMetrics": best_entry["test"],
        "modelComparison": comparison,
        "trainedAt": trained_at,
    }

    metadata_path.write_text(json.dumps(metadata, indent=2), encoding="utf-8")
    report_path.write_text(json.dumps({"metadata": metadata, "comparison": comparison}, indent=2), encoding="utf-8")

    print("=== Yield Dataset Audit ===")
    print(json.dumps(metadata["datasetAudit"], indent=2))
    print("\n=== Regression Model Comparison (Sorted by Validation RMSE) ===")
    for r in comparison:
        print(
            f"{r['modelName']:28s} | Val RMSE={r['validation']['rmse']:.4f} R2={r['validation']['r2']:.4f} "
            f"| Test MAE={r['test']['mae']:.4f} RMSE={r['test']['rmse']:.4f} R2={r['test']['r2']:.4f}"
        )
    print(f"\nSelected Best Model: {best_name} ({model_version})")
    print(f"Saved pipeline: {pipeline_path}")


if __name__ == "__main__":
    main()
