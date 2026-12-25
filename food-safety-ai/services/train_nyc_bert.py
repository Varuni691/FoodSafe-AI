
import pandas as pd
import numpy as np
import torch

from pathlib import Path
from sklearn.model_selection import GroupShuffleSplit
from sklearn.metrics import (
    accuracy_score,
    classification_report,
    confusion_matrix
)
from transformers import (
    AutoTokenizer,
    AutoModelForSequenceClassification,
    Trainer,
    TrainingArguments
)
from torch.utils.data import Dataset


# --------------------------------------------------
# 1. PATHS AND CONFIGURATION
# --------------------------------------------------

BASE_DIR = Path(__file__).resolve().parent.parent

DATASET_PATH = BASE_DIR / "datasets" / "nyc_food_inspections.csv"
MODEL_PATH = BASE_DIR / "models" / "nyc_violation_bert"

MODEL_NAME = "prajjwal1/bert-tiny"

RANDOM_STATE = 42
TEST_SIZE = 0.20

LABEL2ID = {
    "Not Critical": 0,
    "Critical": 1
}

ID2LABEL = {
    0: "Not Critical",
    1: "Critical"
}


# --------------------------------------------------
# 2. LOAD AND CLEAN DATASET
# --------------------------------------------------

print("\nLoading NYC inspection dataset...")

df = pd.read_csv(DATASET_PATH, low_memory=False)

df = df.dropna(
    subset=["VIOLATION DESCRIPTION", "CRITICAL FLAG"]
)

df = df[
    df["CRITICAL FLAG"].isin(
        ["Critical", "Not Critical"]
    )
].copy()

df["VIOLATION DESCRIPTION"] = (
    df["VIOLATION DESCRIPTION"]
    .astype(str)
    .str.strip()
)

# Remove empty descriptions
df = df[
    df["VIOLATION DESCRIPTION"] != ""
].copy()

# Remove descriptions having conflicting labels
label_counts = (
    df.groupby("VIOLATION DESCRIPTION")["CRITICAL FLAG"]
    .nunique()
)

valid_descriptions = label_counts[
    label_counts == 1
].index

df = df[
    df["VIOLATION DESCRIPTION"].isin(valid_descriptions)
].copy()

df["label"] = df["CRITICAL FLAG"].map(LABEL2ID)
# Keep one row per unique violation description
df = df.drop_duplicates(
    subset=["VIOLATION DESCRIPTION"]
).copy()

print("Clean rows:", len(df))
print(
    "Unique descriptions:",
    df["VIOLATION DESCRIPTION"].nunique()
)

print("\nClass distribution:")
print(df.drop_duplicates("VIOLATION DESCRIPTION")["CRITICAL FLAG"].value_counts())


# --------------------------------------------------
# 3. SPLIT BY UNIQUE DESCRIPTION
# --------------------------------------------------

# Identical descriptions must never appear in both
# training and testing datasets.

splitter = GroupShuffleSplit(
    n_splits=1,
    test_size=TEST_SIZE,
    random_state=RANDOM_STATE
)

train_indices, test_indices = next(
    splitter.split(
        df,
        groups=df["VIOLATION DESCRIPTION"]
    )
)

train_df = df.iloc[train_indices].copy()
test_df = df.iloc[test_indices].copy()

print("\nTraining rows:", len(train_df))
print("Testing rows:", len(test_df))

print(
    "Training unique descriptions:",
    train_df["VIOLATION DESCRIPTION"].nunique()
)

print(
    "Testing unique descriptions:",
    test_df["VIOLATION DESCRIPTION"].nunique()
)

# Confirm no description leakage
overlap = set(train_df["VIOLATION DESCRIPTION"]) & set(
    test_df["VIOLATION DESCRIPTION"]
)

assert len(overlap) == 0, "Data leakage detected!"

print("Train/test description overlap: 0")


# --------------------------------------------------
# 4. TOKENIZER
# --------------------------------------------------

print("\nLoading BERT tokenizer...")

tokenizer = AutoTokenizer.from_pretrained(MODEL_NAME)


# --------------------------------------------------
# 5. PYTORCH DATASET
# --------------------------------------------------

class ViolationDataset(Dataset):

    def __init__(self, dataframe):

        self.texts = dataframe[
            "VIOLATION DESCRIPTION"
        ].tolist()

        self.labels = dataframe["label"].tolist()

        self.encodings = tokenizer(
            self.texts,
            truncation=True,
            padding="max_length",
            max_length=128
        )

    def __len__(self):
        return len(self.labels)

    def __getitem__(self, index):

        item = {
            key: torch.tensor(value[index])
            for key, value in self.encodings.items()
        }

        item["labels"] = torch.tensor(
            self.labels[index],
            dtype=torch.long
        )

        return item


train_dataset = ViolationDataset(train_df)
test_dataset = ViolationDataset(test_df)


# --------------------------------------------------
# 6. LOAD BERT CLASSIFICATION MODEL
# --------------------------------------------------

print("\nLoading BERT model...")

model = AutoModelForSequenceClassification.from_pretrained(
    MODEL_NAME,
    num_labels=2,
    id2label=ID2LABEL,
    label2id=LABEL2ID
)


# --------------------------------------------------
# 7. EVALUATION METRICS
# --------------------------------------------------

def compute_metrics(eval_pred):

    logits, labels = eval_pred

    predictions = np.argmax(logits, axis=1)

    accuracy = accuracy_score(
        labels,
        predictions
    )

    return {
        "accuracy": accuracy
    }


# --------------------------------------------------
# 8. TRAINING CONFIGURATION
# --------------------------------------------------

training_args = TrainingArguments(
    output_dir=str(BASE_DIR / "training_output" / "nyc_bert"),
    num_train_epochs=3,
    learning_rate=2e-5,
    per_device_train_batch_size=8,
    per_device_eval_batch_size=8,
    weight_decay=0.01,
    eval_strategy="epoch",
    save_strategy="no",
    logging_steps=50,
    report_to="none",
    seed=RANDOM_STATE
)


# --------------------------------------------------
# 9. TRAIN BERT
# --------------------------------------------------

trainer = Trainer(
    model=model,
    args=training_args,
    train_dataset=train_dataset,
    eval_dataset=test_dataset,
    compute_metrics=compute_metrics
)

print("\nStarting NYC violation severity BERT training...")

trainer.train()


# --------------------------------------------------
# 10. EVALUATE MODEL
# --------------------------------------------------

print("\nEvaluating model...")

predictions = trainer.predict(test_dataset)

predicted_labels = np.argmax(
    predictions.predictions,
    axis=1
)

actual_labels = predictions.label_ids

print("\nAccuracy:")
print(
    accuracy_score(
        actual_labels,
        predicted_labels
    )
)

print("\nClassification Report:")

print(
    classification_report(
        actual_labels,
        predicted_labels,
        labels=[0, 1],
        target_names=[
            "Not Critical",
            "Critical"
        ],
        zero_division=0
    )
)

print("\nConfusion Matrix:")

print(
    confusion_matrix(
        actual_labels,
        predicted_labels,
        labels=[0, 1]
    )
)


# --------------------------------------------------
# 11. SAVE NEW MODEL
# --------------------------------------------------

MODEL_PATH.mkdir(
    parents=True,
    exist_ok=True
)

trainer.save_model(str(MODEL_PATH))
tokenizer.save_pretrained(str(MODEL_PATH))

print("\nNYC violation BERT model saved successfully!")
print("Model location:", MODEL_PATH)
