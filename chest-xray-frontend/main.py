import torch
from fastapi import FastAPI, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
import uvicorn
from model import load_model
from predict import run_prediction
from gradcam import generate_gradcam

# Initialize FastAPI app
app = FastAPI(title="Chest X-ray Disease Detection")

# Enable CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:5174", "http://127.0.0.1:5173", "http://127.0.0.1:5174"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Load model and device at startup
device = torch.device('cuda' if torch.cuda.is_available() else 'cpu')
model = load_model()


@app.get("/health")
async def health():
    """Health check endpoint."""
    return {
        "status": "ok",
        "device": str(device)
    }


@app.post("/predict")
async def predict(file: UploadFile = File(...)):
    """
    Predict chest X-ray diseases and generate Grad-CAM visualization.
    
    Args:
        file: Image file upload
        
    Returns:
        dict: Predictions, Grad-CAM heatmap, and top finding
    """
    # Read image bytes
    image_bytes = await file.read()
    
    # Run prediction
    predictions = run_prediction(image_bytes, model, device)
    
    # Find class with highest prediction
    top_class = max(predictions, key=predictions.get)
    top_idx = list(predictions.keys()).index(top_class)
    
    # Generate Grad-CAM for top class
    gradcam = generate_gradcam(image_bytes, model, device, top_idx)
    
    return {
        "predictions": predictions,
        "gradcam": gradcam,
        "top_finding": top_class
    }


if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=8000)
