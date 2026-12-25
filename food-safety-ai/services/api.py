
from pathlib import Path
from io import BytesIO
import base64
import json

import joblib
import numpy as np
import pandas as pd
import shap
import torch

from PIL import Image
from ultralytics import YOLO

from transformers import (
    BertTokenizer,
    AutoTokenizer,
    AutoModelForSequenceClassification,
)

from fastapi import FastAPI, HTTPException, UploadFile, File, Form
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field


# --------------------------------------------------
# PROJECT PATHS
# --------------------------------------------------

BASE_DIR = Path(__file__).resolve().parent.parent
MODEL_DIR = BASE_DIR / "models"

MODEL_PATH = MODEL_DIR / "xgboost_food_safety.pkl"
ENCODER_PATH = MODEL_DIR / "grade_encoder.pkl"


# --------------------------------------------------
# LOAD XGBOOST AND SHAP
# --------------------------------------------------

model = joblib.load(MODEL_PATH)
label_encoder = joblib.load(ENCODER_PATH)

preprocessor = model.named_steps["preprocessor"]
xgb_model = model.named_steps["classifier"]

explainer = shap.TreeExplainer(xgb_model)

print("XGBoost model loaded.")
print("SHAP explainer loaded.")


# --------------------------------------------------
# LOAD THREE YOLO MODELS
# --------------------------------------------------

safety_model = YOLO(
    str(MODEL_DIR / "safety_food_yolov8n_best.pt")
)

quality_model = YOLO(
    str(MODEL_DIR / "food_quality_expanded_v2_best.pt")
)

waste_model = YOLO(
    str(MODEL_DIR / "food_waste_yolov8n_best.pt")
)

print("Safety Food YOLO model loaded.")
print("Expanded Food Quality YOLO model loaded.")
print("Food Waste YOLO model loaded.")


# --------------------------------------------------
# LOAD COMPLAINT BERT MODEL
# --------------------------------------------------

BERT_MODEL_PATH = MODEL_DIR / "food_safety_bert"

bert_available = False
bert_model = None
bert_tokenizer = None
id_to_label = {}

try:
    bert_tokenizer = BertTokenizer.from_pretrained(
        str(BERT_MODEL_PATH)
    )

    bert_model = AutoModelForSequenceClassification.from_pretrained(
        str(BERT_MODEL_PATH)
    )

    bert_model.eval()

    with open(
        BERT_MODEL_PATH / "labels.json",
        "r",
        encoding="utf-8"
    ) as file:
        label_mapping = json.load(file)

    id_to_label = {
        int(value): key
        for key, value in label_mapping.items()
    }

    bert_available = True

    print("BERT complaint classification model loaded successfully.")

except Exception as error:
    print("BERT complaint model could not be loaded:", error)


# --------------------------------------------------
# LOAD NYC VIOLATION BERT MODEL
# --------------------------------------------------

NYC_BERT_MODEL_PATH = MODEL_DIR / "nyc_violation_bert"

nyc_bert_available = False
nyc_bert_model = None
nyc_bert_tokenizer = None

try:
    nyc_bert_tokenizer = AutoTokenizer.from_pretrained(
        str(NYC_BERT_MODEL_PATH)
    )

    nyc_bert_model = AutoModelForSequenceClassification.from_pretrained(
        str(NYC_BERT_MODEL_PATH)
    )

    nyc_bert_model.eval()

    nyc_bert_available = True

    print("NYC violation severity BERT model loaded successfully.")

except Exception as error:
    print("NYC violation BERT model could not be loaded:", error)


# --------------------------------------------------
# FASTAPI APPLICATION
# --------------------------------------------------

app = FastAPI(
    title="FoodSafe AI Service",
    description=(
        "Food inspection grade prediction, complaint and violation "
        "classification, SHAP explanations, YOLO image analysis, "
        "and integrated multimodal assessment."
    ),
    version="1.5",
)


# --------------------------------------------------
# CORS CONFIGURATION
# --------------------------------------------------

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://10.176.169.201:5173/",
    ],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


# --------------------------------------------------
# INPUT SCHEMAS
# --------------------------------------------------

class InspectionInput(BaseModel):
    borough: str
    cuisine: str
    inspection_type: str

    violation_count: int = Field(ge=0)
    critical_violation_count: int = Field(ge=0)
    non_critical_violation_count: int = Field(ge=0)

    inspection_year: int = Field(ge=2000, le=2100)
    inspection_month: int = Field(ge=1, le=12)


