# ChestAI — Chest X-ray Diagnostic Engine

> Detect abnormalities in chest X-rays using a DenseNet121 classifier trained on the NIH ChestX-ray14 dataset, served via a FastAPI backend with Grad-CAM explainability and a React frontend.

![Python](https://img.shields.io/badge/Python-3.10+-blue)
![PyTorch](https://img.shields.io/badge/PyTorch-DenseNet121-orange)
![FastAPI](https://img.shields.io/badge/FastAPI-0.100+-green)
![React](https://img.shields.io/badge/React-18-cyan)

---

## Overview

ChestAI is an end-to-end chest X-ray diagnostic system built around a DenseNet121 model trained on the **NIH ChestX-ray14** dataset. It classifies uploaded X-rays and surfaces a Grad-CAM heatmap so the prediction isn't a black box — you can see which regions of the scan drove the model's decision. The frontend uses a dark, clinical-style UI suited to a diagnostic tool.

*(Training was run on Kaggle GPU notebooks.)*

---

## Features

- **X-ray Upload & Classification** — upload a chest X-ray and get a prediction with confidence scores
- **Grad-CAM Heatmap** — visual explanation of which lung regions influenced the diagnosis
- **REST API** — FastAPI backend with interactive Swagger docs at `/docs`
- **Clinical UI** — dark-themed React frontend designed for a diagnostic-tool feel

---

## Tech Stack

**Backend**
- Python 3.10+
- FastAPI + Uvicorn
- PyTorch (DenseNet121)
- Grad-CAM for model explainability

**Frontend**
- React + Vite
- Custom dark clinical theme (CSS)

**ML / Training**
- Kaggle (GPU)
- Dataset: NIH ChestX-ray14

---

## Project Structure

```
chest-xray/
├── chest-xray-backend/     # FastAPI app, model inference, Grad-CAM
├── chest-xray-frontend/    # React/Vite UI
└── .gitignore
```

*(Expand this tree with actual file names once finalized — e.g. `main.py`, `predictor.py`, `gradcam.py`, `App.jsx` — mirroring the AI-Image-Forensics layout for consistency across your repos.)*

---

## Getting Started

### Prerequisites
- Python 3.10+
- Node.js 18+

### 1. Clone the repository
```
git clone https://github.com/Premaa13/chest-xray.git
cd chest-xray
```

### 2. Backend setup
```
cd chest-xray-backend
python -m venv venv
venv\Scripts\activate        # Windows
pip install -r requirements.txt
uvicorn main:app --reload
```
Backend runs at `http://127.0.0.1:8000` — API docs at `http://127.0.0.1:8000/docs`

### 3. Frontend setup
```
cd chest-xray-frontend
npm install
npm run dev
```
Frontend runs at `http://localhost:5173`

### 4. Add model weights
Place the trained DenseNet121 checkpoint in the backend's model directory (path depends on your `predictor.py` — update this section to match).

---

## Notes on Known Fixes

During development, a few issues were resolved that are worth documenting for anyone reading the code:
- Grad-CAM in-place ReLU crash — fixed by using non-in-place ReLU in the hook
- CORS mismatch between `localhost` and `127.0.0.1` — fixed by aligning frontend/backend origins
- A React closure bug affecting state updates

---

## Author

**Prema S** — built as an AI/ML portfolio project exploring medical image diagnostics and model explainability.

---

## License

MIT
