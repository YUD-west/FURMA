import React, { useState, useEffect } from 'react';

interface MainLayoutProps {
  currentView: string;
  onSelectView: (view: string) => void;
  children: React.ReactNode;
}

export function MainLayout({ currentView, onSelectView, children }: MainLayoutProps) {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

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
        Skip to content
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

          <button
            id="nb"
            aria-expanded={menuOpen}
            aria-controls="nl"
            onClick={() => setMenuOpen(!menuOpen)}
          >
            Menu
          </button>

          <nav id="nl" className={menuOpen ? 'open' : ''} aria-label="Primary">
            <a
              href="#landing"
              style={{ color: currentView === 'public' ? 'var(--ivory)' : undefined }}
              onClick={(e) => {
                e.preventDefault();
                handleNav('public');
              }}
            >
              Overview
            </a>
            <a
              href="#map"
              style={{ color: currentView === 'map' ? 'var(--water)' : undefined, fontWeight: currentView === 'map' ? 600 : undefined }}
              onClick={(e) => {
                e.preventDefault();
                handleNav('map');
              }}
            >
              National Map
            </a>
            <a
              href="#citizen"
              style={{ color: currentView === 'citizen' ? 'var(--ivory)' : undefined }}
              onClick={(e) => {
                e.preventDefault();
                handleNav('citizen');
              }}
            >
              Citizen
            </a>
            <a
              href="#institution"
              style={{ color: currentView === 'institution' ? 'var(--ivory)' : undefined }}
              onClick={(e) => {
                e.preventDefault();
                handleNav('institution');
              }}
            >
              Institution
            </a>
            <a
              href="#technician"
              style={{ color: currentView === 'technician' ? 'var(--ivory)' : undefined }}
              onClick={(e) => {
                e.preventDefault();
                handleNav('technician');
              }}
            >
              Technician
            </a>
            <a
              href="#verifier"
              style={{ color: currentView === 'verifier' ? 'var(--water)' : undefined, fontWeight: currentView === 'verifier' ? 600 : undefined }}
              onClick={(e) => {
                e.preventDefault();
                handleNav('verifier');
              }}
            >
              Independent Verifier
            </a>
            <a
              href="#funder"
              style={{ color: currentView === 'funder' ? 'var(--ivory)' : undefined }}
              onClick={(e) => {
                e.preventDefault();
                handleNav('funder');
              }}
            >
              Funder Escrow
            </a>

            {currentView !== 'public' ? (
              <button
                className="btn p"
                style={{ padding: '8px 16px', fontSize: '.85rem' }}
                onClick={() => handleNav('public')}
              >
                &larr; Back to Overview
              </button>
            ) : (
              <a
                className="btn p"
                href="#start"
                onClick={() => setMenuOpen(false)}
              >
                Get Started
              </a>
            )}
          </nav>
        </div>
      </header>

      <main id="main">{children}</main>

      {/* Footer */}
      <footer id="about">
        <div className="fg">
          <div>
            <div className="logo" style={{ display: 'inline-block', marginBottom: '14px' }}>
              FURMA
            </div>
            <p>
              A public infrastructure accountability platform, starting with community water in Ethiopia.
              A repair is complete only when someone independent has proven it.
            </p>
          </div>
          <div>
            <h4>Role Portals</h4>
            <a href="#citizen" onClick={(e) => { e.preventDefault(); handleNav('citizen'); }}>Citizen Reporting</a>
            <a href="#institution" onClick={(e) => { e.preventDefault(); handleNav('institution'); }}>Institution Dispatch</a>
            <a href="#technician" onClick={(e) => { e.preventDefault(); handleNav('technician'); }}>Technician Evidence</a>
            <a href="#verifier" onClick={(e) => { e.preventDefault(); handleNav('verifier'); }}>Independent Verification</a>
            <a href="#funder" onClick={(e) => { e.preventDefault(); handleNav('funder'); }}>Funder Escrow</a>
          </div>
          <div>
            <h4>Platform</h4>
            <a href="#top" onClick={(e) => { e.preventDefault(); handleNav('public'); }}>Home Overview</a>
            <a href="mailto:hello@furma.example?subject=FURMA">Contact Team</a>
            <a href="https://solana.com" target="_blank" rel="noreferrer">Solana Network</a>
          </div>
        </div>
      </footer>
    </>
  );
}
