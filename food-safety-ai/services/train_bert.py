from pathlib import Path

import pandas as pd
import torch
from sklearn.model_selection import train_test_split
from transformers import (
    BertTokenizer,
    AutoModelForSequenceClassification,
    Trainer,
    TrainingArguments
)

BASE_DIR = Path(__file__).resolve().parent.parent

DATASET_PATH = BASE_DIR / "datasets" / "food_safety_complaints.csv"
MODEL_PATH = BASE_DIR / "models" / "food_safety_bert"

MODEL_NAME = "prajjwal1/bert-tiny"

# Load dataset
data = pd.read_csv(DATASET_PATH)
data["category"] = data["category"].str.strip()

categories = sorted(data["category"].unique())

label_to_id = {
    category: index
    for index, category in enumerate(categories)
}

data["label"] = data["category"].map(label_to_id)

# Split dataset
train_texts, test_texts, train_labels, test_labels = train_test_split(
    data["description"].tolist(),
    data["label"].tolist(),
    test_size=0.2,
    random_state=42,
    stratify=data["label"]
)

# Load tokenizer
tokenizer = BertTokenizer.from_pretrained(MODEL_NAME)

train_tokens = tokenizer(
    train_texts,
    padding=True,
    truncation=True,
    max_length=128
)

test_tokens = tokenizer(
    test_texts,
    padding=True,
    truncation=True,
    max_length=128
)


# Prepare PyTorch dataset
class ComplaintDataset(torch.utils.data.Dataset):

    def __init__(self, tokens, labels):
        self.tokens = tokens
        self.labels = labels

    def __len__(self):
        return len(self.labels)

    def __getitem__(self, index):
        item = {
            key: torch.tensor(value[index])
            for key, value in self.tokens.items()
        }

        item["labels"] = torch.tensor(
            self.labels[index],
            dtype=torch.long
        )

        return item


train_dataset = ComplaintDataset(train_tokens, train_labels)
test_dataset = ComplaintDataset(test_tokens, test_labels)

# Load BERT classification model
model = AutoModelForSequenceClassification.from_pretrained(
    MODEL_NAME,
    num_labels=len(categories),
    id2label={v: k for k, v in label_to_id.items()},
    label2id=label_to_id
)


# Accuracy calculation
def calculate_accuracy(prediction):

    predictions = prediction.predictions.argmax(axis=-1)

    labels = prediction.label_ids

    accuracy = (predictions == labels).mean()

    return {"accuracy": float(accuracy)}


# Training settings
training_args = TrainingArguments(
    output_dir=str(BASE_DIR / "models" / "bert_training"),
    num_train_epochs=20,
    per_device_train_batch_size=8,
    per_device_eval_batch_size=8,
    learning_rate=5e-4,
    weight_decay=0.01,
    logging_steps=10,
    save_strategy="no",
    report_to="none"
)

trainer = Trainer(
    model=model,
    args=training_args,
    train_dataset=train_dataset,
    eval_dataset=test_dataset,
    compute_metrics=calculate_accuracy
)

# Train model
print("\nStarting BERT training...")

trainer.train()

# Evaluate model
results = trainer.evaluate()

print("\nEvaluation results:")
print(results)

# Save trained model and tokenizer
MODEL_PATH.mkdir(parents=True, exist_ok=True)

model.save_pretrained(MODEL_PATH)
tokenizer.save_pretrained(MODEL_PATH)

# Save category mapping
import json

with open(MODEL_PATH / "labels.json", "w") as file:
    json.dump(label_to_id, file, indent=4)

print("\nBERT model saved successfully!")
print("Model location:", MODEL_PATH)