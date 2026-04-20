import torch
from PIL import Image
from io import BytesIO
from torchvision import transforms


def preprocess_image(image_bytes):
    """
    Preprocess image bytes for chest X-ray model inference.
    
    Args:
        image_bytes: Raw image bytes
        
    Returns:
        torch.Tensor: Preprocessed image tensor with batch dimension (1, 3, 224, 224)
    """
    # Open image from bytes
    image = Image.open(BytesIO(image_bytes))
    
    # Convert to RGB
    image = image.convert('RGB')
    
    # Define transforms
    transform = transforms.Compose([
        transforms.Resize((224, 224)),
        transforms.ToTensor(),
        transforms.Normalize(
            mean=[0.485, 0.456, 0.406],
            std=[0.229, 0.224, 0.225]
        )
    ])
    
    # Apply transforms
    tensor = transform(image)
    
    # Add batch dimension
    tensor = tensor.unsqueeze(0)
    
    return tensor
