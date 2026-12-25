from pathlib import Path
import json
import pandas as pd
import torch

from sklearn.model_selection import train_test_split
from sklearn.metrics import classification_report

from transformers import (
    BertTokenizer,
    AutoModelForSequenceClassification
)

BASE_DIR = Path(__file__).resolve().parent.parent

DATA_PATH = BASE_DIR / "datasets" / "food_safety_complaints.csv"
MODEL_PATH = BASE_DIR / "models" / "food_safety_bert"

data = pd.read_csv(DATA_PATH)
data["category"] = data["category"].str.strip()

with open(MODEL_PATH / "labels.json") as file:
    label_to_id = json.load(file)

id_to_label = {
    int(value): key
    for key, value in label_to_id.items()
}

train_texts, test_texts, train_labels, test_labels = train_test_split(
    data["description"].tolist(),
    data["category"].map(label_to_id).tolist(),
    test_size=0.2,
    random_state=42,
    stratify=data["category"]
)

tokenizer = BertTokenizer.from_pretrained(MODEL_PATH)

model = AutoModelForSequenceClassification.from_pretrained(MODEL_PATH)
model.eval()

def predict(texts):
    tokens = tokenizer(
        texts,
        padding=True,
        truncation=True,
        max_length=128,
        return_tensors="pt"
    )

    with torch.no_grad():
        output = model(**tokens)

    return output.logits.argmax(dim=1).tolist()

train_predictions = predict(train_texts)
test_predictions = predict(test_texts)

print("\nTRAINING DATA PERFORMANCE")
print(classification_report(
    train_labels,
    train_predictions,
    labels=list(id_to_label.keys()),
    target_names=list(id_to_label.values()),
    zero_division=0
))

print("\nTEST DATA PERFORMANCE")
print(classification_report(
    test_labels,
    test_predictions,
    labels=list(id_to_label.keys()),
    target_names=list(id_to_label.values()),
    zero_division=0
))