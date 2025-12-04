export interface Point {
  x: number;
  y: number;
}

export interface DrawStroke {
  points: Point[];
  color: string;
  width: number;
}

export interface ProcessedResult {
  rawText: string;
  markdown: string;
}

export enum DrawingTool {
  PEN = 'PEN',
  ERASER = 'ERASER'
}

export interface HandLandmarkerResult {
  landmarks: Point[][];
  worldLandmarks: Point[][];
}