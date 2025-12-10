import joblib
import pandas as pd
import numpy as np
import shap
from flask import Flask, request, jsonify
from flask_cors import CORS
import os

app = Flask(__name__)
CORS(app)

# --- Load Resources ---
print("--- Loading resources... ---")
try:
    model = joblib.load('diabetes_logreg_model.pkl')
    le_gender = joblib.load('encoder_gender.pkl')
    le_smoking = joblib.load('encoder_smoking.pkl')
    scaler = joblib.load('scaler.pkl')
    features_order = joblib.load('features_order.pkl')
    X_test_scaled_df = joblib.load('X_test_scaled.pkl')
    
    logreg_model = model.named_steps['logreg']
    explainer = shap.Explainer(logreg_model, X_test_scaled_df)
    print("✅ Server Ready. Waiting for requests...")
except Exception as e:
    print(f"❌ Error loading files: {e}")
    exit()

@app.route('/predict', methods=['POST'])
def predict():
    try:
        data = request.json
        print("📥 New Request Received:", data)
        
        # --- 1. Server-Side Validation (التحقق من البيانات) ---
        age = float(data.get('age'))
        bmi = float(data.get('bmi'))
        hba1c = float(data.get('HbA1c_level'))
        glucose = float(data.get('blood_glucose_level'))

        # شروط التحقق المنطقية
        if not (1 <= age <= 120):
            return jsonify({'error': 'العمر يجب أن يكون بين 1 و 120 سنة.'}), 400
        if not (10 <= bmi <= 100):
            return jsonify({'error': 'قيمة مؤشر كتلة الجسم (BMI) غير منطقية.'}), 400
        if not (3 <= hba1c <= 20):
            return jsonify({'error': 'قيمة HbA1c غير منطقية. يجب أن تكون بين 3 و 20.'}), 400
        if not (40 <= glucose <= 600):
            return jsonify({'error': 'قيمة السكر غير منطقية. يجب أن تكون بين 40 و 600.'}), 400

        # --- 2. Data Prep ---
        input_data = {
            'gender': data.get('gender'),
            'age': age,
            'hypertension': int(data.get('hypertension')),
            'heart_disease': int(data.get('heart_disease')),
            'smoking_history': data.get('smoking_history'),
            'bmi': bmi,
            'HbA1c_level': hba1c,
            'blood_glucose_level': glucose
        }

        # Feature Engineering
        input_data['is_high_hba1c'] = int(hba1c >= 6.5)
        input_data['is_high_glucose'] = int(glucose >= 126)
        input_data['is_obese'] = int(bmi >= 30)

        # Encoding
        try: input_data['gender'] = le_gender.transform([input_data['gender']])[0]
        except: input_data['gender'] = 0
        try: input_data['smoking_history'] = le_smoking.transform([input_data['smoking_history']])[0]
        except: input_data['smoking_history'] = le_smoking.transform(['never'])[0]

        # Scale
        df_input = pd.DataFrame([input_data])[features_order]
        num_cols = ['age', 'bmi', 'HbA1c_level', 'blood_glucose_level']
        df_input[num_cols] = scaler.transform(df_input[num_cols])

        # Prediction
        probability = model.predict_proba(df_input)[0][1]
        
        # SHAP
        shap_vals = explainer(df_input)
        shap_data = dict(zip(features_order, shap_vals.values[0]))

        # --- 🚨 Medical Safety Logic 🚨 ---
        medical_override = False
        
        is_diabetic_range = (hba1c >= 6.5) or (glucose >= 126)
        
        if is_diabetic_range:
            medical_override = True
            print("⚠️ Medical Override: High Sugar Detected")
            probability = max(probability, 0.85) 

            if hba1c >= 5.7:
                shap_data['HbA1c_level'] = max(shap_data.get('HbA1c_level', 0), 0.5)
                shap_data['is_high_hba1c'] = max(shap_data.get('is_high_hba1c', 0), 0.3)
            
            if glucose >= 100:
                shap_data['blood_glucose_level'] = max(shap_data.get('blood_glucose_level', 0), 0.4)
                shap_data['is_high_glucose'] = max(shap_data.get('is_high_glucose', 0), 0.3)

        prediction = 1 if probability > 0.5 else 0

        return jsonify({
            'prediction': int(prediction),
            'risk_probability': probability,
            'shapData': shap_data,
            'medical_override': medical_override
        })

    except Exception as e:
        print(f"❌ Error: {e}")
        return jsonify({'error': str(e)}), 500

if __name__ == '__main__':
    app.run(debug=True, port=5000)