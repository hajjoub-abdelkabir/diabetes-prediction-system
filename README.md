# DIABETES_CLASSIFICATION: Hybrid AI Prediction System

## Overview
This project develops a robust and medically conscious web application for predicting diabetes risk. It utilizes a powerful machine learning model (Logistic Regression) combined with advanced Explainable AI (SHAP) and a Medical Safety Layer to ensure highly accurate and clinically logical predictions.

The system addresses the critical challenge of "illogical predictions" common in standard ML models by enforcing medical rules.

## Project Structure
The DIABETES_CLASSIFICATION directory contains the following components:

| File Name | Role | Description |
|-----------|------|-------------|
| `app.py` | Backend API | Flask application. Handles user requests, preprocessing, prediction, and SHAP explanation. Includes the critical Medical Safety Layer. |
| `train_model.py` | Training Script | Cleans data, performs Feature Engineering, trains the Logistic Regression model with class balancing, and saves all necessary artifacts (.pkl files). |
| `index.html` | Frontend | The main user interface for input and display, designed in Arabic (RTL). |
| `script.js` | Frontend Logic | Handles input validation, AJAX communication with app.py, and visualizes the prediction and SHAP explanation (risk factors). |
| `diabetes_prediction_dataset.csv` | Data | The dataset used for training the model. |
| `requirements.txt` | Dependencies | Lists all Python libraries required to run the project. |
| `*.pkl files` | Artifacts | Saved model, scalers, and encoders. |

## Key Features & ML Pipeline
The system is built on an end-to-end Machine Learning pipeline:

1. **Data Preprocessing**: Cleaning and filtering data (e.g., removing non-logical smoking categories).
2. **Feature Engineering**: Creating clinical features (`is_high_hba1c`, `is_obese`).
3. **Model Training**: Using Logistic Regression with `class_weight='balanced'` for high sensitivity (Recall).
4. **Explainable AI (SHAP)**: Providing individual factor attribution (what increased/decreased risk) for every prediction.
5. **Robust Validation**: Strict input validation in HTML, JavaScript, and Flask API.
6. **Hybrid AI (Medical Safety Layer)**: Crucial innovation. Forces the prediction to be high (e.g., >85%) if the input shows clinically conclusive signs (HbA1c ≥ 6.5 or Glucose ≥ 126), overriding potential statistical bias from the ML model.

## How to Run the Project Locally

### Prerequisites
You need Python (3.7+) installed.

### Step 1: Clone the Repository
```bash
git clone https://github.com/hajjoub-abdelkabir/DIABETES_CLASSIFICATION.git
cd DIABETES_CLASSIFICATION