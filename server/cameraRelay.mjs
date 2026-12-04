import { createServer } from 'node:http';
import { Server } from 'socket.io';

const PORT = Number(process.env.RELAY_PORT ?? 3001);

const httpServer = createServer((_req, res) => {
  res.writeHead(200, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ status: 'ok', service: 'ar-maze-camera-relay' }));
});

const io = new Server(httpServer, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST'],
  },
  maxHttpBufferSize: 5e6,
});

// Track active phone camera senders per room
const roomSenders = new Map();

io.on('connection', (socket) => {
  socket.on('join-room', ({ roomId = 'ar-maze-cam', role }) => {
    socket.join(roomId);
    socket.data.roomId = roomId;
    socket.data.role = role;

    if (role === 'sender') {
      console.log(`[relay] Phone sender joined room "${roomId}" (${socket.id})`);
      roomSenders.set(roomId, socket.id);
      io.to(roomId).emit('camera-status', { connected: true });
    } else if (role === 'receiver') {
      const hasSender = roomSenders.has(roomId);
      console.log(`[relay] Laptop receiver joined room "${roomId}" (sender=${hasSender})`);
      socket.emit('camera-status', { connected: hasSender });
    }
  });

  // Relay compressed JPEG frames from phone to laptop
  socket.on('camera-frame', ({ roomId = 'ar-maze-cam', frame }) => {
    socket.to(roomId).emit('camera-frame', frame);
  });

  socket.on('disconnect', () => {
    const { roomId, role } = socket.data;
    if (role === 'sender' && roomId && roomSenders.get(roomId) === socket.id) {
      roomSenders.delete(roomId);
      io.to(roomId).emit('camera-status', { connected: false });
    }
  });
});

httpServer.listen(PORT, '0.0.0.0', () => {
  console.log(`Socket.IO camera relay listening on http://localhost:${PORT}`);
});