class ComplaintInput(BaseModel):
    description: str = Field(min_length=5, max_length=2000)


class ViolationInput(BaseModel):
    description: str = Field(min_length=5, max_length=2000)


# --------------------------------------------------
# HOME
# --------------------------------------------------

@app.get("/")
def home():
    return {
        "message": "FoodSafe AI Service is running",
        "docs": "/docs",
    }


# --------------------------------------------------
# HEALTH CHECK
# --------------------------------------------------

@app.get("/health")
def health():
    return {
        "status": "healthy",
        "models": {
            "xgboost": model is not None,
            "complaint_bert": bert_available,
            "nyc_violation_bert": nyc_bert_available,
            "safety_yolo": safety_model is not None,
            "food_quality_yolo": quality_model is not None,
            "food_waste_yolo": waste_model is not None,
        },
        "food_quality_model": "food_quality_expanded_v2_best.pt",
        "explainability": "SHAP",
    }


# --------------------------------------------------
# XGBOOST INSPECTION GRADE PREDICTION WITH SHAP
# --------------------------------------------------

@app.post("/predict-grade")
def predict_grade(data: InspectionInput):

    try:
        input_data = pd.DataFrame([{
            "borough": data.borough,
            "cuisine": data.cuisine,
            "inspection_type": data.inspection_type,
            "violation_count": data.violation_count,
            "critical_violation_count": data.critical_violation_count,
            "non_critical_violation_count": data.non_critical_violation_count,
            "inspection_year": data.inspection_year,
            "inspection_month": data.inspection_month,
        }])

        transformed_data = preprocessor.transform(input_data)

        prediction = model.predict(input_data)[0]
        probabilities = model.predict_proba(input_data)[0]

        predicted_grade = label_encoder.inverse_transform(
            [prediction]
        )[0]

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
            "contribution": contributions,
        })

        explanation["absolute_contribution"] = (
            explanation["contribution"].abs()
        )

        explanation = explanation.sort_values(
            "absolute_contribution",
            ascending=False,
        ).head(10)

        top_features = []

        for _, row in explanation.iterrows():
            top_features.append({
                "feature": str(row["feature"]),
                "contribution": round(
                    float(row["contribution"]), 4
                ),
            })

        grade_probabilities = {
            str(grade): round(float(probability), 4)
            for grade, probability in zip(
                label_encoder.classes_,
                probabilities,
            )
        }

        return {
            "predicted_grade": str(predicted_grade),
            "grade_probabilities": grade_probabilities,
            "top_shap_features": top_features,
            "model": "XGBoost",
            "explainability": "SHAP",
            "prediction_scope": (
                "Historical NYC inspection grade classification"
            ),
        }

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=str(error),
        )


# --------------------------------------------------
# BERT COMPLAINT CLASSIFICATION
# --------------------------------------------------

@app.post("/classify-complaint")
def classify_complaint(data: ComplaintInput):

    if not bert_available:
        raise HTTPException(
            status_code=503,
            detail="Complaint BERT model is not available",
        )

    try:
        tokens = bert_tokenizer(
            data.description,
            truncation=True,
            padding=True,
            max_length=128,
            return_tensors="pt",
        )

        with torch.no_grad():
            outputs = bert_model(**tokens)

        probabilities = torch.softmax(
            outputs.logits, dim=1
        )[0]

        predicted_id = int(torch.argmax(probabilities))
        predicted_category = id_to_label[predicted_id]
        score = float(probabilities[predicted_id])

        return {
            "predicted_category": predicted_category,
            "score": round(score, 4),
            "model": "BERT-Tiny",
            "classification_scope": (
                "Prototype trained on synthetic food-safety complaints"
            ),
        }

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=str(error),
        )


# --------------------------------------------------
# NYC BERT VIOLATION SEVERITY CLASSIFICATION
# --------------------------------------------------

