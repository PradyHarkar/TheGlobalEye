"""
SageMaker inference script for GlobalEye YOLOv8 leak detection model.

Deployed as part of the SageMaker endpoint container.
SageMaker calls model_fn() once at startup, then predict_fn() per request.
"""
import io
import json
import os
import base64
import numpy as np
from PIL import Image


def model_fn(model_dir: str):
    """Load YOLOv8 model from the model directory."""
    from ultralytics import YOLO

    model_path = os.path.join(model_dir, "global-eye-leak-detector", "weights", "best.pt")
    if not os.path.exists(model_path):
        # Fallback: look for any .pt file
        for root, _, files in os.walk(model_dir):
            for f in files:
                if f.endswith(".pt"):
                    model_path = os.path.join(root, f)
                    break

    print(f"Loading model from: {model_path}")
    model = YOLO(model_path)
    model.conf = 0.25   # minimum confidence threshold
    model.iou = 0.45    # NMS IoU threshold
    return model


def input_fn(request_body: bytes, content_type: str):
    """Deserialize input — accepts raw image bytes (image/jpeg or image/png)."""
    if content_type in ("image/jpeg", "image/png", "image/tiff", "application/octet-stream"):
        return Image.open(io.BytesIO(request_body)).convert("RGB")
    if content_type == "application/json":
        body = json.loads(request_body)
        image_bytes = base64.b64decode(body["image"])
        return Image.open(io.BytesIO(image_bytes)).convert("RGB")
    raise ValueError(f"Unsupported content type: {content_type}")


def predict_fn(image: Image.Image, model):
    """Run YOLOv8 inference and return detection results."""
    results = model(np.array(image), verbose=False)

    CLASS_NAMES = [
        "leak_confirmed",
        "leak_suspected",
        "pipe_visible",
        "pipe_corroded",
        "crack_structural",
        "thermal_anomaly",
        "pooling_water",
    ]

    detections = []
    for result in results:
        boxes = result.boxes
        if boxes is None:
            continue
        for box in boxes:
            cls_idx = int(box.cls[0].item())
            conf = float(box.conf[0].item())
            x1, y1, x2, y2 = box.xyxy[0].tolist()
            detections.append({
                "class": CLASS_NAMES[cls_idx] if cls_idx < len(CLASS_NAMES) else f"class_{cls_idx}",
                "confidence": round(conf, 4),
                "bbox": [round(x1), round(y1), round(x2), round(y2)],
            })

    return {"detections": detections}


def output_fn(prediction: dict, accept: str) -> tuple:
    """Serialize output to JSON."""
    return json.dumps(prediction), "application/json"
