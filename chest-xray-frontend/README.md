# ChestAI — Chest X-Ray Diagnostic Platform

A full-stack AI-powered chest X-ray disease detection system.

## Tech Stack
- Frontend: React + Vite
- Backend: FastAPI + PyTorch
- Model: DenseNet121 trained on NIH ChestX-ray14 dataset
- Mean AUC: 0.8252 across 14 disease classes

## Disease Classes
Atelectasis, Consolidation, Infiltration, Pneumothorax, Edema,
Emphysema, Fibrosis, Effusion, Pneumonia, Pleural_Thickening,
Cardiomegaly, Nodule, Mass, Hernia

## Running the Project

### Backend
cd chest-xray-backend
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
python main.py

### Frontend
cd chest-xray-frontend
npm install
npm run dev

## Features
- Upload chest X-ray and get instant predictions
- Grad-CAM heatmap visualization
- Confidence threshold slider
- Exportable clinical report
- 14-class multi-label classification

## Disclaimer
For research purposes only. Not a substitute for professional diagnosis.
