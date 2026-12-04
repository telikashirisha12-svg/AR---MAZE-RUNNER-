import { ArrowLeft, Camera, Radio, Square, Wifi, WifiOff } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import type { Socket } from 'socket.io-client';
import { requestRearCameraStream, stopMediaStream } from '../services/arService';
import {
  createCameraSocket,
  DEFAULT_CAMERA_ROOM,
} from '../services/socketCameraService';

export function MobileCameraPage() {
  const [searchParams] = useSearchParams();
  const roomId = searchParams.get('room') || DEFAULT_CAMERA_ROOM;

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const socketRef = useRef<Socket | null>(null);
  const intervalRef = useRef<number | null>(null);

  const [streaming, setStreaming] = useState(false);
  const [socketConnected, setSocketConnected] = useState(false);
  const [framesSent, setFramesSent] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const stopStreaming = useCallback(() => {
    if (intervalRef.current !== null) {
      window.clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    stopMediaStream(streamRef.current);
    streamRef.current = null;
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    if (socketRef.current) {
      socketRef.current.disconnect();
      socketRef.current = null;
    }
    setStreaming(false);
    setSocketConnected(false);
  }, []);

  useEffect(() => {
    return () => {
      stopStreaming();
    };
  }, [stopStreaming]);

  const startStreaming = async () => {
    setError(null);
    setFramesSent(0);

    try {
      const stream = await requestRearCameraStream();
      streamRef.current = stream;

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }

      const socket = createCameraSocket();
      socketRef.current = socket;

      socket.on('connect', () => {
        setSocketConnected(true);
        socket.emit('join-room', { roomId, role: 'sender' });
      });

      socket.on('disconnect', () => {
        setSocketConnected(false);
      });

      socket.on('connect_error', () => {
        setError(
          'Could not reach the Socket.IO relay server. Make sure the relay server is running on your laptop.'
        );
      });

      const canvas = canvasRef.current ?? document.createElement('canvas');
      canvasRef.current = canvas;
      const ctx = canvas.getContext('2d');

      setStreaming(true);

      // Stream ~15 FPS JPEG frames to the laptop
      intervalRef.current = window.setInterval(() => {
        const video = videoRef.current;
        if (!video || !ctx || !socket.connected || video.videoWidth === 0) {
          return;
        }

        const targetW = 640;
        const targetH = Math.round((video.videoHeight / video.videoWidth) * targetW);
        canvas.width = targetW;
        canvas.height = targetH;
        ctx.drawImage(video, 0, 0, targetW, targetH);

        const frame = canvas.toDataURL('image/jpeg', 0.65);
        socket.emit('camera-frame', { roomId, frame });
        setFramesSent((prev) => prev + 1);
      }, 66);
    } catch (err) {
      stopStreaming();
      const msg =
        err instanceof DOMException && err.name === 'NotAllowedError'
          ? 'Camera permission was denied. Please allow camera access in your browser.'
          : 'Unable to access your rear camera.';
      setError(msg);
    }
  };

  return (
    <div className="mx-auto max-w-md space-y-5">
      <Link
        to="/"
        className="inline-flex items-center gap-2 text-sm font-bold text-[#6C757D] hover:text-[#343A40]"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Dashboard
      </Link>

      <div className="glass-panel rounded-[2rem] p-5 sm:p-6">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E8F1EA] text-[#5B8463]">
              <Radio className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-extrabold text-[#343A40]">
                Wireless Phone Camera
              </h1>
              <p className="text-xs text-[#6C757D]">Room: {roomId}</p>
            </div>
          </div>

          <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold ${
              socketConnected
                ? 'bg-[#E8F1EA] text-[#4C7353]'
                : 'bg-[#F8F7F2] text-[#6C757D]'
            }`}
          >
            {socketConnected ? (
              <>
                <Wifi className="h-3 w-3" />
                Live
              </>
            ) : (
              <>
                <WifiOff className="h-3 w-3" />
                Offline
              </>
            )}
          </span>
        </div>

        {/* Camera Preview */}
        <div className="relative mt-4 aspect-video overflow-hidden rounded-2xl bg-[#101923] ring-1 ring-[#24323B]/15 shadow-inner">
          <video
            ref={videoRef}
            playsInline
            muted
            autoPlay
            className={`h-full w-full object-cover ${streaming ? 'block' : 'hidden'}`}
          />
          {!streaming && (
            <div className="flex h-full flex-col items-center justify-center p-4 text-center">
              <Camera className="h-8 w-8 text-[#8BAE91]" />
              <p className="mt-2 text-xs font-medium text-[#6C757D]">
                Tap below to stream your rear camera wirelessly to your laptop.
              </p>
            </div>
          )}
        </div>

        {error && (
          <div className="mt-4 rounded-xl bg-[#FDF6E2] p-3 text-xs font-semibold text-[#8A6D1B] ring-1 ring-[#F2D58A]">
            {error}
          </div>
        )}

        {streaming && (
          <p className="mt-3 text-center text-xs font-semibold text-[#5B8463]">
            Streaming to laptop ({framesSent} frames sent)
          </p>
        )}

        <div className="mt-4">
          {!streaming ? (
            <button
              type="button"
              onClick={startStreaming}
              className="ui-button-primary flex min-h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-2xl py-3.5 text-sm font-extrabold"
            >
              <Camera className="h-4 w-4" />
              Start Wireless Camera
            </button>
          ) : (
            <button
              type="button"
              onClick={stopStreaming}
              className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-[#343A40] py-3.5 text-sm font-extrabold text-white"
            >
              <Square className="h-4 w-4 fill-current" />
              Stop Streaming
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
