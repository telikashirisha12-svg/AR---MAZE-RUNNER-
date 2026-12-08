import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
  useParams,
} from 'react-router-dom';
import { Layout } from './components/Layout';
import { GameProvider } from './context/GameContext';
import { ArGamePage } from './pages/ArGamePage';
import { ArPrepPage } from './pages/ArPrepPage';
import { DashboardPage } from './pages/DashboardPage';
import { GameResultPage } from './pages/GameResultPage';
import { InstructionsPage } from './pages/InstructionsPage';
import { LeaderboardPage } from './pages/LeaderboardPage';
import { LevelDetailsPage } from './pages/LevelDetailsPage';
import { MobileCameraPage } from './pages/MobileCameraPage';
import { ProfilePage } from './pages/ProfilePage';

// Remount the game for each level so state from the previous maze never leaks
function ArSessionRoute() {
  const { levelId } = useParams<{ levelId: string }>();
  return <ArGamePage key={levelId} />;
}

// GitHub Pages serves the app under /<repo>/; Vite injects that as BASE_URL
const ROUTER_BASENAME = import.meta.env.BASE_URL.replace(/\/$/, '');

export function App() {
  return (
    <GameProvider>
      <BrowserRouter basename={ROUTER_BASENAME}>
        <Layout>
          <Routes>
            {/* Main requirement: Dashboard opens first */}
            <Route path="/" element={<DashboardPage />} />

            {/* Camera preparation & live AR game */}
            <Route path="/play" element={<ArPrepPage />} />
            <Route path="/play/:levelId" element={<ArPrepPage />} />
            <Route path="/ar-session/:levelId" element={<ArSessionRoute />} />
            <Route path="/mobile-camera" element={<MobileCameraPage />} />

            {/* Level details & Result */}
            <Route path="/levels/:levelId" element={<LevelDetailsPage />} />
            <Route path="/result" element={<GameResultPage />} />

            {/* Guide, Profile, Leaderboard */}
            <Route path="/how-to-play" element={<InstructionsPage />} />
            <Route path="/profile" element={<ProfilePage />} />
            <Route path="/leaderboard" element={<LeaderboardPage />} />

            {/* Fallback to Dashboard */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Layout>
      </BrowserRouter>
    </GameProvider>
  );
}

export default App;
