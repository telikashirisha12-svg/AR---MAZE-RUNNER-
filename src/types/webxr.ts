/**
 * WebXR and Mobile Back-Camera Types for AR Maze Runner.
 */

export type ArSupportStatus =
  | 'checking'
  | 'webxr-supported'
  | 'camera-fallback'
  | 'permission-denied'
  | 'unsupported';

export interface ArCapabilityReport {
  webxrSupported: boolean;
  cameraSupported: boolean;
  status: ArSupportStatus;
  message: string;
}

export type ArGamePhase =
  | 'initializing'
  | 'placing'
  | 'ready'
  | 'playing'
  | 'paused'
  | 'completed'
  | 'error';

export type DirectionInput = {
  up: boolean;
  down: boolean;
  left: boolean;
  right: boolean;
};
