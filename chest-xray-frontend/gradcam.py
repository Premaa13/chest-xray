import torch
import torch.nn.functional as F
import numpy as np
import cv2
import base64
from PIL import Image
import io
from utils import preprocess_image


def generate_gradcam(image_bytes, model, device, class_idx):
    """
    Generate Grad-CAM heatmap for a specific class prediction.
    
    Args:
        image_bytes: Raw image bytes
        model: PyTorch model in eval mode
        device: torch.device (cuda or cpu)
        class_idx: Index of the class to visualize
        
    Returns:
        str: Base64 encoded JPEG image with Grad-CAM overlay
    """
    model.eval()
    tensor = preprocess_image(image_bytes).to(device)
    
    activations = {}
    gradients = {}

    def forward_hook(module, input, output):
        activations['value'] = output.detach()

    def backward_hook(module, grad_input, grad_output):
        gradients['value'] = grad_output[0].detach()

    # Hook into the last denseblock (not features directly)
    target_layer = model.features.denseblock4
    fh = target_layer.register_forward_hook(forward_hook)
    bh = target_layer.register_full_backward_hook(backward_hook)

    tensor = tensor.requires_grad_(True)
    output = model(tensor)
    
    model.zero_grad()
    score = output[0][class_idx]
    score.backward()

    fh.remove()
    bh.remove()

    grads = gradients['value'][0]        # (C, H, W)
    acts = activations['value'][0]       # (C, H, W)
    weights = grads.mean(dim=(1, 2))     # (C,)
    cam = (weights[:, None, None] * acts).sum(dim=0)
    cam = F.relu(cam)
    cam = cam.cpu().numpy()
    cam = cv2.resize(cam, (224, 224))
    cam = cam - cam.min()
    if cam.max() != 0:
        cam = cam / cam.max()
    cam = (cam * 255).astype(np.uint8)

    heatmap = cv2.applyColorMap(cam, cv2.COLORMAP_JET)

    # Get original image for overlay
    image = Image.open(io.BytesIO(image_bytes)).convert('RGB')
    image_cv = cv2.cvtColor(np.array(image), cv2.COLOR_RGB2BGR)
    image_cv = cv2.resize(image_cv, (224, 224))

    # Overlay heatmap on original image
    overlaid = cv2.addWeighted(image_cv, 0.6, heatmap, 0.4, 0)

    # Convert to JPEG and encode as base64
    _, buffer = cv2.imencode('.jpg', overlaid)
    jpg_base64 = base64.b64encode(buffer).decode('utf-8')

    return jpg_base64
