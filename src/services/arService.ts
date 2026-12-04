import type { ArCapabilityReport } from '../types/webxr';

/**
 * Checks whether the current browser/device supports:
 * 1. WebXR 'immersive-ar' with hit-testing
 * 2. Standard rear-facing camera via MediaDevices.getUserMedia
 */
export async function checkArCapabilities(): Promise<ArCapabilityReport> {
  const cameraSupported = Boolean(
    typeof navigator !== 'undefined' &&
      navigator.mediaDevices &&
      typeof navigator.mediaDevices.getUserMedia === 'function'
  );

  let webxrSupported = false;

  if (typeof navigator !== 'undefined' && 'xr' in navigator && navigator.xr) {
    try {
      webxrSupported = await navigator.xr.isSessionSupported('immersive-ar');
    } catch {
      webxrSupported = false;
    }
  }

  if (webxrSupported) {
    return {
      webxrSupported: true,
      cameraSupported,
      status: 'webxr-supported',
      message:
        'WebXR immersive-ar is supported on this device. Point your rear camera at a flat surface to place the 3D maze.',
    };
  }

  if (cameraSupported) {
    return {
      webxrSupported: false,
      cameraSupported: true,
      status: 'camera-fallback',
      message:
        'WebXR immersive-ar is not supported in this browser. Live rear-camera AR mode will be used instead.',
    };
  }

  return {
    webxrSupported: false,
    cameraSupported: false,
    status: 'unsupported',
    message:
      'Neither WebXR nor camera access is available on this browser or device.',
  };
}

/**
 * Requests access to the mobile rear-facing camera ('environment').
 */
export async function requestRearCameraStream(): Promise<MediaStream> {
  if (!navigator.mediaDevices?.getUserMedia) {
    throw new Error('Camera API (getUserMedia) is not supported on this device.');
  }

  try {
    return await navigator.mediaDevices.getUserMedia({
      video: {
        facingMode: { ideal: 'environment' },
        width: { ideal: 1280 },
        height: { ideal: 720 },
      },
      audio: false,
    });
  } catch (err) {
    // Fallback to any available video device if 'environment' constraint fails
    if (err instanceof DOMException && err.name === 'OverconstrainedError') {
      return await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: false,
      });
    }
    throw err;
  }
}

export function stopMediaStream(stream: MediaStream | null): void {
  if (!stream) return;
  stream.getTracks().forEach((track) => track.stop());
}
