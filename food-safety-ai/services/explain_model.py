
import pandas as pd
import numpy as np
import joblib
import shap

from pathlib import Path
from sklearn.model_selection import train_test_split

print("Loading trained XGBoost model...")

# Load dataset and saved model
df = pd.read_csv("datasets/nyc_inspections_cleaned.csv")

model_pipeline = joblib.load(
    "models/xgboost_food_safety.pkl"
)

label_encoder = joblib.load(
    "models/grade_encoder.pkl"
)

# Use the same test split as training
categorical_features = [
    "borough",
    "cuisine",
    "inspection_type"
]

numeric_features = [
    "violation_count",
    "critical_violation_count",
    "non_critical_violation_count",
    "inspection_year",
    "inspection_month"
]

X = df[categorical_features + numeric_features]
y = label_encoder.transform(df["grade"])

X_train, X_test, y_train, y_test = train_test_split(
    X,
    y,
    test_size=0.20,
    random_state=42,
    stratify=y
)

# Transform input features
preprocessor = model_pipeline.named_steps["preprocessor"]
xgb_model = model_pipeline.named_steps["classifier"]

X_sample = X_test.sample(
    n=min(200, len(X_test)),
    random_state=42
)

X_transformed = preprocessor.transform(X_sample)

# Get transformed feature names
feature_names = preprocessor.get_feature_names_out()

print("Calculating SHAP values...")

# Explain XGBoost predictions
explainer = shap.TreeExplainer(xgb_model)

shap_values = explainer.shap_values(X_transformed)

# Handle multiclass SHAP output
if isinstance(shap_values, list):
    shap_array = np.stack(shap_values, axis=-1)
else:
    shap_array = np.asarray(shap_values)

# Average absolute contribution across samples and classes
if shap_array.ndim == 3:
    importance = np.abs(shap_array).mean(axis=(0, 2))
else:
    importance = np.abs(shap_array).mean(axis=0)

# Create feature importance report
importance_df = pd.DataFrame({
    "feature": feature_names,
    "mean_absolute_shap": importance
})

importance_df = importance_df.sort_values(
    by="mean_absolute_shap",
    ascending=False
)

# Save SHAP results
importance_df.to_csv(
    "models/shap_feature_importance.csv",
    index=False
)

print("\nTOP 15 IMPORTANT FEATURES:")
print(importance_df.head(15).to_string(index=False))

print("\nSHAP explanation completed!")
print("Saved: models/shap_feature_importance.csv")
