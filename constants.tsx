
import React from 'react';

export const APP_CONFIG = {
  MODEL_NAME: 'gemini-3-flash-preview',
  SYSTEM_PROMPT: `You are an expert ANPR (Automatic Number Plate Recognition) system. 
  Analyze the provided image frame and identify ALL visible vehicle license plates. 
  
  For each plate found, extract:
  - plate: The alphanumeric text.
  - confidence: A value between 0 and 1.
  - vehicleType: Type of vehicle (Car, Truck, Motorcycle, etc).
  - box: [ymin, xmin, ymax, xmax] coordinates (0-1000 scale).
  
  Return a JSON object with a 'detections' array.
  If no plates are found, return {"detections": []}.
  Always respond in valid JSON format only.`
};

export const PYTHON_GUIDES = [
  {
    title: "Project Setup & Dependencies",
    language: "bash",
    code: `
# 1. Create virtual environment
python -m venv anpr_env
source anpr_env/bin/activate  # Windows: anpr_env\\Scripts\\activate

# 2. Install dependencies
pip install ultralytics easyocr opencv-python pandas torch torchvision
    `
  },
  {
    title: "YOLOv8 Plate Detection (Python)",
    language: "python",
    code: `
from ultralytics import YOLO
import cv2

# Load a pre-trained YOLOv8 model (or train your own)
model = YOLO('yolov8n.pt')  # Better: train on license-plate-dataset

def detect_plates(frame):
    results = model(frame)
    for result in results:
        boxes = result.boxes
        for box in boxes:
            # Classes are usually 0 (person), 2 (car), etc.
            # For ANPR, we assume a model trained specifically on plates
            x1, y1, x2, y2 = box.xyxy[0].tolist()
            conf = box.conf[0].item()
            return [int(x1), int(y1), int(x2), int(y2)], conf
    return None, 0
    `
  },
  {
    title: "EasyOCR Integration & CSV Logger",
    language: "python",
    code: `
import easyocr
import pandas as pd
from datetime import datetime

reader = easyocr.Reader(['en'])

def run_anpr(image_path):
    # Detection logic would go here...
    # crop = image[y1:y2, x1:x2]
    
    result = reader.readtext('plate_crop.jpg')
    if result:
        plate_text = result[0][1]
        conf = result[0][2]
        
        # Save to CSV
        log_data = {
            'Timestamp': [datetime.now().strftime("%Y-%m-%d %H:%M:%S")],
            'Plate': [plate_text],
            'Confidence': [conf]
        }
        df = pd.DataFrame(log_data)
        df.to_csv('detections.csv', mode='a', header=not os.path.exists('detections.csv'), index=False)
        return plate_text
    `
  }
];
