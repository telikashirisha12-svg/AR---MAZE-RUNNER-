# AR Maze Runner 🎮

An immersive 3D augmented reality maze puzzle game built with React, Three.js, and WebXR.

![AR Maze Runner](https://img.shields.io/badge/AR-WebXR-brightgreen)
![React](https://img.shields.io/badge/React-19-blue)
![Three.js](https://img.shields.io/badge/Three.js-0.173-orange)

## Features

- 🎯 **WebXR Integration** - True AR experience using device cameras
- 🎲 **Physics-Based Gameplay** - Tilt-controlled ball maze mechanics
- 📱 **Wireless Camera Mode** - Stream phone camera to laptop via Socket.IO
- 🏆 **Progressive Levels** - Multiple maze challenges with increasing difficulty
- 💾 **LocalStorage Persistence** - Save progress across sessions
- 🎨 **Modern UI** - Tailwind CSS with custom design system

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite
- **3D Engine**: Three.js
- **AR**: WebXR Device API
- **Styling**: Tailwind CSS v4
- **Real-time**: Socket.IO (camera streaming)
- **Backend**: Node.js (camera relay server)

## Quick Start

### Prerequisites
- Node.js 18+ 
- Modern browser with WebXR support (Chrome/Edge on Android)

### Installation

```bash
# Clone repository
git clone https://github.com/YOUR_USERNAME/ar-maze-runner.git
cd ar-maze-runner

# Install dependencies
npm install

# Start development server
npm run dev

# Start camera relay server (optional, for wireless mode)
npm run relay
```

### Access

- **Local**: http://localhost:5173
- **Network**: http://YOUR_LOCAL_IP:5173
- **Mobile Camera**: http://YOUR_LOCAL_IP:5173/mobile-camera

## Game Modes

### 1. Direct AR Mode
Use your phone's camera directly for AR gameplay.

### 2. Wireless Camera Mode
- Open `/mobile-camera` on phone to stream camera
- Open `/play?source=remote` on laptop to receive feed
- Play AR game on laptop with phone as wireless camera

## Building for Production

```bash
# Build web app
npm run build

# Preview production build
npm run preview
```

## Deployment Options

### Vercel (Recommended)
1. Push to GitHub
2. Import project in Vercel
3. Deploy automatically

### Netlify
1. Push to GitHub  
2. Connect repository in Netlify
3. Build command: `npm run build`
4. Publish directory: `dist`

### Docker
```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
RUN npm run build
EXPOSE 5173 3001
CMD ["node", "serve_dist.mjs"]
```

## Camera Permissions

For AR features to work:
- **HTTPS required** (use localhost or deploy with SSL)
- Allow camera access when prompted
- Use Chrome/Edge on Android for best compatibility

## Project Structure

```
ar-maze-runner/
├── src/
│   ├── components/      # React UI components
│   ├── pages/           # Route pages
│   ├── game/            # Three.js maze engine
│   ├── services/        # AR, storage, socket services
│   ├── types/           # TypeScript definitions
│   └── data/            # Level configurations
├── server/              # Socket.IO relay server
├── dist/                # Production build
└── public/              # Static assets
```

## Browser Support

| Browser | AR Support | Camera Streaming |
|---------|-----------|------------------|
| Chrome Android | ✅ WebXR | ✅ |
| Edge Android | ✅ WebXR | ✅ |
| Safari iOS | ⚠️ Limited | ✅ |
| Desktop Chrome | ❌ | ✅ (receiver) |

## License

MIT License - feel free to use this project for learning or commercial purposes.

## Contributing

Contributions welcome! Please open an issue or submit a PR.

## Credits

Built with ❤️ using React, Three.js, and WebXR APIs.
