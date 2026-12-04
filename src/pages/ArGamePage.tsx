import {
  AlertCircle,
  ArrowRight,
  Award,
  Camera,
  Check,
  Home,
  Move,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import type { Socket } from 'socket.io-client';
import * as THREE from 'three';
import { DirectionalControls } from '../components/DirectionalControls';
import { useGame } from '../context/GameContext';
import { getLevelById, LEVELS } from '../data/levels';
import {
  buildPlayableMaze,
  calculateLevelScore,
  createPlacementReticle,
  type PlayableMazeInstance,
} from '../game/mazeEngine';
import {
  checkArCapabilities,
  requestRearCameraStream,
  stopMediaStream,
} from '../services/arService';
import {
  createCameraSocket,
  DEFAULT_CAMERA_ROOM,
} from '../services/socketCameraService';
import { formatDuration } from '../services/storageService';
import type { ArGamePhase, DirectionInput } from '../types/webxr';

export function ArGamePage() {
  const { levelId } = useParams<{ levelId: string }>();
  const [searchParams] = useSearchParams();
  const useRemoteCamera = searchParams.get('source') === 'remote';
  const navigate = useNavigate();
  const { progress, recordLevelCompletion } = useGame();

  const parsedId = Number(levelId);
  const level = getLevelById(parsedId) ?? LEVELS[0];
  const levelProgress = progress.find((p) => p.levelId === level.id);

  // Refs for DOM, Three.js, WebXR, Socket.IO, and camera stream
  const overlayRef = useRef<HTMLDivElement | null>(null);
  const canvasHostRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const remoteImgRef = useRef<HTMLImageElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const xrSessionRef = useRef<XRSession | null>(null);
  const socketRef = useRef<Socket | null>(null);

  // Mutable refs for 60fps loop access without re-creating WebGL context
  const phaseRef = useRef<ArGamePhase>('initializing');
  const inputRef = useRef<DirectionInput>({
    up: false,
    down: false,
    left: false,
    right: false,
  });
  const mazeInstanceRef = useRef<PlayableMazeInstance | null>(null);
  const reticleRef = useRef<THREE.Group | null>(null);
  const elapsedRef = useRef<number>(0);
  const restartCountRef = useRef<number>(0);
  const arModeRef = useRef<'webxr' | 'camera-fallback' | 'remote-socket'>(
    'camera-fallback'
  );

  // React UI state
  const [phase, setPhase] = useState<ArGamePhase>('initializing');
  const [arMode, setArMode] = useState<
    'webxr' | 'camera-fallback' | 'remote-socket'
  >('camera-fallback');
  const [statusMessage, setStatusMessage] = useState<string>(
    'Checking WebXR and camera permissions...'
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [surfaceDetected, setSurfaceDetected] = useState<boolean>(false);
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);
  const [liveScore, setLiveScore] = useState<number>(level.maxScore);
  const [finalResult, setFinalResult] = useState<{
    score: number;
    timeSeconds: number;
  } | null>(null);

  const updatePhase = useCallback((next: ArGamePhase) => {
    phaseRef.current = next;
    setPhase(next);
  }, []);

  const cleanupSession = useCallback(async () => {
    if (xrSessionRef.current) {
      try {
        await xrSessionRef.current.end();
      } catch {
        // Session may already be ended
      }
      xrSessionRef.current = null;
    }
    stopMediaStream(streamRef.current);
    streamRef.current = null;
    if (socketRef.current) {
      socketRef.current.disconnect();
      socketRef.current = null;
    }
  }, []);

  // Initialize WebXR / Camera + Three.js scene
  const startArEngine = useCallback(async () => {
    if (!levelProgress?.unlocked) return;

    await cleanupSession();
    setErrorMessage(null);
    setFinalResult(null);
    setSurfaceDetected(false);
    elapsedRef.current = 0;
    restartCountRef.current = 0;
    setElapsedSeconds(0);
    setLiveScore(level.maxScore);
    updatePhase('initializing');

    if (!useRemoteCamera) {
      const capabilities = await checkArCapabilities();
      if (capabilities.status === 'unsupported') {
        setErrorMessage(capabilities.message);
        updatePhase('error');
        return;
      }
    }

    const host = canvasHostRef.current;
    if (!host) return;

    // Set up Three.js transparent WebGLRenderer so camera/WebXR feed shows behind
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      60,
      window.innerWidth / window.innerHeight,
      0.01,
      20
    );
    camera.position.set(0, 0.36, 0.42);
    camera.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.xr.enabled = true;

    host.innerHTML = '';
    host.appendChild(renderer.domElement);

    // Lighting & shadows
    const hemiLight = new THREE.HemisphereLight('#FFFFFF', '#D8E3DA', 1.15);
    scene.add(hemiLight);

    const dirLight = new THREE.DirectionalLight('#FFFDF7', 1.2);
    dirLight.position.set(1.2, 2.5, 1.5);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.set(1024, 1024);
    scene.add(dirLight);

    // Build playable 3D maze & placement reticle
    const mazeInstance = buildPlayableMaze(
      level.mazeLayout,
      0.048,
      level.movingObstacles,
      level.wallScale
    );
    mazeInstance.mazeGroup.visible = false;
    scene.add(mazeInstance.mazeGroup);
    mazeInstanceRef.current = mazeInstance;

    const reticle = createPlacementReticle();
    scene.add(reticle);
    reticleRef.current = reticle;

    let hitTestSource: XRHitTestSource | null = null;
    let referenceSpace: XRReferenceSpace | null = null;
    let usingWebXR = false;

    if (useRemoteCamera) {
      // 0. Wireless Mobile Camera Mode via Socket.IO
      arModeRef.current = 'remote-socket';
      setArMode('remote-socket');

      const socket = createCameraSocket();
      socketRef.current = socket;

      socket.on('connect', () => {
        socket.emit('join-room', {
          roomId: DEFAULT_CAMERA_ROOM,
          role: 'receiver',
        });
      });

      socket.on('camera-frame', (frame: string) => {
        if (remoteImgRef.current) {
          remoteImgRef.current.src = frame;
        }
      });

      socket.on('camera-status', ({ connected }: { connected: boolean }) => {
        setStatusMessage(
          connected
            ? 'Wireless phone camera connected! Point your phone at a flat surface and tap "Place Maze Here".'
            : 'Waiting for phone stream on /mobile-camera...'
        );
      });

      reticle.position.set(0, 0, 0);
      reticle.visible = true;
      setSurfaceDetected(true);
      setStatusMessage(
        'Wireless phone camera mode active. Open /mobile-camera on your phone if not streaming yet, then tap "Place Maze Here".'
      );
      updatePhase('placing');
    } else {
      const capabilities = await checkArCapabilities();

      // 1. Try real WebXR immersive-ar with hit-test
      if (capabilities.webxrSupported && navigator.xr) {
        try {
          const sessionInit: XRSessionInit = {
            requiredFeatures: ['hit-test'],
            optionalFeatures: ['dom-overlay', 'local-floor'],
            ...(overlayRef.current
              ? { domOverlay: { root: overlayRef.current } }
              : {}),
          };
          const xrSession = await navigator.xr.requestSession(
            'immersive-ar',
            sessionInit
          );
          xrSessionRef.current = xrSession;
          usingWebXR = true;
          arModeRef.current = 'webxr';
          setArMode('webxr');

          renderer.xr.setReferenceSpaceType('local');
          await renderer.xr.setSession(xrSession);

          referenceSpace = await xrSession.requestReferenceSpace('local');
          const viewerSpace = await xrSession.requestReferenceSpace('viewer');
          hitTestSource =
            (await xrSession.requestHitTestSource?.({ space: viewerSpace })) ??
            null;

          xrSession.addEventListener('end', () => {
            hitTestSource = null;
            xrSessionRef.current = null;
          });

          setStatusMessage(
            'Point your rear camera at a table or floor and move slowly to detect a surface.'
          );
          updatePhase('placing');
        } catch {
          usingWebXR = false;
        }
      }

      // 2. Fallback to live rear-facing camera stream if WebXR immersive-ar is unavailable
      if (!usingWebXR) {
        try {
          const stream = await requestRearCameraStream();
          streamRef.current = stream;
          if (videoRef.current) {
            videoRef.current.srcObject = stream;
            await videoRef.current.play();
          }
          arModeRef.current = 'camera-fallback';
          setArMode('camera-fallback');

          // Position tabletop reticle in front of camera for tap-to-place
          reticle.position.set(0, 0, 0);
          reticle.visible = true;
          setSurfaceDetected(true);
          setStatusMessage(
            'WebXR hit-test is unavailable on this browser. Point your camera at a flat surface and tap "Place Maze Here".'
          );
          updatePhase('placing');
        } catch (err) {
          const msg =
            err instanceof DOMException && err.name === 'NotAllowedError'
              ? 'Camera permission was denied. Please allow camera access in your browser settings and try again.'
              : 'Unable to access your device camera. Ensure another app is not using it and permissions are enabled.';
          setErrorMessage(msg);
          updatePhase('error');
          renderer.dispose();
          return;
        }
      }
    }

    // Resize listener for non-XR mode
    const handleResize = () => {
      if (renderer.xr.isPresenting) return;
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    };
    window.addEventListener('resize', handleResize);

    // Main render + physics loop (works identically for WebXR and camera-fallback)
    let lastTime = performance.now();
    let uiTimerAccumulator = 0;
    const camWorldQuat = new THREE.Quaternion();

    renderer.setAnimationLoop((_time: number, frame?: XRFrame) => {
      const now = performance.now();
      const dt = (now - lastTime) / 1000;
      lastTime = now;

      // WebXR Hit-Test surface detection during placement
      if (
        usingWebXR &&
        phaseRef.current === 'placing' &&
        frame &&
        hitTestSource &&
        referenceSpace
      ) {
        const hitResults = frame.getHitTestResults(hitTestSource);
        if (hitResults.length > 0) {
          const pose = hitResults[0].getPose(referenceSpace);
          if (pose) {
            reticle.visible = true;
            reticle.matrixAutoUpdate = false;
            reticle.matrix.fromArray(pose.transform.matrix);
            setSurfaceDetected(true);
          }
        } else {
          reticle.visible = false;
          setSurfaceDetected(false);
        }
      }

      // Gameplay physics & timer
      if (phaseRef.current === 'playing' && mazeInstanceRef.current) {
        elapsedRef.current += dt;
        uiTimerAccumulator += dt;

        if (uiTimerAccumulator >= 0.2) {
          uiTimerAccumulator = 0;
          const secs = Math.floor(elapsedRef.current);
          setElapsedSeconds(secs);
          setLiveScore(
            calculateLevelScore(level, secs, restartCountRef.current)
          );
        }

        const activeCam = renderer.xr.isPresenting
          ? renderer.xr.getCamera()
          : camera;
        activeCam.getWorldQuaternion(camWorldQuat);

        const reachedGoal = mazeInstanceRef.current.stepPhysics(
          dt,
          inputRef.current,
          camWorldQuat,
          elapsedRef.current
        );

        if (reachedGoal) {
          const finalTime = Math.max(1, Math.round(elapsedRef.current));
          const finalScore = calculateLevelScore(
            level,
            finalTime,
            restartCountRef.current
          );
          updatePhase('completed');
          setElapsedSeconds(finalTime);
          setLiveScore(finalScore);
          setFinalResult({ score: finalScore, timeSeconds: finalTime });

          recordLevelCompletion({
            levelId: level.id,
            score: finalScore,
            timeSeconds: finalTime,
            completed: true,
            isSimulated: false,
            playedAt: new Date().toISOString(),
          });
        }
      }

      renderer.render(scene, camera);
    });

    return () => {
      window.removeEventListener('resize', handleResize);
      renderer.setAnimationLoop(null);
      renderer.dispose();
    };
  }, [
    cleanupSession,
    level,
    levelProgress?.unlocked,
    recordLevelCompletion,
    updatePhase,
    useRemoteCamera,
  ]);

  useEffect(() => {
    let cancelled = false;
    let disposeScene: (() => void) | undefined;

    startArEngine().then((cleanup) => {
      if (cancelled) {
        cleanup?.();
        return;
      }
      disposeScene = cleanup;
    });

    return () => {
      cancelled = true;
      disposeScene?.();
      void cleanupSession();
    };
  }, [cleanupSession, startArEngine]);

  // Keyboard arrow / WASD support alongside touch buttons
  useEffect(() => {
    const mapKey = (key: string): keyof DirectionInput | null => {
      switch (key) {
        case 'ArrowUp':
        case 'w':
        case 'W':
          return 'up';
        case 'ArrowDown':
        case 's':
        case 'S':
          return 'down';
        case 'ArrowLeft':
        case 'a':
        case 'A':
          return 'left';
        case 'ArrowRight':
        case 'd':
        case 'D':
          return 'right';
        default:
          return null;
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const dir = mapKey(e.key);
      if (dir && phaseRef.current === 'playing') {
        e.preventDefault();
        inputRef.current[dir] = true;
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      const dir = mapKey(e.key);
      if (dir) inputRef.current[dir] = false;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  // Place maze at detected reticle position
  const handlePlaceMaze = () => {
    const maze = mazeInstanceRef.current;
    const reticle = reticleRef.current;
    if (!maze || !reticle || !surfaceDetected) return;

    if (arModeRef.current === 'webxr') {
      const pos = new THREE.Vector3();
      const quat = new THREE.Quaternion();
      const scale = new THREE.Vector3();
      reticle.matrix.decompose(pos, quat, scale);
      maze.mazeGroup.position.copy(pos);
      maze.mazeGroup.quaternion.copy(quat);
    } else {
      maze.mazeGroup.position.set(0, 0, 0);
      maze.mazeGroup.rotation.set(0, 0, 0);
    }

    maze.resetBall();
    maze.mazeGroup.visible = true;
    reticle.visible = false;
    updatePhase('ready');
  };

  const handleRepositionMaze = () => {
    const maze = mazeInstanceRef.current;
    const reticle = reticleRef.current;
    if (maze) maze.mazeGroup.visible = false;
    if (
      reticle &&
      (arModeRef.current === 'camera-fallback' ||
        arModeRef.current === 'remote-socket')
    ) {
      reticle.visible = true;
      setSurfaceDetected(true);
    }
    updatePhase('placing');
  };

  const handleStartGame = () => {
    elapsedRef.current = 0;
    restartCountRef.current = 0;
    setElapsedSeconds(0);
    setLiveScore(level.maxScore);
    mazeInstanceRef.current?.resetBall();
    updatePhase('playing');
  };

  const handleRestartGame = () => {
    restartCountRef.current += 1;
    elapsedRef.current = 0;
    setElapsedSeconds(0);
    setLiveScore(calculateLevelScore(level, 0, restartCountRef.current));
    mazeInstanceRef.current?.resetBall();
    updatePhase('playing');
  };

  const handleExitAr = async () => {
    await cleanupSession();
    navigate('/');
  };

  const handleDirectionChange = useCallback(
    (dir: keyof DirectionInput, pressed: boolean) => {
      inputRef.current[dir] = pressed;
    },
    []
  );

  // Guard: locked level cannot be played
  if (!levelProgress?.unlocked) {
    return (
      <div className="mx-auto max-w-xl rounded-3xl bg-white p-8 text-center shadow-sm ring-1 ring-[#343A40]/8">
        <h1 className="text-xl font-extrabold text-[#343A40]">
          Level {level.id} is Locked
        </h1>
        <p className="mt-2 text-sm text-[#6C757D]">
          Complete Level {level.id - 1} first before playing this maze.
        </p>
        <Link
          to="/"
          className="ui-button-primary mt-5 inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold"
        >
          Return to Dashboard
        </Link>
      </div>
    );
  }

  return (
    <div
      ref={overlayRef}
      className="fixed inset-0 z-50 overflow-hidden bg-[#101923]"
    >
      {/* Live Camera Video Background (used in camera-fallback mode) */}
      <video
        ref={videoRef}
        playsInline
        muted
        autoPlay
        className={`absolute inset-0 h-full w-full object-cover ${
          arMode === 'camera-fallback' && phase !== 'error'
            ? 'opacity-100'
            : 'opacity-0 pointer-events-none'
        }`}
      />

      {/* Wireless Mobile Camera Frame Background (used in remote-socket mode) */}
      <img
        ref={remoteImgRef}
        alt=""
        onLoad={(e) => {
          e.currentTarget.style.opacity = '1';
        }}
        className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-0 transition-opacity duration-200"
      />

      {/* Transparent Three.js WebGL / WebXR Canvas */}
      <div
        ref={canvasHostRef}
        onClick={() => {
          if (phase === 'placing' && surfaceDetected) {
            handlePlaceMaze();
          }
        }}
        className="absolute inset-0 h-full w-full"
      />

      {/* Top HUD Bar */}
      <div className="ar-safe-area-top pointer-events-none relative z-10 flex items-start justify-between gap-2 px-3 pb-3 sm:px-5 sm:pb-5">
        {/* Level, Timer, Score */}
        <div className="pointer-events-auto flex flex-wrap items-center gap-2">
          <div className="ar-hud-panel rounded-2xl px-3.5 py-2">
            <span className="block text-[10px] font-bold uppercase tracking-wider text-white/55">
              Level {level.id}
            </span>
            <span className="text-sm font-extrabold text-white">
              {level.name}
            </span>
          </div>

          <div className="ar-hud-panel rounded-2xl px-3.5 py-2">
            <span className="block text-[10px] font-bold uppercase tracking-wider text-white/55">
              Time
            </span>
            <span className="font-mono text-sm font-extrabold text-white">
              {formatDuration(elapsedSeconds)}
            </span>
          </div>

          <div className="ar-hud-panel rounded-2xl border-[#F2D58A]/35 px-3.5 py-2">
            <span className="block text-[10px] font-bold uppercase tracking-wider text-[#F2D58A]">
              Score
            </span>
            <span className="text-sm font-extrabold text-white">
              {liveScore} pts
            </span>
          </div>
        </div>

        {/* Pause, Restart, Exit Controls */}
        <div className="pointer-events-auto flex items-center gap-2">
          {(phase === 'playing' || phase === 'paused') && (
            <>
              <button
                type="button"
                onClick={() =>
                  updatePhase(phase === 'playing' ? 'paused' : 'playing')
                }
                aria-label={phase === 'playing' ? 'Pause Game' : 'Resume Game'}
                className="ar-hud-panel flex h-11 w-11 cursor-pointer items-center justify-center rounded-2xl hover:border-[#61DDB6]/50 hover:bg-[#61DDB6]/10"
              >
                {phase === 'playing' ? (
                  <Pause className="h-5 w-5" />
                ) : (
                  <Play className="h-5 w-5" />
                )}
              </button>

              <button
                type="button"
                onClick={handleRestartGame}
                aria-label="Restart Level"
                className="ar-hud-panel flex h-11 w-11 cursor-pointer items-center justify-center rounded-2xl hover:border-[#61DDB6]/50 hover:bg-[#61DDB6]/10"
              >
                <RotateCcw className="h-5 w-5" />
              </button>
            </>
          )}

          <button
            type="button"
            onClick={handleExitAr}
            aria-label="Exit AR"
            className="ar-hud-panel flex h-11 cursor-pointer items-center gap-1.5 rounded-2xl px-3.5 text-xs font-bold hover:border-[#F2D58A]/40 hover:text-[#FFE29A]"
          >
            <X className="h-4 w-4" />
            <span className="hidden sm:inline">Exit AR</span>
          </button>
        </div>
      </div>

      {/* Initializing Overlay */}
      {phase === 'initializing' && (
        <div className="pointer-events-auto absolute inset-0 z-20 flex items-center justify-center bg-[#08121B]/75 p-6 backdrop-blur-md">
          <div className="ar-overlay-card max-w-sm rounded-3xl p-6 text-center">
            <Camera className="mx-auto h-10 w-10 animate-pulse text-[#76E6C0]" />
            <h2 className="mt-3 text-lg font-extrabold text-white">
              Starting AR Session...
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-white/65">{statusMessage}</p>
          </div>
        </div>
      )}

      {/* Error / Permission Denied Overlay */}
      {phase === 'error' && (
        <div className="pointer-events-auto absolute inset-0 z-20 flex items-center justify-center bg-[#08121B]/85 p-6 backdrop-blur-sm">
          <div className="ar-overlay-card max-w-md rounded-3xl p-6 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F2D58A]/15 text-[#F2D58A]">
              <AlertCircle className="h-6 w-6" />
            </div>
            <h2 className="mt-3 text-xl font-extrabold text-white">
              Camera / AR Unavailable
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-white/65">
              {errorMessage}
            </p>
            <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
              <button
                type="button"
                onClick={startArEngine}
                className="ar-primary-action flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-2xl px-4 py-3 text-sm font-bold"
              >
                <RefreshCw className="h-4 w-4" />
                Retry Camera
              </button>
              <button
                type="button"
                onClick={handleExitAr}
                className="ar-hud-panel flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-2xl px-4 py-3 text-sm font-bold"
              >
                <Home className="h-4 w-4" />
                Dashboard
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Placement Instructions & Action */}
      {phase === 'placing' && (
        <div className="ar-safe-area-bottom pointer-events-none absolute inset-x-0 bottom-0 z-10 flex flex-col items-center gap-3 px-4">
          <div className="ar-hud-panel pointer-events-auto max-w-md rounded-2xl px-4 py-3 text-center">
            <p className="text-xs font-extrabold uppercase tracking-wider text-[#91EBCB]">
              {surfaceDetected ? 'Surface Ready' : 'Scanning Surface...'}
            </p>
            <p className="mt-0.5 text-xs font-medium text-white/75">
              {surfaceDetected
                ? 'Tap the screen or tap "Place Maze Here" to anchor the 3D maze.'
                : statusMessage}
            </p>
          </div>

          {surfaceDetected && (
            <button
              type="button"
              onClick={handlePlaceMaze}
              className="ar-primary-action pointer-events-auto flex cursor-pointer items-center gap-2 rounded-2xl px-6 py-3.5 font-display text-base font-extrabold"
            >
              <Check className="h-5 w-5" />
              Place Maze Here
            </button>
          )}
        </div>
      )}

      {/* Ready to Start (Reposition or Start Game) */}
      {phase === 'ready' && (
        <div className="ar-safe-area-bottom pointer-events-none absolute inset-x-0 bottom-0 z-10 flex flex-col items-center gap-3 px-4">
          <div className="ar-hud-panel pointer-events-auto max-w-md rounded-2xl px-4 py-3 text-center">
            <p className="text-xs font-bold text-white">
              Maze anchored! Reposition if needed, or tap Start Game.
            </p>
          </div>
          <div className="pointer-events-auto flex w-full max-w-sm gap-3">
            <button
              type="button"
              onClick={handleRepositionMaze}
              className="ar-hud-panel flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-2xl px-4 py-3.5 text-sm font-bold"
            >
              <Move className="h-4 w-4 text-[#A9C9DC]" />
              Reposition
            </button>
            <button
              type="button"
              onClick={handleStartGame}
              className="ar-primary-action flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-2xl px-4 py-3.5 font-display text-base font-extrabold"
            >
              <Play className="h-4 w-4 fill-current" />
              Start Game
            </button>
          </div>
        </div>
      )}

      {/* Active Gameplay Directional Controls */}
      {phase === 'playing' && (
        <div className="ar-safe-area-bottom pointer-events-none absolute inset-x-0 bottom-0 z-10 flex items-end justify-between px-4 pt-3 sm:px-8">
          <div className="ar-hud-panel hidden rounded-2xl px-3.5 py-2 text-xs font-semibold text-white/80 sm:block">
            Guide the blue ball to the golden crystal
          </div>
          <div className="pointer-events-auto mx-auto sm:mx-0">
            <DirectionalControls onDirectionChange={handleDirectionChange} />
          </div>
        </div>
      )}

      {/* Pause Overlay */}
      {phase === 'paused' && (
        <div className="pointer-events-auto absolute inset-0 z-20 flex items-center justify-center bg-[#08121B]/75 p-6 backdrop-blur-md">
          <div className="ar-overlay-card w-full max-w-sm rounded-3xl p-6 text-center">
            <h2 className="text-2xl font-extrabold text-white">
              Game Paused
            </h2>
            <p className="mt-1 text-xs font-medium text-white/60">
              {level.title} • {formatDuration(elapsedSeconds)}
            </p>

            <div className="mt-5 space-y-2.5">
              <button
                type="button"
                onClick={() => updatePhase('playing')}
                className="ar-primary-action flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl py-3.5 text-sm font-extrabold"
              >
                <Play className="h-4 w-4 fill-current" />
                Resume Game
              </button>
              <button
                type="button"
                onClick={handleRestartGame}
                className="ar-hud-panel flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl py-3 text-sm font-bold"
              >
                <RotateCcw className="h-4 w-4" />
                Restart Level
              </button>
              <button
                type="button"
                onClick={handleRepositionMaze}
                className="ar-hud-panel flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl py-3 text-sm font-bold"
              >
                <Move className="h-4 w-4" />
                Reposition Maze
              </button>
              <button
                type="button"
                onClick={handleExitAr}
                className="ar-hud-panel flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl py-3 text-sm font-bold text-[#FFE29A]"
              >
                <Home className="h-4 w-4" />
                Exit to Dashboard
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Level Completed / Winning Overlay */}
      {phase === 'completed' && finalResult && (
        <div className="pointer-events-auto absolute inset-0 z-20 flex items-center justify-center bg-[#08121B]/75 p-6 backdrop-blur-md">
          <div className="ar-overlay-card w-full max-w-sm rounded-3xl p-6 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#FDF6E2] text-[#D1A943]">
              <Award className="h-8 w-8" />
            </div>
            <h2 className="mt-3 text-2xl font-extrabold text-white">
              {level.id === LEVELS.length
                ? 'Campaign Complete!'
                : `Level ${level.id} Cleared!`}
            </h2>
            <p className="mt-1 text-xs font-medium text-[#91EBCB]">
              {level.id === LEVELS.length
                ? `You conquered all ${LEVELS.length} levels and the Final Challenge.`
                : level.id < LEVELS.length
                ? `Level ${level.id + 1} is now unlocked!`
                : `You completed all ${LEVELS.length} levels!`}
            </p>

            <div className="mt-5 grid grid-cols-2 gap-3">
              <div className="rounded-2xl border border-white/10 bg-white/[0.05] p-3">
                <span className="block text-[11px] font-semibold text-white/55">
                  Score
                </span>
                <span className="text-lg font-extrabold text-white">
                  {finalResult.score} pts
                </span>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/[0.05] p-3">
                <span className="block text-[11px] font-semibold text-white/55">
                  Time
                </span>
                <span className="text-lg font-extrabold text-white">
                  {formatDuration(finalResult.timeSeconds)}
                </span>
              </div>
            </div>

            <div className="mt-5 space-y-2.5">
              {level.id < LEVELS.length && (
                <button
                  type="button"
                  onClick={() => navigate(`/ar-session/${level.id + 1}`)}
                  className="ar-primary-action flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl py-3.5 text-sm font-extrabold"
                >
                  Next Level (Level {level.id + 1})
                  <ArrowRight className="h-4 w-4" />
                </button>
              )}
              <button
                type="button"
                onClick={handleRestartGame}
                className="ar-hud-panel flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl py-3 text-sm font-bold"
              >
                <RotateCcw className="h-4 w-4" />
                Replay Level
              </button>
              <button
                type="button"
                onClick={handleExitAr}
                className="ar-hud-panel flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl py-3 text-sm font-bold"
              >
                <Home className="h-4 w-4" />
                Exit to Dashboard
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