@app.post("/classify-violation")
def classify_violation(data: ViolationInput):

    if not nyc_bert_available:
        raise HTTPException(
            status_code=503,
            detail="NYC violation BERT model is not available",
        )

    try:
        tokens = nyc_bert_tokenizer(
            data.description,
            truncation=True,
            padding=True,
            max_length=128,
            return_tensors="pt",
        )

        with torch.no_grad():
            outputs = nyc_bert_model(**tokens)

        probabilities = torch.softmax(
            outputs.logits, dim=1
        )[0]

        predicted_id = int(torch.argmax(probabilities))

        predicted_label = (
            nyc_bert_model.config.id2label.get(
                predicted_id,
                str(predicted_id),
            )
        )

        confidence = float(probabilities[predicted_id])

        return {
            "predicted_severity": predicted_label,
            "confidence": round(confidence, 4),
            "probabilities": {
                nyc_bert_model.config.id2label.get(i, str(i)):
                round(float(probabilities[i]), 4)
                for i in range(len(probabilities))
            },
            "model": "BERT-Tiny",
            "classification_scope": (
                "NYC restaurant inspection violation severity classification"
            ),
        }

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=str(error),
        )


# --------------------------------------------------
# YOLO IMAGE ANALYSIS - THREE SPECIALIST MODELS
# --------------------------------------------------

@app.post("/analyze-image")
async def analyze_image(file: UploadFile = File(...)):

    if not file.content_type or not file.content_type.startswith("image/"):
        raise HTTPException(
            status_code=400,
            detail="Please upload a valid image file.",
        )

    try:
        image_bytes = await file.read()

        if not image_bytes:
            raise HTTPException(
                status_code=400,
                detail="Uploaded image is empty.",
            )

        try:
            image = Image.open(
                BytesIO(image_bytes)
            ).convert("RGB")

        except Exception:
            raise HTTPException(
                status_code=400,
                detail="The uploaded file could not be read as an image.",
            )

        specialist_models = {
            "safety": safety_model,
            "quality": quality_model,
            "waste": waste_model,
        }

        analysis = {}

        for category, yolo_model in specialist_models.items():

            prediction = yolo_model.predict(
                source=image,
                conf=0.50,
                imgsz=640,
                verbose=False,
            )[0]

            detections = []

            for box in prediction.boxes:

                class_id = int(box.cls[0].item())
                confidence = float(box.conf[0].item())

                x1, y1, x2, y2 = box.xyxy[0].tolist()

                detections.append({
                    "label": str(yolo_model.names[class_id]),
                    "confidence": round(confidence, 4),
                    "bounding_box": {
                        "x1": round(float(x1), 2),
                        "y1": round(float(y1), 2),
                        "x2": round(float(x2), 2),
                        "y2": round(float(y2), 2),
                    },
                })

            annotated_bgr = prediction.plot()

            annotated_rgb = Image.fromarray(
                annotated_bgr[:, :, ::-1]
            )

            image_buffer = BytesIO()

            annotated_rgb.save(
                image_buffer,
                format="JPEG",
                quality=90,
            )

            annotated_image_base64 = base64.b64encode(
                image_buffer.getvalue()
            ).decode("utf-8")

            analysis[category] = {
                "detections": detections,
                "detection_count": len(detections),
                "annotated_image_base64": annotated_image_base64,
                "annotated_image_mime_type": "image/jpeg",
            }

        return {
            "success": True,
            "filename": file.filename,
            "image_size": {
                "width": image.width,
                "height": image.height,
            },
            "analysis": analysis,
            "model": "YOLOv8 - Three Specialist Models",
            "food_quality_model": "Expanded Freshness Detection v2",
            "confidence_threshold": 0.50,
            "notes": [
                (
                    "Detection results are model predictions and should be "
                    "reviewed by an inspector."
                ),
                (
                    "Food Quality model covers fruit and meat categories "
                    "represented in its training datasets."
                ),
                (
                    "The Food Waste model has weaker test performance for "
                    "the plastic class; treat those detections cautiously."
                ),
            ],
        }

    except HTTPException:
        raise

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=f"Image analysis failed: {str(error)}",
        )

    finally:
        await file.close()


# --------------------------------------------------
# MULTIMODAL FOOD SAFETY RISK ASSESSMENT
# YOLO + BERT + XGBOOST
# --------------------------------------------------

