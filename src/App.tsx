import { useEffect } from 'react';
import { TDSMobileAITProvider } from '@toss/tds-mobile-ait';
import { HashRouter, useLocation, useNavigate } from 'react-router-dom';
import { AppRoutes } from './routes';
import { preloadInterstitial } from './services/ads';
import { refreshNationalBaseline } from './services/baseline';
import { getDeviceKey } from './services/deviceKey';
import { closeView, graniteEvent } from '@apps-in-toss/web-framework';

function NavigationEvents() {
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    let unsubscribeBack: (() => void) | undefined;
    let unsubscribeHome: (() => void) | undefined;
    try {
      unsubscribeBack = graniteEvent.addEventListener('backEvent', {
        onEvent: () => {
          if (location.pathname === '/') {
            void closeView().catch(() => undefined);
            return;
          }
          if (['/share', '/distribution', '/league', '/job-change'].includes(location.pathname)) {
            navigate('/result?replay=0');
            return;
          }
          navigate('/');
        },
        onError: () => undefined,
      });
      unsubscribeHome = graniteEvent.addEventListener('homeEvent', {
        onEvent: () => navigate('/'),
        onError: () => undefined,
      });
    } catch {
      // 브라우저에서는 화면 안의 뒤로가기를 사용합니다.
    }
    return () => {
      unsubscribeBack?.();
      unsubscribeHome?.();
    };
  }, [location.pathname, navigate]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname, location.search]);

  return null;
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
        <NavigationEvents />
        <div className="app-frame">
          <AppRoutes />
        </div>
      </HashRouter>
    </TDSMobileAITProvider>
  );
}
