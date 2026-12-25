
import pandas as pd
from pathlib import Path

# File locations
input_file = Path("datasets/nyc_food_inspections.csv")
output_file = Path("datasets/nyc_inspections_cleaned.csv")

print("Loading NYC food inspection dataset...")

df = pd.read_csv(input_file, low_memory=False)

# Convert inspection date
df["INSPECTION DATE"] = pd.to_datetime(
    df["INSPECTION DATE"],
    format="%m/%d/%Y",
    errors="coerce"
)

# Keep only valid A, B and C graded inspections
df = df[
    df["GRADE"].isin(["A", "B", "C"]) &
    df["INSPECTION DATE"].notna()
].copy()

# Create violation indicators
df["is_critical"] = (
    df["CRITICAL FLAG"] == "Critical"
).astype(int)

df["is_not_critical"] = (
    df["CRITICAL FLAG"] == "Not Critical"
).astype(int)

# One record per restaurant inspection
inspection_keys = [
    "CAMIS",
    "INSPECTION DATE",
    "INSPECTION TYPE"
]

print("Grouping violation records by inspection...")

cleaned = df.groupby(
    inspection_keys,
    dropna=False
).agg(
    grade=("GRADE", "first"),
    borough=("BORO", "first"),
    cuisine=("CUISINE DESCRIPTION", "first"),
    inspection_type=("INSPECTION TYPE", "first"),
    violation_count=("VIOLATION CODE", "nunique"),
    critical_violation_count=("is_critical", "sum"),
    non_critical_violation_count=("is_not_critical", "sum")
).reset_index()

# Replace missing categorical values
cleaned["borough"] = cleaned["borough"].fillna("Unknown")
cleaned["cuisine"] = cleaned["cuisine"].fillna("Unknown")
cleaned["inspection_type"] = cleaned["inspection_type"].fillna("Unknown")

# Extract date-based features
cleaned["inspection_year"] = (
    cleaned["INSPECTION DATE"].dt.year
)

cleaned["inspection_month"] = (
    cleaned["INSPECTION DATE"].dt.month
)

# Do not include SCORE or GRADE as input features.
# GRADE is the prediction target.
# SCORE is excluded to avoid target leakage.

# Save cleaned inspection-level dataset
cleaned.to_csv(output_file, index=False)

print("\nDATA PREPARATION COMPLETED")
print("Total inspection records:", len(cleaned))
print("\nGrade distribution:")
print(cleaned["grade"].value_counts())

print("\nDataset columns:")
print(cleaned.columns.tolist())

print("\nSaved to:", output_file)
