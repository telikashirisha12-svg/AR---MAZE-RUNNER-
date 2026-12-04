import { io, type Socket } from 'socket.io-client';

export const DEFAULT_CAMERA_ROOM = 'ar-maze-cam';

export function createCameraSocket(): Socket {
  return io({
    path: '/socket.io',
    // Start with HTTPS polling so self-signed local SSL works reliably on mobile,
    // then upgrade to WebSocket automatically when supported.
    transports: ['polling', 'websocket'],
  });
}
