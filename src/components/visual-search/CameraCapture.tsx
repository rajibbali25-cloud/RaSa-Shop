import React, { useRef, useState, useEffect } from 'react';
import { Camera, X, AlertCircle } from 'lucide-react';

interface CameraCaptureProps {
  onCapture: (file: File) => void;
  onCancel: () => void;
  language: 'en' | 'bn';
}

export const CameraCapture: React.FC<CameraCaptureProps> = ({
  onCapture,
  onCancel,
  language,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let activeStream: MediaStream | null = null;
    const startCamera = async () => {
      try {
        activeStream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment' },
          audio: false,
        });
        setStream(activeStream);
        if (videoRef.current) {
          videoRef.current.srcObject = activeStream;
        }
      } catch {
        setError(
          language === 'bn'
            ? 'ক্যামেরা অ্যাক্সেস করা যায়নি। অনুগ্রহ করে ব্রাউজার পারমিশন দিন।'
            : 'Unable to access camera. Please allow camera permissions or upload an image.'
        );
      }
    };

    startCamera();

    return () => {
      if (activeStream) {
        activeStream.getTracks().forEach((track) => track.stop());
      }
    };
  }, [language]);

  const handleTakeSnapshot = () => {
    if (!videoRef.current) return;
    const video = videoRef.current;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob(
      (blob) => {
        if (blob) {
          const file = new File([blob], `camera-capture-${Date.now()}.jpg`, {
            type: 'image/jpeg',
          });
          if (stream) {
            stream.getTracks().forEach((t) => t.stop());
          }
          onCapture(file);
        }
      },
      'image/jpeg',
      0.9
    );
  };

  return (
    <div className="rounded-2xl border border-slate-200 dark:border-neutral-800 bg-slate-950 dark:bg-black overflow-hidden">
      {error ? (
        <div className="p-6 text-center text-white space-y-3">
          <AlertCircle className="w-8 h-8 text-rose-400 dark:text-neutral-300 mx-auto" />
          <p className="text-xs text-slate-200 dark:text-neutral-300">{error}</p>
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 bg-white dark:bg-neutral-100 text-slate-900 dark:text-neutral-950 rounded-xl text-xs font-bold cursor-pointer"
          >
            {language === 'bn' ? 'ফিরে যান' : 'Back to Upload'}
          </button>
        </div>
      ) : (
        <div className="relative">
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            className="w-full max-h-64 object-cover"
          />
          <div className="p-3 bg-slate-900/90 dark:bg-neutral-900/95 dark:border-t dark:border-neutral-800 flex items-center justify-between">
            <button
              type="button"
              onClick={onCancel}
              className="px-3 py-1.5 rounded-xl bg-slate-800 dark:bg-neutral-800 text-slate-200 dark:text-neutral-200 border border-transparent dark:border-neutral-700 text-xs font-semibold flex items-center gap-1 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              <span>{language === 'bn' ? 'বাতিল' : 'Cancel'}</span>
            </button>
            <button
              type="button"
              onClick={handleTakeSnapshot}
              className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 dark:bg-neutral-100 dark:hover:bg-white text-white dark:text-neutral-950 text-xs font-bold flex items-center gap-1.5 shadow-md cursor-pointer"
            >
              <Camera className="w-4 h-4" />
              <span>{language === 'bn' ? 'ছবি তুলুন' : 'Capture Photo'}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
