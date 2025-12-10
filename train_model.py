import pandas as pd
import numpy as np
import joblib
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import LabelEncoder, StandardScaler
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import Pipeline
import os

print("--- [1/6] Data Loading & Cleaning ---")
dataset_path = 'diabetes_prediction_dataset.csv'
if not os.path.exists(dataset_path):
    print("❌ Error: Dataset not found!")
    exit()

df = pd.read_csv(dataset_path)
df = df.drop_duplicates()

# --- تصفية بيانات التدخين (نحتفظ بـ 3 حالات فقط) ---
# هذا هو التعديل الجديد: نحذف الصفوف التي لا تحتوي على never, current, former
valid_smoking = ['never', 'current', 'former']
df = df[df['smoking_history'].isin(valid_smoking)]

# تنظيف القيم الشاذة
df = df[(df['age'] >= 1) & (df['age'] <= 120)] # منطقي حتى 120
df = df[df['bmi'] <= 60]
print(f"✅ Data cleaned. Rows remaining: {len(df)}")
print("Smoking classes kept:", df['smoking_history'].unique())

# --- [2/6] Encoding ---
le_gender = LabelEncoder()
le_smoking = LabelEncoder()

df['gender'] = le_gender.fit_transform(df['gender'])
df['smoking_history'] = le_smoking.fit_transform(df['smoking_history'])

# --- [3/6] Feature Engineering ---
df['is_high_hba1c'] = (df['HbA1c_level'] >= 6.5).astype(int)
df['is_high_glucose'] = (df['blood_glucose_level'] >= 126).astype(int)
df['is_obese'] = (df['bmi'] >= 30).astype(int)

# --- [4/6] Split & Scale ---
X = df.drop('diabetes', axis=1)
y = df['diabetes']
features_order = X.columns.tolist()

X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42, stratify=y)

num_cols = ['age', 'bmi', 'HbA1c_level', 'blood_glucose_level']
scaler = StandardScaler()
X_train[num_cols] = scaler.fit_transform(X_train[num_cols])
X_test[num_cols] = scaler.transform(X_test[num_cols])

# --- [5/6] Training ---
pipeline = Pipeline([
    ('logreg', LogisticRegression(class_weight='balanced', max_iter=1000, random_state=42))
])
pipeline.fit(X_train, y_train)
print("✅ Model retrained on filtered smoking data.")

# --- [6/6] Save ---
# حذف الملفات القديمة
files = ['diabetes_logreg_model.pkl', 'encoder_gender.pkl', 'encoder_smoking.pkl', 'scaler.pkl', 'features_order.pkl', 'X_test_scaled.pkl']
for f in files:
    if os.path.exists(f): os.remove(f)

joblib.dump(pipeline, 'diabetes_logreg_model.pkl')
joblib.dump(le_gender, 'encoder_gender.pkl')
joblib.dump(le_smoking, 'encoder_smoking.pkl')
joblib.dump(scaler, 'scaler.pkl')
joblib.dump(features_order, 'features_order.pkl')
joblib.dump(X_test, 'X_test_scaled.pkl')

print("\n💾 All files saved! Run app.py now.")