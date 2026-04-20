import torch
import torch.nn as nn
from torchvision.models import densenet121, DenseNet121_Weights
import os

CLASSES = [
    'Atelectasis', 'Consolidation', 'Infiltration', 'Pneumothorax',
    'Edema', 'Emphysema', 'Fibrosis', 'Effusion', 'Pneumonia',
    'Pleural_Thickening', 'Cardiomegaly', 'Nodule', 'Mass', 'Hernia'
]


def load_model():
    """Load DenseNet121 model with custom classifier for chest X-ray disease detection."""
    device = torch.device('cuda' if torch.cuda.is_available() else 'cpu')
    
    # Load pretrained DenseNet121
    model = densenet121(weights=DenseNet121_Weights.IMAGENET1K_V1)
    
    # Replace classifier
    model.classifier = nn.Sequential(
        nn.Linear(1024, 14),
        nn.Sigmoid()
    )
    
    # Load model weights
    model_path = os.path.join(os.path.dirname(__file__), 'models', 'chest_xray_model.pth')
    if os.path.exists(model_path):
        model.load_state_dict(torch.load(model_path, map_location=device))
    
    # Move to device and set to eval mode
    model = model.to(device)
    model.eval()
    
    return model
