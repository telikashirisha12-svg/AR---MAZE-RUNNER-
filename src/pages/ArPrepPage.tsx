import {
  ArrowLeft,
  Camera,
  Check,
  CheckCircle2,
  Copy,
  Play,
  Radio,
  ShieldCheck,
  Smartphone,
  Wifi,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useGame } from '../context/GameContext';
import { getLevelById, LEVELS } from '../data/levels';
import { checkArCapabilities } from '../services/arService';
import {
  createCameraSocket,
  DEFAULT_CAMERA_ROOM,
} from '../services/socketCameraService';
import type { ArCapabilityReport } from '../types/webxr';

export function ArPrepPage() {
  const { levelId } = useParams<{ levelId?: string }>();
  const navigate = useNavigate();
  const { progress, nextUnlockedLevelId } = useGame();

  const initialId = levelId ? Number(levelId) : nextUnlockedLevelId;
  const initialUnlocked = progress.find(
    (p) => p.levelId === initialId && p.unlocked
  );

  const [selectedLevelId, setSelectedLevelId] = useState<number>(
    initialUnlocked ? initialId : nextUnlockedLevelId
  );
  const [cameraSource, setCameraSource] = useState<'local' | 'remote'>('local');
  const [remoteConnected, setRemoteConnected] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);

  const [capability, setCapability] = useState<ArCapabilityReport>({
    webxrSupported: false,
    cameraSupported: true,
    status: 'checking',
    message: 'Checking WebXR & camera compatibility...',
  });

  useEffect(() => {
    let active = true;
    checkArCapabilities().then((report) => {
      if (active) setCapability(report);
    });
    return () => {
      active = false;
    };
  }, []);

  // Listen for wireless phone camera connection via Socket.IO when remote mode is selected
  useEffect(() => {
    if (cameraSource !== 'remote') {
      setRemoteConnected(false);
      return;
    }

    const socket = createCameraSocket();
    socket.on('connect', () => {
      socket.emit('join-room', {
        roomId: DEFAULT_CAMERA_ROOM,
        role: 'receiver',
      });
    });
    socket.on('camera-status', ({ connected }: { connected: boolean }) => {
      setRemoteConnected(Boolean(connected));
    });
    socket.on('camera-frame', () => {
      setRemoteConnected(true);
    });

    return () => {
      socket.disconnect();
    };
  }, [cameraSource]);

  const selectedLevel = getLevelById(selectedLevelId) ?? LEVELS[0];
  const mobileSenderUrl = `${window.location.origin}/mobile-camera`;

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(mobileSenderUrl);
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 2000);
    } catch {
      // Ignore clipboard errors
    }
  };

  const handleStartAr = () => {
    if (cameraSource === 'remote') {
      navigate(`/ar-session/${selectedLevel.id}?source=remote`);
    } else {
      navigate(`/ar-session/${selectedLevel.id}`);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <Link
        to="/"
        className="inline-flex items-center gap-2 text-sm font-bold text-[#6C757D] transition-colors hover:text-[#343A40]"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Dashboard
      </Link>

      <div className="glass-panel rounded-[2rem] p-6 sm:p-8">
        {/* Header */}
        <div className="flex items-start gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#E8F1EA] text-[#5B8463]">
            <Camera className="h-7 w-7" />
          </div>
          <div>
            <span className="inline-block rounded-full bg-[#E8F1EA] px-3 py-0.5 text-xs font-bold text-[#4C7353]">
              AR Camera Setup
            </span>
            <h1 className="mt-1.5 text-2xl font-extrabold text-[#343A40]">
              Prepare Camera Access
            </h1>
            <p className="mt-1 text-sm text-[#6C757D]">
              Use this device&apos;s camera directly, or stream your mobile
              phone&apos;s rear camera wirelessly via Socket.IO.
            </p>
          </div>
        </div>

        {/* Camera Source Selector */}
        <div className="mt-6">
          <span className="block text-xs font-bold uppercase tracking-wider text-[#6C757D]">
            Camera Source
          </span>
          <div className="mt-2 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => setCameraSource('local')}
              className={`flex cursor-pointer items-center gap-3 rounded-2xl p-3.5 text-left ring-1 transition-all ${
                cameraSource === 'local'
                  ? 'bg-[#E8F1EA] ring-[#8BAE91]'
                  : 'bg-[#F8F7F2] ring-[#343A40]/10 hover:bg-white'
              }`}
            >
              <Camera className="h-5 w-5 shrink-0 text-[#5B8463]" />
              <div>
                <p className="text-sm font-bold text-[#343A40]">
                  Device Camera
                </p>
                <p className="text-[11px] text-[#6C757D]">
                  Built-in WebXR / Webcam
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setCameraSource('remote')}
              className={`flex cursor-pointer items-center gap-3 rounded-2xl p-3.5 text-left ring-1 transition-all ${
                cameraSource === 'remote'
                  ? 'bg-[#EBF4F9] ring-[#A9C9DC]'
                  : 'bg-[#F8F7F2] ring-[#343A40]/10 hover:bg-white'
              }`}
            >
              <Radio className="h-5 w-5 shrink-0 text-[#4A7C98]" />
              <div>
                <p className="text-sm font-bold text-[#343A40]">
                  Wireless Phone (Socket.IO)
                </p>
                <p className="text-[11px] text-[#6C757D]">
                  Stream mobile rear camera to PC
                </p>
              </div>
            </button>
          </div>
        </div>

        {/* Wireless Phone Pairing Box */}
        {cameraSource === 'remote' && (
          <div className="mt-4 space-y-3 rounded-2xl bg-[#EBF4F9]/70 p-4 ring-1 ring-[#A9C9DC]/60">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-extrabold uppercase tracking-wider text-[#3B6780]">
                Step 1: Open on Your Phone
              </span>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                  remoteConnected
                    ? 'bg-[#E8F1EA] text-[#4C7353]'
                    : 'bg-white text-[#6C757D]'
                }`}
              >
                <Wifi className="h-3 w-3" />
                {remoteConnected ? 'Phone Connected' : 'Waiting for phone...'}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <code className="flex-1 truncate rounded-xl bg-white px-3 py-2 text-xs font-semibold text-[#343A40] ring-1 ring-[#343A40]/10">
                {mobileSenderUrl}
              </code>
              <button
                type="button"
                onClick={handleCopyUrl}
                className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-white px-3 py-2 text-xs font-bold text-[#343A40] ring-1 ring-[#343A40]/10 hover:bg-[#E8F1EA]"
              >
                {copiedUrl ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[#5B8463]" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    Copy
                  </>
                )}
              </button>
            </div>
            <p className="text-[11px] text-[#3B6780]">
              Open that URL on your phone (via the HTTPS tunnel) and tap{' '}
              <strong>Start Wireless Camera</strong>, then tap{' '}
              <strong>Start AR</strong> below.
            </p>
          </div>
        )}

        {/* Checklist */}
        <div className="mt-5 space-y-3 rounded-2xl bg-[#F8F7F2] p-4 ring-1 ring-[#343A40]/6">
          <h2 className="text-xs font-extrabold uppercase tracking-wider text-[#6C757D]">
            Before You Start
          </h2>
          <ul className="space-y-2.5 text-sm text-[#343A40]">
            <li className="flex items-start gap-2.5">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#8BAE91]" />
              <span>
                <strong>Allow camera permission:</strong> Tap Allow when your
                browser asks for camera access.
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <Smartphone className="mt-0.5 h-4 w-4 shrink-0 text-[#A9C9DC]" />
              <span>
                <strong>Scan a flat surface:</strong> Point at a well-lit table
                or floor until the placement ring appears.
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#D1A943]" />
              <span>
                <strong>Privacy first:</strong> Video frames are never stored or
                recorded.
              </span>
            </li>
          </ul>
        </div>

        {/* Select Unlocked Level */}
        <div className="mt-5">
          <label
            htmlFor="ar-level-select"
            className="block text-xs font-bold uppercase tracking-wider text-[#6C757D]"
          >
            Selected Level
          </label>
          <select
            id="ar-level-select"
            value={selectedLevel.id}
            onChange={(e) => setSelectedLevelId(Number(e.target.value))}
            className="mt-2 w-full rounded-xl border border-[#343A40]/15 bg-white px-4 py-3 text-sm font-semibold text-[#343A40] focus:border-[#8BAE91] focus:outline-none focus:ring-2 focus:ring-[#8BAE91]/30"
          >
            {LEVELS.map((lvl) => {
              const lvlProg = progress.find((p) => p.levelId === lvl.id);
              const unlocked = lvlProg?.unlocked ?? false;
              return (
                <option key={lvl.id} value={lvl.id} disabled={!unlocked}>
                  {lvl.title} {unlocked ? '' : '(Locked)'}
                </option>
              );
            })}
          </select>
        </div>

        {/* Live Compatibility Status */}
        {cameraSource === 'local' && (
          <div
            className={`mt-5 rounded-2xl p-3.5 text-xs font-medium ring-1 ${
              capability.status === 'webxr-supported'
                ? 'bg-[#E8F1EA] text-[#4C7353] ring-[#8BAE91]/40'
                : capability.status === 'unsupported'
                  ? 'bg-[#FDF6E2] text-[#7A5E14] ring-[#F2D58A]'
                  : 'bg-[#EBF4F9] text-[#3B6780] ring-[#A9C9DC]/50'
            }`}
          >
            <strong>Device Check:</strong> {capability.message}
          </div>
        )}

        {/* Start AR Button */}
        <button
          type="button"
          onClick={handleStartAr}
          disabled={
            cameraSource === 'local' && capability.status === 'unsupported'
          }
          className="ui-button-primary mt-6 flex w-full cursor-pointer items-center justify-center gap-2.5 rounded-2xl px-6 py-4 font-display text-lg font-extrabold transition-all disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Play className="h-5 w-5 fill-current" />
          Start AR
        </button>
      </div>
    </div>
  );
}
