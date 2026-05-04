import React, { useRef, useEffect, useState, useCallback } from 'react';

const ShutterIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 12a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0Z" />
    </svg>
);

const CloseIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" {...props}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
    </svg>
);

const TorchOnIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 13.5l10.5-11.25L12 10.5h8.25L9.75 21.75 12 13.5H3.75Z" />
    </svg>
);

const ZoomIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}>
        <path strokeLinecap="round" strokeLinejoin="round" d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607ZM10.5 7.5v6m3-3h-6" />
    </svg>
);


// Fix: Add `zoom` and `torch` to MediaTrackCapabilities
// which are not in the default TS lib but are supported by browsers.
interface ExtendedMediaTrackCapabilities extends MediaTrackCapabilities {
  torch?: boolean;
  zoom?: {
    max: number;
    min: number;
    step: number;
  };
}

interface CameraViewProps {
  onCapture: (blob: Blob | null) => void;
  onClose: () => void;
}

export const CameraView: React.FC<CameraViewProps> = ({ onCapture, onClose }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const trackRef = useRef<MediaStreamTrack | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isCameraReady, setIsCameraReady] = useState(false);
  // Fix: Use extended capabilities interface for state
  const [capabilities, setCapabilities] = useState<ExtendedMediaTrackCapabilities | null>(null);
  const [isTorchOn, setIsTorchOn] = useState(false);
  const [zoom, setZoom] = useState(1);

  const cleanupCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
      trackRef.current = null;
    }
  }, []);

  const handleClose = useCallback(() => {
    cleanupCamera();
    onClose();
  }, [cleanupCamera, onClose]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') handleClose();
    };
    document.addEventListener('keydown', handleKeyDown);

    const startCamera = async () => {
      try {
        const constraints: MediaStreamConstraints = {
            video: { 
                facingMode: 'environment',
                // Request higher resolution for clearer images
                width: { ideal: 4096 },
                height: { ideal: 2160 },
            } 
        };
        const stream = await navigator.mediaDevices.getUserMedia(constraints);
        streamRef.current = stream;
        
        const track = stream.getVideoTracks()[0];
        trackRef.current = track;
        // Fix: Cast capabilities to extended type to access zoom/torch
        const caps = track.getCapabilities() as ExtendedMediaTrackCapabilities;
        setCapabilities(caps);
        
        if (caps.zoom) {
            setZoom(caps.zoom.min);
        }

        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.onloadedmetadata = () => setIsCameraReady(true);
        }
      } catch (err) {
        console.error("Camera access error:", err);
        setError("Could not access camera. Please enable permissions and ensure your device is not using the camera elsewhere.");
        setIsCameraReady(false);
      }
    };

    startCamera();

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      cleanupCamera();
    };
  }, [cleanupCamera, handleClose]);

  const handleCaptureClick = () => {
    if (!videoRef.current) return;
    const video = videoRef.current;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const context = canvas.getContext('2d');
    
    if (context) {
      context.drawImage(video, 0, 0, canvas.width, canvas.height);
      canvas.toBlob(blob => {
        onCapture(blob);
        cleanupCamera();
      }, 'image/jpeg', 0.95);
    }
  };

  const handleToggleTorch = useCallback(async () => {
    if (trackRef.current && capabilities?.torch) {
        try {
            await trackRef.current.applyConstraints({
                advanced: [{ torch: !isTorchOn }]
            });
            setIsTorchOn(!isTorchOn);
        } catch (err) {
            console.error('Failed to toggle torch:', err);
        }
    }
  }, [isTorchOn, capabilities]);

  const handleZoomChange = useCallback(async (event: React.ChangeEvent<HTMLInputElement>) => {
    if (trackRef.current && capabilities?.zoom) {
        const newZoom = parseFloat(event.target.value);
        try {
            await trackRef.current.applyConstraints({
                advanced: [{ zoom: newZoom }]
            });
            setZoom(newZoom);
        } catch (err) {
            console.error('Failed to set zoom:', err);
        }
    }
  }, [capabilities]);

  const showControls = isCameraReady && !error;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-90 flex flex-col items-center justify-center z-50 animate-fade-in" aria-modal="true" role="dialog">
      <button 
          onClick={handleClose} 
          className="absolute top-4 right-4 z-20 p-2 rounded-full bg-black/50 text-white hover:bg-black/75 transition-colors"
          aria-label="Close camera view"
      >
          <CloseIcon className="w-7 h-7" />
      </button>

      <div className="w-full h-full flex items-center justify-center p-4 relative">
        <video 
            ref={videoRef} 
            autoPlay 
            playsInline 
            className={`max-w-full max-h-full rounded-lg shadow-2xl transition-opacity duration-300 ${isCameraReady ? 'opacity-100' : 'opacity-0'}`}
            aria-label="Live camera feed"
        />
        {!isCameraReady && !error && (
            <div className="text-white text-lg font-medium">Starting camera...</div>
        )}
        {error && (
            <div className="max-w-md text-center bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg" role="alert">
                <strong className="font-bold">Camera Error:</strong>
                <span className="block sm:inline ml-1">{error}</span>
            </div>
        )}
      </div>

      <div className="absolute bottom-0 left-0 right-0 p-4 pb-8 flex flex-col items-center justify-center z-10">
        {/* Advanced Controls Bar */}
        {showControls && (capabilities?.torch || capabilities?.zoom) && (
            <div className="w-full max-w-sm bg-black/40 p-3 mb-6 rounded-full flex items-center justify-center space-x-4 backdrop-blur-sm">
                {capabilities?.torch && (
                    <button onClick={handleToggleTorch} className={`p-2 rounded-full transition-colors ${isTorchOn ? 'bg-yellow-400 text-black' : 'bg-white/20 text-white hover:bg-white/30'}`} aria-label="Toggle flash">
                        <TorchOnIcon className="w-6 h-6"/>
                    </button>
                )}
                {capabilities?.zoom && capabilities.zoom.max > capabilities.zoom.min && (
                    <div className="flex-1 flex items-center space-x-2">
                        <ZoomIcon className="w-6 h-6 text-white" />
                        <input
                            type="range"
                            min={capabilities.zoom.min}
                            max={capabilities.zoom.max}
                            step={capabilities.zoom.step}
                            value={zoom}
                            onChange={handleZoomChange}
                            className="w-full h-2 bg-white/20 rounded-lg appearance-none cursor-pointer accent-blue-500"
                            aria-label="Zoom control"
                        />
                    </div>
                )}
            </div>
        )}

        {/* Shutter Button */}
        <button 
            onClick={handleCaptureClick} 
            disabled={!isCameraReady || !!error}
            className="w-20 h-20 rounded-full bg-white ring-4 ring-white/50 disabled:bg-slate-400 disabled:ring-slate-400/50 disabled:cursor-not-allowed group transition-transform active:scale-90"
            aria-label="Capture photo"
        >
            <ShutterIcon className="w-12 h-12 text-blue-600 mx-auto group-disabled:text-white" />
        </button>
      </div>
    </div>
  );
};