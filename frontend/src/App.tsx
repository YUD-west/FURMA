import { useState, Suspense, lazy } from 'react';
import { MainLayout } from './layouts/MainLayout';
import { LandingPage } from './pages/public/LandingPage';

// Lazy-loaded routes for code splitting and instant initial bundle delivery
const CitizenPortal = lazy(() => import('./pages/citizen/CitizenPortal').then((m) => ({ default: m.CitizenPortal })));
const InstitutionPortal = lazy(() => import('./pages/institution/InstitutionPortal').then((m) => ({ default: m.InstitutionPortal })));
const TechnicianPortal = lazy(() => import('./pages/technician/TechnicianPortal').then((m) => ({ default: m.TechnicianPortal })));
const VerifierPortal = lazy(() => import('./pages/verifier/VerifierPortal').then((m) => ({ default: m.VerifierPortal })));
const FunderPortal = lazy(() => import('./pages/funder/FunderPortal').then((m) => ({ default: m.FunderPortal })));
const SettingsPortal = lazy(() => import('./pages/settings/SettingsPortal').then((m) => ({ default: m.SettingsPortal })));
const EthiopiaInteractiveMap = lazy(() => import('./components/EthiopiaMap/EthiopiaInteractiveMap').then((m) => ({ default: m.EthiopiaInteractiveMap })));

function PortalLoadingFallback() {
  return (
    <div className="wrap" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '320px' }}>
      <div style={{ textAlign: 'center' }}>
        <div
          style={{
            width: '32px',
            height: '32px',
            border: '2px solid var(--clay)',
            borderTopColor: 'var(--water)',
            borderRadius: '50%',
            animation: 'spin 0.8s linear infinite',
            margin: '0 auto 14px',
          }}
        />
        <p className="muted" style={{ fontSize: '.85rem' }}>Connecting to verification node...</p>
      </div>
    </div>
  );
}

export default function App() {
  const [currentView, setCurrentView] = useState<string>('public');

  const renderView = () => {
    switch (currentView) {
      case 'map':
        return (
          <Suspense fallback={<PortalLoadingFallback />}>
            <div className="wrap">
              <EthiopiaInteractiveMap height="clamp(380px, 60vh, 700px)" />
            </div>
          </Suspense>
        );
      case 'citizen':
        return (
          <Suspense fallback={<PortalLoadingFallback />}>
            <CitizenPortal />
          </Suspense>
        );
      case 'institution':
        return (
          <Suspense fallback={<PortalLoadingFallback />}>
            <InstitutionPortal />
          </Suspense>
        );
      case 'technician':
        return (
          <Suspense fallback={<PortalLoadingFallback />}>
            <TechnicianPortal />
          </Suspense>
        );
      case 'verifier':
        return (
          <Suspense fallback={<PortalLoadingFallback />}>
            <VerifierPortal />
          </Suspense>
        );
      case 'funder':
        return (
          <Suspense fallback={<PortalLoadingFallback />}>
            <FunderPortal />
          </Suspense>
        );
      case 'settings':
        return (
          <Suspense fallback={<PortalLoadingFallback />}>
            <SettingsPortal onNavigate={(view) => setCurrentView(view)} />
          </Suspense>
        );
      case 'public':
      default:
        return <LandingPage onNavigateToPortal={(role) => setCurrentView(role)} />;
    }
  };

  return (
    <MainLayout currentView={currentView} onSelectView={(view) => setCurrentView(view)}>
      {renderView()}
    </MainLayout>
  );
}