@app.post("/multimodal-risk-assessment")
async def multimodal_risk_assessment(
    file: UploadFile = File(...),

    complaint_description: str = Form(""),
    violation_description: str = Form(""),

    borough: str = Form("Unknown"),
    cuisine: str = Form("Unknown"),
    inspection_type: str = Form("Unknown"),

    violation_count: int = Form(0, ge=0),
    critical_violation_count: int = Form(0, ge=0),
    non_critical_violation_count: int = Form(0, ge=0),

    inspection_year: int = Form(2026, ge=2000, le=2100),
    inspection_month: int = Form(11, ge=1, le=12),
):
    """
    Integrated assessment workflow:

    1. YOLO models analyze the uploaded image.
    2. Complaint BERT classifies complaint text.
    3. NYC violation BERT classifies violation severity.
    4. XGBoost predicts historical NYC inspection grade.
    5. A weighted prototype calculates risk from available indicators.

    XGBoost grade prediction is reported separately.
    Its A/B/C probabilities are not treated as food safety risk.

    This is decision-level integration, not a jointly trained
    multimodal model.
    """

    # ------------------------------------------
    # 1. VALIDATE INPUT
    # ------------------------------------------

    if not file.content_type or not file.content_type.startswith("image/"):
        raise HTTPException(
            status_code=400,
            detail="Please upload a valid image file.",
        )

    if critical_violation_count > violation_count:
        raise HTTPException(
            status_code=400,
            detail="Critical violations cannot exceed total violations.",
        )

    if non_critical_violation_count > violation_count:
        raise HTTPException(
            status_code=400,
            detail="Non-critical violations cannot exceed total violations.",
        )

    if (
        critical_violation_count + non_critical_violation_count
        > violation_count
    ):
        raise HTTPException(
            status_code=400,
            detail=(
                "The sum of critical and non-critical violations "
                "cannot exceed total violations."
            ),
        )

    try:
        image_bytes = await file.read()

        if not image_bytes:
            raise HTTPException(
                status_code=400,
                detail="Uploaded image is empty.",
            )

        try:
            image = Image.open(
                BytesIO(image_bytes)
            ).convert("RGB")

        except Exception:
            raise HTTPException(
                status_code=400,
                detail="The uploaded file is not a readable image.",
            )

        # ------------------------------------------
        # 2. YOLO IMAGE ANALYSIS
        # ------------------------------------------

        specialist_models = {
            "safety": safety_model,
            "quality": quality_model,
            "waste": waste_model,
        }

        image_results = {}
        all_safety_detections = []
        quality_risk_scores = []

        safety_risk_labels = {
            "cockroach",
            "lizard",
            "rat",
            "mask_weared_incorrect",
            "no_apron",
            "no_gloves",
            "no_hairnet",
            "without_mask",
        }

        quality_levels = {
            "Fresh": 0,
            "Half-Fresh": 50,
            "Spoiled": 100,
        }

        for category, yolo_model in specialist_models.items():

            prediction = yolo_model.predict(
                source=image,
                conf=0.50,
                imgsz=640,
                verbose=False,
            )[0]

            detections = []

            for box in prediction.boxes:

                class_id = int(box.cls[0].item())
                confidence = float(box.conf[0].item())
                label = str(yolo_model.names[class_id])

                detection = {
                    "label": label,
                    "confidence": round(confidence, 4),
                }

                detections.append(detection)

                if (
                    category == "safety"
                    and label in safety_risk_labels
                ):
                    all_safety_detections.append(detection)

                if (
                    category == "quality"
                    and label in quality_levels
                ):
                    quality_risk_scores.append(
                        quality_levels[label] * confidence
                    )

            image_results[category] = {
                "detections": detections,
                "detection_count": len(detections),
            }

        # ------------------------------------------
        # 3. IMAGE RISK SCORES
        # ------------------------------------------

        # No relevant safety detections means UNKNOWN.
        # It must not be interpreted as zero risk.

        safety_score = (
            max(
                item["confidence"]
                for item in all_safety_detections
            ) * 100
            if all_safety_detections
            else None
        )

        # Food quality risk score.
        # Spoiled = 100, Half-Fresh = 50, Fresh = 0.

        quality_score = (
            max(quality_risk_scores)
            if quality_risk_scores
            else None
        )

        # ------------------------------------------
        # 4. COMPLAINT BERT CLASSIFICATION
        # ------------------------------------------

        complaint_result = None

        if complaint_description.strip():

            if not bert_available:
                raise HTTPException(
                    status_code=503,
                    detail="Complaint BERT model is unavailable.",
                )

            tokens = bert_tokenizer(
                complaint_description,
                truncation=True,
                padding=True,
                max_length=128,
                return_tensors="pt",
            )

            with torch.no_grad():
                outputs = bert_model(**tokens)

            probabilities = torch.softmax(
                outputs.logits,
                dim=1,
            )[0]

            predicted_id = int(torch.argmax(probabilities))
            predicted_category = id_to_label[predicted_id]
            confidence = float(probabilities[predicted_id])

            complaint_result = {
                "predicted_category": predicted_category,
                "confidence": round(confidence, 4),
                "model": "BERT-Tiny",
                "classification_scope": (
                    "Prototype trained on synthetic food-safety complaints"
                ),
                "note": (
                    "Classification confidence is contextual evidence "
                    "and is not used directly as a numerical risk score."
                ),
            }

        # ------------------------------------------
        # 5. NYC VIOLATION BERT CLASSIFICATION
        # ------------------------------------------

        violation_result = None
        violation_score = None

        if violation_description.strip():

            if not nyc_bert_available:
                raise HTTPException(
                    status_code=503,
                    detail="NYC violation BERT model is unavailable.",
                )

            tokens = nyc_bert_tokenizer(
                violation_description,
                truncation=True,
                padding=True,
                max_length=128,
                return_tensors="pt",
            )

            with torch.no_grad():
                outputs = nyc_bert_model(**tokens)

            probabilities = torch.softmax(
                outputs.logits,
                dim=1,
            )[0]

            labels = nyc_bert_model.config.id2label

            critical_probability = 0.0

            for index, probability in enumerate(probabilities):

                label = str(
                    labels.get(index, index)
                ).strip().lower()

                if label in {"critical", "1", "label_1"}:
                    critical_probability = float(probability)

            predicted_id = int(torch.argmax(probabilities))

            predicted_label = str(
                labels.get(predicted_id, predicted_id)
            )

            violation_result = {
                "predicted_severity": predicted_label,
                "confidence": round(
                    float(probabilities[predicted_id]), 4
                ),
                "critical_probability": round(
                    critical_probability, 4
                ),
                "model": "BERT-Tiny",
                "classification_scope": (
                    "NYC restaurant inspection violation severity classification"
                ),
            }

            violation_score = critical_probability * 100

        # ------------------------------------------
        # 6. STRUCTURED INSPECTION RISK
        # ------------------------------------------

        structured_score = min(
            100,
            critical_violation_count * 20
            + non_critical_violation_count * 5,
        )

        # ------------------------------------------
        # 7. XGBOOST INSPECTION GRADE PREDICTION
        # ------------------------------------------

        xgb_input = pd.DataFrame([{
            "borough": borough,
            "cuisine": cuisine,
            "inspection_type": inspection_type,
            "violation_count": violation_count,
            "critical_violation_count": critical_violation_count,
            "non_critical_violation_count": non_critical_violation_count,
            "inspection_year": inspection_year,
            "inspection_month": inspection_month,
        }])

        grade_prediction = model.predict(xgb_input)[0]

        grade_probabilities = model.predict_proba(xgb_input)[0]

        predicted_grade = label_encoder.inverse_transform(
            [grade_prediction]
        )[0]

        xgboost_result = {
            "predicted_grade": str(predicted_grade),

            "grade_probabilities": {
                str(grade): round(float(probability), 4)
                for grade, probability in zip(
                    label_encoder.classes_,
                    grade_probabilities,
                )
            },

            "model": "XGBoost",

            "prediction_scope": (
                "Historical NYC inspection grade classification"
            ),

            "note": (
                "Inspection grade prediction is reported separately "
                "and is not treated as a calibrated food safety risk score."
            ),
        }

        # ------------------------------------------
        # 8. DECISION-LEVEL RISK FUSION
        # ------------------------------------------

        # Complaint BERT confidence is not used as a risk score.
        # XGBoost grade probabilities are not used as risk scores.
        # Components with unavailable scores are excluded and
        # the remaining weights are normalized.

        components = {
            "safety_image": {
                "score": safety_score,
                "weight": 0.30,
            },

            "food_quality_image": {
                "score": quality_score,
                "weight": 0.20,
            },

            "violation_bert": {
                "score": violation_score,
                "weight": 0.25,
            },

            "structured_inspection": {
                "score": structured_score,
                "weight": 0.20,
            },
        }

        available_components = {
            name: details
            for name, details in components.items()
            if details["score"] is not None
        }

        if not available_components:
            raise HTTPException(
                status_code=400,
                detail="No usable assessment components were provided.",
            )

        total_weight = sum(
            item["weight"]
            for item in available_components.values()
        )

        if total_weight <= 0:
            raise HTTPException(
                status_code=400,
                detail="Assessment component weights are invalid.",
            )

        final_score = sum(
            item["score"] * item["weight"]
            for item in available_components.values()
        ) / total_weight

        final_score = round(
            max(0, min(100, final_score)),
            2,
        )

        # ------------------------------------------
        # 9. RISK LEVEL AND RECOMMENDATION
        # ------------------------------------------

        if final_score >= 70:

            risk_level = "HIGH"

            recommendation = (
                "Prioritize inspection and immediate human review."
            )

        elif final_score >= 40:

            risk_level = "MEDIUM"

            recommendation = (
                "Schedule inspection and review identified concerns."
            )

        else:

            risk_level = "LOW"

            recommendation = (
                "Continue routine monitoring and verification."
            )

        # ------------------------------------------
        # 10. COMPONENT EXPLANATIONS
        # ------------------------------------------

        component_explanations = {
            name: {
                "score": round(
                    float(details["score"]), 2
                ),

                "weight": details["weight"],

                "weighted_contribution": round(
                    details["score"] * details["weight"] / total_weight,
                    2,
                ),
            }

            for name, details in available_components.items()
        }

        excluded_components = {
            name: {
                "status": "not_available",
                "reason": (
                    "No relevant safety detections were found. "
                    "This is unknown, not evidence of zero risk."
                    if name == "safety_image"
                    else "No usable prediction was produced."
                ),
            }
            for name, details in components.items()
            if details["score"] is None
        }

        # ------------------------------------------
        # 11. FINAL RESPONSE
        # ------------------------------------------

        return {
            "success": True,

            "assessment_type": (
                "Integrated YOLO + BERT + XGBoost assessment "
                "with prototype decision-level risk aggregation"
            ),

            "risk_score": final_score,

            "risk_level": risk_level,

            "recommendation": recommendation,

            "components": component_explanations,

            "excluded_components": excluded_components,

            "image_analysis": image_results,

            "complaint_analysis": complaint_result,

            "violation_analysis": violation_result,

            "xgboost_grade_analysis": xgboost_result,

            "structured_inspection": {
                "borough": borough,
                "cuisine": cuisine,
                "inspection_type": inspection_type,
                "inspection_year": inspection_year,
                "inspection_month": inspection_month,
                "violation_count": violation_count,
                "critical_violation_count": critical_violation_count,
                "non_critical_violation_count": non_critical_violation_count,
                "risk_score": structured_score,
            },

            "fusion_method": (
                "Weighted decision-level aggregation of available "
                "numerical YOLO, violation BERT, and structured inspection "
                "indicators. Unavailable components are excluded and "
                "remaining weights are normalized. XGBoost grade prediction "
                "and complaint BERT classification are supporting outputs."
            ),

            "limitations": [
                (
                    "This is a prototype decision-level integration, "
                    "not a jointly trained multimodal model."
                ),
                (
                    "XGBoost predicts historical NYC inspection grades "
                    "A, B, and C; it does not directly predict the "
                    "multimodal food safety risk score."
                ),
                (
                    "Complaint BERT confidence represents classification "
                    "confidence, not calibrated risk probability."
                ),
                (
                    "YOLO detections require human verification."
                ),
                (
                    "No YOLO detection does not prove that an image "
                    "is free from food safety hazards."
                ),
                (
                    "Food quality model covers fruit and meat categories "
                    "represented in its training datasets."
                ),
                (
                    "The Half-Fresh class has lower recall than the "
                    "other food-quality classes and may be missed."
                ),
                (
                    "The risk score and thresholds require validation "
                    "before operational use."
                ),
                (
                    "The available NYC inspection dataset does not "
                    "provide paired image, complaint, and inspection "
                    "records for jointly training all modalities."
                ),
            ],
        }

    except HTTPException:
        raise

    except Exception as error:

        raise HTTPException(
            status_code=500,
            detail=f"Multimodal assessment failed: {str(error)}",
        )

    finally:
        await file.close()
