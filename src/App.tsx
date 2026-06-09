import { useState } from 'react';
import { LoginPage } from './07_pages/07_A_Login';
import { DashboardPage, SiteItem } from './07_pages/07_B_Dashboard/07_B_01_DashboardPage';
import { SiteSetupPage } from './07_pages/07_C_SiteSetup/07_C_01_SiteSetupPage';

const initialSites: SiteItem[] = [
  { id: 'site1', name: 'Logos', category: 'Corporate Campus', status: 'critical', load: '1,502 kWh', lat: 4.5, lng: -65.0, color: '#EF4444' },
  { id: 'site2', name: 'Brazilia', category: 'Industrial Park', status: 'optimal', load: '1,092 kWh', lat: -15.8, lng: -47.9, color: '#10B981' },
  { id: 'site3', name: 'Lima', category: 'Research Facility', status: 'optimal', load: '393 kWh', lat: -12.0, lng: -77.0, color: '#10B981' },
  { id: 'site4', name: 'San Francisco', category: 'Corporate Campus', status: 'warning', load: '850 kWh', lat: -0.2, lng: -78.5, color: '#F59E0B' },
];

function App() {
  const [currentView, setCurrentView] = useState<'login' | 'siteSetup' | 'dashboard'>('login');
  const [sites, setSites] = useState<SiteItem[]>(initialSites);

  const handleAddSite = (siteData: { name: string, lat: string, lng: string, category: string }) => {
    // Parse coordinate strings (e.g., "12.9234° N") to floats
    const parseCoord = (coord: string) => {
      const match = coord.match(/-?[\d.]+/);
      let val = match ? parseFloat(match[0]) : 0;
      if (coord.includes('S') || coord.includes('W')) {
        val = -val;
      }
      return val;
    };
    
    const newSite: SiteItem = {
      id: `site${Date.now()}`,
      name: siteData.name,
      category: siteData.category,
      status: 'active',
      load: '0 kWh',
      lat: parseCoord(siteData.lat),
      lng: parseCoord(siteData.lng),
      color: '#3B82F6', // Blue for new active sites
    };
    setSites(prev => [...prev, newSite]);
    setCurrentView('dashboard');
  };

  if (currentView === 'login') {
    return <LoginPage onLoginSuccess={() => setCurrentView('siteSetup')} />;
  }

  if (currentView === 'siteSetup') {
    return (
      <SiteSetupPage
        onComplete={handleAddSite}
        onBack={() => setCurrentView('dashboard')}
      />
    );
  }

  return (
    <DashboardPage
      onLogout={() => setCurrentView('login')}
      onAddSite={() => setCurrentView('siteSetup')}
      sitesList={sites}
    />
  );
}

export default App;
