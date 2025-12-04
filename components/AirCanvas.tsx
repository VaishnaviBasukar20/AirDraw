import React, { useRef, useEffect, useState, useCallback } from 'react';
import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision';
import { analyzeDrawing } from '../services/geminiService';
import { PINCH_THRESHOLD, STROKE_WIDTH, THEME_COLORS, ERASER_WIDTH, SMOOTHING_FACTOR } from '../constants';
import { ProcessedResult, DrawingTool } from '../types';
import { Toolbar } from './Toolbar';
import { Camera, RefreshCw, Loader2, Hand, PenTool } from 'lucide-react';

interface AirCanvasProps {
  onProcessingStart: () => void;
  onProcessingComplete: (data: ProcessedResult) => void;
  onProcessingError: (error: string) => void;
}

export const AirCanvas: React.FC<AirCanvasProps> = ({ 
  onProcessingStart, 
  onProcessingComplete, 
  onProcessingError 
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawingCanvasRef = useRef<HTMLCanvasElement>(null);
  const [isModelLoading, setIsModelLoading] = useState(true);
  const [cameraPermission, setCameraPermission] = useState<boolean | null>(null);
  const [tool, setTool] = useState<DrawingTool>(DrawingTool.PEN);
  const [color, setColor] = useState(THEME_COLORS.primary);
  const [isPinching, setIsPinching] = useState(false);
  const [handDetected, setHandDetected] = useState(false);

  // Mutable state for the animation loop to avoid react re-renders
  const handLandmarkerRef = useRef<HandLandmarker | null>(null);
  const lastPointRef = useRef<{ x: number, y: number } | null>(null);
  const smoothedPointRef = useRef<{ x: number, y: number } | null>(null);
  const isDrawingRef = useRef(false);
  const requestRef = useRef<number | null>(null);

  useEffect(() => {
    let landmarker: HandLandmarker;

    const initHandLandmarker = async () => {
      try {
        const vision = await FilesetResolver.forVisionTasks(
          "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.0/wasm"
        );
        
        landmarker = await HandLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task",
            delegate: "GPU"
          },
          runningMode: "VIDEO",
          numHands: 1,
          minHandDetectionConfidence: 0.7,
          minHandPresenceConfidence: 0.7,
          minTrackingConfidence: 0.7
        });

        handLandmarkerRef.current = landmarker;
        setIsModelLoading(false);
        startCamera();
      } catch (error) {
        console.error("Error initializing MediaPipe:", error);
        setIsModelLoading(false);
      }
    };

    initHandLandmarker();

    return () => {
      if (landmarker) landmarker.close();
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
    };
  }, []);

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { 
          width: 1280, 
          height: 720,
          facingMode: 'user'
        } 
      });
      
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.addEventListener('loadeddata', predictWebcam);
        setCameraPermission(true);
      }
    } catch (err) {
      console.error("Camera error:", err);
      setCameraPermission(false);
    }
  };

  const predictWebcam = () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    const drawingCanvas = drawingCanvasRef.current;
    const landmarker = handLandmarkerRef.current;

    if (!video || !canvas || !drawingCanvas || !landmarker) return;

    // Match canvas size to video size
    if (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight) {
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      drawingCanvas.width = video.videoWidth;
      drawingCanvas.height = video.videoHeight;
    }

    const ctx = canvas.getContext('2d');
    const drawingCtx = drawingCanvas.getContext('2d');
    
    if (!ctx || !drawingCtx) return;

    // Draw video frame to background canvas (mirrored)
    ctx.save();
    ctx.scale(-1, 1);
    ctx.translate(-canvas.width, 0);
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    ctx.restore();

    let startTimeMs = performance.now();
    
    if (landmarker && video.currentTime > 0) {
      const results = landmarker.detectForVideo(video, startTimeMs);

      if (results.landmarks && results.landmarks.length > 0) {
        setHandDetected(true);
        const landmarks = results.landmarks[0];
        
        // Key points: 8 (Index Tip), 4 (Thumb Tip)
        const indexTip = landmarks[8];
        const thumbTip = landmarks[4];

        // Target coordinates (raw input)
        // Mirror X coordinate for drawing logic because we mirrored the canvas
        const targetX = (1 - indexTip.x) * canvas.width;
        const targetY = indexTip.y * canvas.height;

        // Apply Smoothing
        let x = targetX;
        let y = targetY;

        if (smoothedPointRef.current) {
           const dx = targetX - smoothedPointRef.current.x;
           const dy = targetY - smoothedPointRef.current.y;
           x = smoothedPointRef.current.x + dx * SMOOTHING_FACTOR;
           y = smoothedPointRef.current.y + dy * SMOOTHING_FACTOR;
        }
        
        smoothedPointRef.current = { x, y };

        // Calculate distance for pinch detection
        const distance = Math.sqrt(
          Math.pow(indexTip.x - thumbTip.x, 2) + 
          Math.pow(indexTip.y - thumbTip.y, 2)
        );

        const pinching = distance < PINCH_THRESHOLD;
        setIsPinching(pinching);

        // Drawing Logic
        if (pinching) {
          if (!isDrawingRef.current) {
            // Start of a stroke
            isDrawingRef.current = true;
            lastPointRef.current = { x, y };
          } else if (lastPointRef.current) {
            // Continue stroke
            drawingCtx.beginPath();
            drawingCtx.moveTo(lastPointRef.current.x, lastPointRef.current.y);
            
            // Use quadratic curve for smoother corners if needed, 
            // but for now simple lineTo with smoothed coordinates is a huge improvement.
            drawingCtx.lineTo(x, y);
            
            drawingCtx.lineCap = 'round';
            drawingCtx.lineJoin = 'round';
            
            if (tool === DrawingTool.ERASER) {
              drawingCtx.globalCompositeOperation = 'destination-out';
              drawingCtx.lineWidth = ERASER_WIDTH;
            } else {
              drawingCtx.globalCompositeOperation = 'source-over';
              drawingCtx.strokeStyle = color;
              drawingCtx.lineWidth = STROKE_WIDTH;
            }
            
            drawingCtx.stroke();
            lastPointRef.current = { x, y };
          }
        } else {
          isDrawingRef.current = false;
          lastPointRef.current = null;
          // Don't reset smoothedPointRef here to keep cursor stable between pinches
        }

        // Visual Feedback Cursor
        ctx.beginPath();
        ctx.arc(x, y, pinching ? 10 : 6, 0, 2 * Math.PI);
        ctx.fillStyle = pinching ? color : 'rgba(255, 255, 255, 0.5)';
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.fill();
        ctx.stroke();

      } else {
        setHandDetected(false);
        isDrawingRef.current = false;
        smoothedPointRef.current = null; // Reset smoothing so cursor snaps when hand returns
      }
    }

    // Combine drawings onto the main canvas for display (Drawing canvas is transparent layer)
    ctx.drawImage(drawingCanvas, 0, 0);

    requestRef.current = requestAnimationFrame(predictWebcam);
  };

  const handleClear = () => {
    const drawingCanvas = drawingCanvasRef.current;
    if (drawingCanvas) {
      const ctx = drawingCanvas.getContext('2d');
      ctx?.clearRect(0, 0, drawingCanvas.width, drawingCanvas.height);
    }
  };

  const handleCapture = async () => {
    const drawingCanvas = drawingCanvasRef.current;
    if (!drawingCanvas) return;

    onProcessingStart();

    // Create a temporary black canvas to composite the stroke on black background
    // This helps Gemini focus on the strokes, not the transparent background
    const tempCanvas = document.createElement('canvas');
    tempCanvas.width = drawingCanvas.width;
    tempCanvas.height = drawingCanvas.height;
    const tempCtx = tempCanvas.getContext('2d');
    
    if (tempCtx) {
      // Fill black
      tempCtx.fillStyle = '#000000';
      tempCtx.fillRect(0, 0, tempCanvas.width, tempCanvas.height);
      // Draw strokes
      tempCtx.drawImage(drawingCanvas, 0, 0);
      
      const imageBase64 = tempCanvas.toDataURL('image/png');
      
      try {
        const result = await analyzeDrawing(imageBase64);
        onProcessingComplete(result);
      } catch (error: any) {
        onProcessingError(error.message);
      }
    }
  };

  return (
    <div className="relative w-full h-full flex justify-center items-center bg-black overflow-hidden group">
      {/* Video is hidden, we render to canvas */}
      <video 
        ref={videoRef} 
        className="absolute top-0 left-0 w-full h-full object-cover opacity-0 pointer-events-none" 
        autoPlay 
        playsInline 
        muted 
      />

      {/* Main Display Canvas */}
      <canvas 
        ref={canvasRef}
        className="absolute top-0 left-0 w-full h-full object-cover"
      />

      {/* Off-screen Drawing Layer (preserved state) */}
      <canvas 
        ref={drawingCanvasRef}
        className="hidden" // We composite this manually
      />
      
      {/* UI Overlays */}
      <div className="absolute top-6 left-1/2 transform -translate-x-1/2 flex items-center gap-2 bg-black/40 backdrop-blur-md px-4 py-2 rounded-full border border-white/10 shadow-lg">
         <div className={`w-3 h-3 rounded-full ${handDetected ? 'bg-green-500' : 'bg-red-500 animate-pulse'}`} />
         <span className="text-xs font-medium text-white/80">
            {isModelLoading ? "Loading Model..." : handDetected ? (isPinching ? "Drawing..." : "Ready (Pinch to Draw)") : "Show Hand"}
         </span>
      </div>

      <div className="absolute bottom-8 left-1/2 transform -translate-x-1/2 w-auto max-w-[90%] z-10">
        <Toolbar 
          selectedTool={tool}
          onSelectTool={setTool}
          selectedColor={color}
          onSelectColor={setColor}
          onClear={handleClear}
          onProcess={handleCapture}
        />
      </div>

      {isModelLoading && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-900 z-50">
          <Loader2 className="w-12 h-12 text-sky-500 animate-spin mb-4" />
          <h2 className="text-xl font-semibold text-white">Initializing AirDraw Vision...</h2>
          <p className="text-slate-400 mt-2">Please allow camera access</p>
        </div>
      )}

      {cameraPermission === false && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-900 z-50 p-8 text-center">
          <Camera className="w-16 h-16 text-red-500 mb-6" />
          <h2 className="text-2xl font-bold text-white mb-2">Camera Access Required</h2>
          <p className="text-slate-400 max-w-md">AirDraw needs to see your hand gestures to work. Please enable camera permissions in your browser settings and reload.</p>
        </div>
      )}
    </div>
  );
};