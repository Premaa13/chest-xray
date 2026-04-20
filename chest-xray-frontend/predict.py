import torch
import numpy as np
from model import CLASSES, load_model
from utils import preprocess_image


def run_prediction(image_bytes, model, device):
    """
    Run model inference on chest X-ray image bytes.
    
    Args:
        image_bytes: Raw image bytes
        model: PyTorch model in eval mode
        device: torch.device (cuda or cpu)
        
    Returns:
        dict: Dictionary with disease class names as keys and prediction scores as values
    """
    # Preprocess image
    tensor = preprocess_image(image_bytes)
    
    # Move to device
    tensor = tensor.to(device)
    
    # Run inference
    with torch.no_grad():
        output = model(tensor)
    
    # Convert to numpy
    predictions = output.cpu().numpy()[0]
    
    # Create result dictionary with rounded values
    result = {
        class_name: float(round(pred, 4))
        for class_name, pred in zip(CLASSES, predictions)
    }
    
    return result
