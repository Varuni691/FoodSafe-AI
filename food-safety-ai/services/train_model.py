
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
import shap

from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field


# Project paths
BASE_DIR = Path(__file__).resolve().parent.parent

MODEL_PATH = BASE_DIR / "models" / "xgboost_food_safety.pkl"
ENCODER_PATH = BASE_DIR / "models" / "grade_encoder.pkl"


# Load trained model
model = joblib.load(MODEL_PATH)
label_encoder = joblib.load(ENCODER_PATH)

preprocessor = model.named_steps["preprocessor"]
xgb_model = model.named_steps["classifier"]

explainer = shap.TreeExplainer(xgb_model)


app = FastAPI(
    title="FoodSafe AI Service",
    description="Food inspection grade prediction and SHAP explanations",
    version="1.0"
)


# Input data format
class InspectionInput(BaseModel):
    borough: str
    cuisine: str
    inspection_type: str

    violation_count: int = Field(ge=0)
    critical_violation_count: int = Field(ge=0)
    non_critical_violation_count: int = Field(ge=0)

    inspection_year: int = Field(ge=2000, le=2100)
    inspection_month: int = Field(ge=1, le=12)


@app.get("/")
def home():
    return {
        "message": "FoodSafe AI Service is running"
    }


@app.get("/health")
def health():
    return {
        "status": "healthy",
        "model": "XGBoost",
        "explainability": "SHAP"
    }


@app.post("/predict-grade")
def predict_grade(data: InspectionInput):

    try:
        # Convert input into model features
        input_data = pd.DataFrame([{
            "borough": data.borough,
            "cuisine": data.cuisine,
            "inspection_type": data.inspection_type,
            "violation_count": data.violation_count,
            "critical_violation_count": data.critical_violation_count,
            "non_critical_violation_count": data.non_critical_violation_count,
            "inspection_year": data.inspection_year,
            "inspection_month": data.inspection_month
        }])

        # Transform features
        transformed_data = preprocessor.transform(input_data)

        # Predict grade
        prediction = model.predict(input_data)[0]

        probabilities = model.predict_proba(input_data)[0]

        predicted_grade = label_encoder.inverse_transform(
            [prediction]
        )[0]

        # SHAP explanation for predicted class
        shap_values = explainer.shap_values(transformed_data)

        if isinstance(shap_values, list):
            shap_array = np.stack(shap_values, axis=-1)
        else:
            shap_array = np.asarray(shap_values)

        if shap_array.ndim == 3:
            contributions = shap_array[0, :, prediction]
        else:
            contributions = shap_array[0]

        feature_names = preprocessor.get_feature_names_out()

        explanation = pd.DataFrame({
            "feature": feature_names,
            "contribution": contributions
        })

        explanation["absolute_contribution"] = (
            explanation["contribution"].abs()
        )

        explanation = explanation.sort_values(
            "absolute_contribution",
            ascending=False
        ).head(10)

        top_features = []

        for _, row in explanation.iterrows():
            top_features.append({
                "feature": row["feature"],
                "contribution": round(float(row["contribution"]), 4)
            })

        grade_probabilities = {
            grade: round(float(probability), 4)
            for grade, probability in zip(
                label_encoder.classes_,
                probabilities
            )
        }

        return {
            "predicted_grade": str(predicted_grade),
            "grade_probabilities": grade_probabilities,
            "top_shap_features": top_features,
            "model": "XGBoost",
            "explainability": "SHAP",
            "prediction_scope": "Historical NYC inspection grade classification"
        }

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=str(error)
        )
