import { useCallback, useEffect, useState } from 'react';
import { TDSMobileAITProvider } from '@toss/tds-mobile-ait';
import { HashRouter, useLocation, useNavigate } from 'react-router-dom';
import { AppRoutes } from './routes';
import { ExitConfirmDialog } from './components/ExitConfirmDialog';
import { preloadInterstitial } from './services/ads';
import { refreshNationalBaseline } from './services/baseline';
import { getDeviceKey } from './services/deviceKey';
import { exitApp, subscribeBackEvent, subscribeHomeEvent } from './services/navigation';

function NavigationEvents({
  exitConfirmOpen,
  onRequestExit,
}: {
  exitConfirmOpen: boolean;
  onRequestExit: () => void;
}) {
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const unsubscribeBack = subscribeBackEvent(() => {
      if (exitConfirmOpen) return;
      if (location.pathname === '/') {
        onRequestExit();
        return;
      }
      if (['/share', '/distribution', '/league', '/job-change'].includes(location.pathname)) {
        navigate('/result?replay=0');
        return;
      }
      navigate('/');
    });
    const unsubscribeHome = subscribeHomeEvent(() => navigate('/'));
    return () => {
      unsubscribeBack();
      unsubscribeHome();
    };
  }, [exitConfirmOpen, location.pathname, navigate, onRequestExit]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname, location.search]);

  return null;
}

function AppShell() {
  const [exitOpen, setExitOpen] = useState(false);
  const onRequestExit = useCallback(() => setExitOpen(true), []);

  return (
    <>
      <NavigationEvents exitConfirmOpen={exitOpen} onRequestExit={onRequestExit} />
      <div className="app-frame">
        <AppRoutes />
      </div>
      <ExitConfirmDialog
        open={exitOpen}
        onStay={() => setExitOpen(false)}
        onLeave={() => {
          setExitOpen(false);
          void exitApp();
        }}
      />
    </>
  );
}

export default function App() {
  useEffect(() => {
    preloadInterstitial();
    void getDeviceKey();
    void refreshNationalBaseline();
  }, []);

  return (
    <TDSMobileAITProvider>
      <HashRouter>
        <AppShell />
      </HashRouter>
    </TDSMobileAITProvider>
  );
}
