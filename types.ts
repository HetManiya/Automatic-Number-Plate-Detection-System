
export interface Detection {
  id: string;
  timestamp: string;
  plate: string;
  confidence: number;
  vehicleType?: string;
  imageUrl?: string;
  location?: [number, number, number, number]; // [y1, x1, y2, x2] for bounding box
}

export enum ViewMode {
  DASHBOARD = 'DASHBOARD',
  LIVE_FEED = 'LIVE_FEED',
  IMAGE_UPLOAD = 'IMAGE_UPLOAD',
  PYTHON_IMPLEMENTATION = 'PYTHON_IMPLEMENTATION',
  LOGS = 'LOGS'
}

export enum SystemStatus {
  IDLE = 'IDLE',
  SCANNING = 'SCANNING',
  PROCESSING = 'PROCESSING',
  ERROR = 'ERROR'
}

export interface Notification {
  id: string;
  message: string;
  type: 'success' | 'info' | 'error' | 'progress';
}

export interface PythonCodeSnippet {
  title: string;
  language: string;
  code: string;
}
