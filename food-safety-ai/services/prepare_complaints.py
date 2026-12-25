from pathlib import Path
import pandas as pd

BASE_DIR = Path(__file__).resolve().parent.parent
DATASET_PATH = BASE_DIR / "datasets" / "food_safety_complaints.csv"

new_complaints = {
    "UNCOVERED_FOOD": [
        "Food items were kept open near the roadside",
        "The vendor served food exposed to dust",
        "Cooked meals were stored without lids",
        "Flies were sitting on uncovered food",
        "Prepared food was not protected from insects",
        "The stall displayed uncovered sweets",
        "Food was left open near a garbage area",
        "The vendor did not cover cooked rice",
        "Snacks were exposed to the surrounding environment",
        "Food containers were left open overnight",
        "Bread was displayed without protective covering",
        "The restaurant stored food in open containers",
        "Uncovered dishes were placed near the entrance",
        "Customers noticed insects around exposed food",
        "The vendor left prepared meals uncovered"
    ],
    "IMPROPER_WASTE": [
        "Garbage was piled up behind the restaurant",
        "The food stall had no proper waste disposal",
        "Waste bins were overflowing near the kitchen",
        "The vendor threw food waste onto the street",
        "Dirty wastewater was collected near the shop",
        "Garbage was scattered around the cooking area",
        "The restaurant failed to remove accumulated waste",
        "Food scraps were left on the floor",
        "The waste container was not emptied regularly",
        "The kitchen had a strong smell from garbage",
        "The vendor dumped rubbish beside the stall",
        "Waste was stored close to fresh food",
        "The drain near the restaurant was blocked with waste",
        "The shop did not maintain clean garbage bins",
        "Food waste was left outside the premises"
    ],
    "POOR_HANDLING": [
        "The cook handled food after touching raw meat",
        "The vendor used dirty hands to serve snacks",
        "Raw food and cooked food were mixed together",
        "The kitchen staff used unclean cooking utensils",
        "Food was prepared on a contaminated table",
        "The vendor handled currency and then touched food",
        "The cook did not wash hands before preparation",
        "Dirty equipment was used to prepare meals",
        "Raw chicken was stored above cooked food",
        "The food handler reused an unclean spoon",
        "The cutting board was not cleaned between uses",
        "The vendor touched food after cleaning the floor",
        "Prepared food was placed on a dirty surface",
        "The kitchen utensils were not properly washed",
        "Food was handled carelessly during preparation"
    ],
    "MISSING_PPE": [
        "The cook was preparing food without gloves",
        "Kitchen staff were not wearing hairnets",
        "The food handler lacked protective clothing",
        "Workers were handling meals without aprons",
        "The cook was not wearing a head covering",
        "Staff prepared food without required safety gear",
        "The kitchen employee was missing protective gloves",
        "The vendor was not wearing a clean uniform",
        "Food handlers worked without hair protection",
        "The cook did not use protective equipment",
        "Employees handled food without gloves or aprons",
        "The kitchen staff were missing safety clothing",
        "The food preparer was not wearing a hair cover",
        "Workers handled ready-to-eat food without gloves",
        "The vendor was missing required protective wear"
    ],
    "OTHER": [
        "The restaurant has a damaged entrance door",
        "The shop has poor customer seating",
        "The menu displayed outside is unreadable",
        "The restaurant has broken ceiling lights",
        "Customers complained about loud music",
        "The food stall has a damaged signboard",
        "The restaurant needs more parking space",
        "The shop has a broken customer table",
        "The seating area is too small",
        "The restaurant has a leaking roof",
        "The shop's opening hours are not displayed",
        "Customers reported a long waiting time",
        "The restaurant has damaged furniture",
        "The entrance to the shop is difficult to access",
        "The menu prices are not clearly displayed"
    ]
}

old_data = pd.read_csv(DATASET_PATH)
new_rows = []

for category, descriptions in new_complaints.items():
    for description in descriptions:
        new_rows.append({
            "description": description,
            "category": category
        })

new_data = pd.concat(
    [old_data, pd.DataFrame(new_rows)],
    ignore_index=True
)

new_data["category"] = new_data["category"].str.strip()
new_data = new_data.drop_duplicates(subset=["description"])

new_data.to_csv(DATASET_PATH, index=False)

print("Dataset updated successfully!")
print("Total complaints:", len(new_data))
print(new_data["category"].value_counts())