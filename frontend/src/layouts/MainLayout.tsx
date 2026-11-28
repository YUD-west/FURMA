import React, { useState, useEffect } from 'react';
import { useTranslation, type Language } from '../i18n';
import { useTheme } from '../theme';
import { offlineQueue } from '../services/offlineQueue';

interface MainLayoutProps {
  currentView: string;
  onSelectView: (view: string) => void;
  children: React.ReactNode;
}

export function MainLayout({ currentView, onSelectView, children }: MainLayoutProps) {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [isOnline, setIsOnline] = useState(typeof navigator !== 'undefined' ? navigator.onLine : true);
  const [offlineCount, setOfflineCount] = useState(0);
  const { t, language, setLanguage, supportedLanguages, isRtl } = useTranslation();
  const { theme, resolvedTheme, toggleTheme } = useTheme();

  useEffect(() => {
    const unsubscribe = offlineQueue.subscribe((count, online) => {
      setOfflineCount(count);
      setIsOnline(online);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 40);
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const handleNav = (target: string) => {
    onSelectView(target);
    setMenuOpen(false);
  };

  return (
    <>
      <a className="skip" href="#main">
        {t.nav.skipToContent}
      </a>

      {/* Persistent App Header */}
      <header id="hd" className={`${scrolled ? 'sc' : ''} ${menuOpen ? 'op' : ''}`}>
        <div className="nv">
          <a
            className="logo"
            href="#top"
            aria-label="FURMA home"
            onClick={(e) => {
              e.preventDefault();
              handleNav('public');
            }}
          >
            FURMA
          </a>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            {/* Global Language Selector (Native Language Names) */}
            <div className="lang-picker" style={{ display: 'inline-flex', alignItems: 'center' }}>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value as Language)}
                aria-label={t.nav.selectLanguage}
                style={{
                  background: 'var(--basalt)',
                  color: 'var(--ivory)',
                  border: '1px solid var(--clay)',
                  borderRadius: '2px',
                  padding: '5px 8px',
                  fontSize: '.82rem',
                  cursor: 'pointer',
                  fontWeight: 500,
                }}
              >
                {supportedLanguages.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Global Theme Toggle Button */}
            <button
              type="button"
              className="btn"
              onClick={toggleTheme}
              title={t.nav.themeToggle}
              aria-label={t.nav.themeToggle}
              style={{
                padding: '5px 10px',
                fontSize: '.82rem',
                border: '1px solid var(--clay)',
                background: 'var(--basalt)',
                color: 'var(--ivory)',
                borderRadius: '2px',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                cursor: 'pointer',
              }}
            >
              <span>{resolvedTheme === 'dark' ? '🌙' : '☀️'}</span>
              <span className="hide-on-mobile" style={{ fontSize: '.74rem', color: 'var(--stone)' }}>
                {theme === 'system' ? t.settings.themeSystem : resolvedTheme === 'dark' ? t.settings.themeDark : t.settings.themeLight}
              </span>
            </button>

            <button
              id="nb"
              aria-expanded={menuOpen}
              aria-controls="nl"
              onClick={() => setMenuOpen(!menuOpen)}
            >
              {t.nav.menu}
            </button>
          </div>

          <nav id="nl" className={menuOpen ? 'open' : ''} aria-label="Primary">
            <a
              href="#landing"
              style={{ color: currentView === 'public' ? 'var(--ivory)' : undefined }}
              onClick={(e) => {
                e.preventDefault();
                handleNav('public');
              }}
            >
              {t.nav.overview}
            </a>
            <a
              href="#map"
              style={{ color: currentView === 'map' ? 'var(--water)' : undefined, fontWeight: currentView === 'map' ? 600 : undefined }}
              onClick={(e) => {
                e.preventDefault();
                handleNav('map');
              }}
            >
              {t.nav.nationalMap}
            </a>
            <a
              href="#citizen"
              style={{ color: currentView === 'citizen' ? 'var(--ivory)' : undefined }}
              onClick={(e) => {
                e.preventDefault();
                handleNav('citizen');
              }}
            >
              {t.nav.citizen}
            </a>
            <a
              href="#institution"
              style={{ color: currentView === 'institution' ? 'var(--ivory)' : undefined }}
              onClick={(e) => {
                e.preventDefault();
                handleNav('institution');
              }}
            >
              {t.nav.institution}
            </a>
            <a
              href="#technician"
              style={{ color: currentView === 'technician' ? 'var(--ivory)' : undefined }}
              onClick={(e) => {
                e.preventDefault();
                handleNav('technician');
              }}
            >
              {t.nav.technician}
            </a>
            <a
              href="#verifier"
              style={{ color: currentView === 'verifier' ? 'var(--water)' : undefined, fontWeight: currentView === 'verifier' ? 600 : undefined }}
              onClick={(e) => {
                e.preventDefault();
                handleNav('verifier');
              }}
            >
              {t.nav.verifier}
            </a>
            <a
              href="#funder"
              style={{ color: currentView === 'funder' ? 'var(--ivory)' : undefined }}
              onClick={(e) => {
                e.preventDefault();
                handleNav('funder');
              }}
            >
              {t.nav.funder}
            </a>
            <a
              href="#settings"
              style={{ color: currentView === 'settings' ? 'var(--water)' : undefined, fontWeight: currentView === 'settings' ? 600 : undefined }}
              onClick={(e) => {
                e.preventDefault();
                handleNav('settings');
              }}
            >
              ⚙️ {t.nav.settings}
            </a>

            {currentView !== 'public' ? (
              <button
                className="btn p"
                style={{ padding: '8px 16px', fontSize: '.85rem' }}
                onClick={() => handleNav('public')}
              >
                {isRtl ? '→ ' + t.nav.backToOverview.replace(/[←→]/g, '').trim() : t.nav.backToOverview}
              </button>
            ) : (
              <a
                className="btn p"
                href="#start"
                onClick={() => setMenuOpen(false)}
              >
                {t.nav.getStarted}
              </a>
            )}
          </nav>
        </div>
      </header>

      {/* Visible Offline & Background Synchronization Status Banner */}
      {(!isOnline || offlineCount > 0) && (
        <aside
          role="status"
          aria-live="polite"
          style={{
            position: 'sticky',
            top: '56px',
            zIndex: 40,
            background: !isOnline ? 'var(--ochre)' : 'var(--water)',
            color: '#1a1712',
            padding: '8px 16px',
            fontSize: '0.85rem',
            fontWeight: 600,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            boxShadow: '0 2px 8px rgba(0,0,0,0.25)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span>{!isOnline ? '📡' : '🔄'}</span>
            <span>
              {!isOnline
                ? `Offline Mode: Operating from local device cache (${offlineCount} action${offlineCount === 1 ? '' : 's'} queued)`
                : `Network restored: ${offlineCount} queued action${offlineCount === 1 ? '' : 's'} ready for synchronization`}
            </span>
          </div>
          {isOnline && offlineCount > 0 && (
            <button
              onClick={() => offlineQueue.syncQueue()}
              style={{
                background: '#1a1712',
                border: 'none',
                color: '#efe8d6',
                padding: '4px 12px',
                borderRadius: '2px',
                cursor: 'pointer',
                fontSize: '0.8rem',
                fontWeight: 600,
              }}
            >
              Sync Now
            </button>
          )}
        </aside>
      )}

      {/* Mobile Drawer Backdrop */}
      {menuOpen && (
        <div
          className="mobile-drawer-backdrop"
          onClick={() => setMenuOpen(false)}
          aria-hidden="true"
        />
      )}

      <main id="main">{children}</main>

      {/* Native Android Mobile Bottom Navigation Bar */}
      <nav className="mobile-bottom-bar" aria-label="Mobile Navigation">
        <button
          type="button"
          className={`mob-nav-item ${currentView === 'public' ? 'active' : ''}`}
          onClick={() => handleNav('public')}
          aria-label={t.nav.overview}
        >
          <span className="mob-nav-icon">🏛️</span>
          <span className="mob-nav-label">{t.nav.overview}</span>
        </button>

        <button
          type="button"
          className={`mob-nav-item ${currentView === 'map' ? 'active' : ''}`}
          onClick={() => handleNav('map')}
          aria-label={t.nav.nationalMap}
        >
          <span className="mob-nav-icon">🗺️</span>
          <span className="mob-nav-label">{t.nav.nationalMap}</span>
        </button>

        <button
          type="button"
          className={`mob-nav-item ${currentView === 'citizen' ? 'active' : ''}`}
          onClick={() => handleNav('citizen')}
          aria-label={t.nav.citizen}
        >
          <span className="mob-nav-icon">📢</span>
          <span className="mob-nav-label">{t.nav.citizen}</span>
        </button>

        <button
          type="button"
          className={`mob-nav-item ${currentView === 'settings' ? 'active' : ''}`}
          onClick={() => handleNav('settings')}
          aria-label={t.nav.settings}
        >
          <span className="mob-nav-icon">⚙️</span>
          <span className="mob-nav-label">{t.nav.settings}</span>
        </button>
      </nav>

      {/* Footer */}
      <footer id="about">
        <div className="fg">
          <div>
            <div className="logo" style={{ display: 'inline-block', marginBottom: '14px' }}>
              FURMA
            </div>
            <p>
              {t.footer.aboutText}
            </p>
          </div>
          <div>
            <h4>{t.footer.rolePortalsTitle}</h4>
            <a href="#citizen" onClick={(e) => { e.preventDefault(); handleNav('citizen'); }}>{t.footer.citizenReportingLink}</a>
            <a href="#institution" onClick={(e) => { e.preventDefault(); handleNav('institution'); }}>{t.footer.institutionDispatchLink}</a>
            <a href="#technician" onClick={(e) => { e.preventDefault(); handleNav('technician'); }}>{t.footer.technicianEvidenceLink}</a>
            <a href="#verifier" onClick={(e) => { e.preventDefault(); handleNav('verifier'); }}>{t.footer.independentVerificationLink}</a>
            <a href="#funder" onClick={(e) => { e.preventDefault(); handleNav('funder'); }}>{t.footer.funderEscrowLink}</a>
          </div>
          <div>
            <h4>{t.footer.platformTitle}</h4>
            <a href="#top" onClick={(e) => { e.preventDefault(); handleNav('public'); }}>{t.footer.homeOverviewLink}</a>
            <a href="#settings" onClick={(e) => { e.preventDefault(); handleNav('settings'); }}>⚙️ {t.footer.settingsLink}</a>
            <a href="mailto:hello@furma.example?subject=FURMA">{t.footer.contactTeamLink}</a>
            <a href="https://solana.com" target="_blank" rel="noreferrer">{t.footer.solanaNetworkLink}</a>
          </div>
        </div>
      </footer>
    </>
  );
}
