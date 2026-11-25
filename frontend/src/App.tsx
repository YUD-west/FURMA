import { useState } from 'react';
import { MainLayout } from './layouts/MainLayout';
import { LandingPage } from './pages/public/LandingPage';
import { CitizenPortal } from './pages/citizen/CitizenPortal';
import { InstitutionPortal } from './pages/institution/InstitutionPortal';
import { TechnicianPortal } from './pages/technician/TechnicianPortal';
import { VerifierPortal } from './pages/verifier/VerifierPortal';
import { FunderPortal } from './pages/funder/FunderPortal';
import { SettingsPortal } from './pages/settings/SettingsPortal';
import { EthiopiaInteractiveMap } from './components/EthiopiaMap/EthiopiaInteractiveMap';

export default function App() {
  const [currentView, setCurrentView] = useState<string>('public');

  const renderView = () => {
    switch (currentView) {
      case 'map':
        return (
          <div className="wrap" style={{ paddingTop: '100px', paddingBottom: '60px' }}>
            <EthiopiaInteractiveMap height="700px" />
          </div>
        );
      case 'citizen':
        return <CitizenPortal />;
      case 'institution':
        return <InstitutionPortal />;
      case 'technician':
        return <TechnicianPortal />;
      case 'verifier':
        return <VerifierPortal />;
      case 'funder':
        return <FunderPortal />;
      case 'settings':
        return <SettingsPortal onNavigate={(view) => setCurrentView(view)} />;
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
