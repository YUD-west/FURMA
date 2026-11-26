import { useState } from 'react';
import { useTranslation, type Language } from '../../i18n';
import { useTheme, type ThemeMode } from '../../theme';

interface SettingsPortalProps {
  onNavigate?: (view: string) => void;
}

export function SettingsPortal({ onNavigate }: SettingsPortalProps) {
  const { t, language, setLanguage, supportedLanguages, isRtl } = useTranslation();
  const { theme, resolvedTheme, setTheme } = useTheme();
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);

  const handleSelectTheme = (mode: ThemeMode) => {
    setTheme(mode);
    setFeedbackMessage(t.settings.themeChangedNotice);
    setTimeout(() => setFeedbackMessage(null), 3500);
  };

  const THEME_OPTIONS: Array<{
    mode: ThemeMode;
    title: string;
    desc: string;
    icon: string;
    swatchBg: string;
    swatchSurface: string;
    swatchText: string;
    swatchAccent: string;
  }> = [
    {
      mode: 'light',
      title: t.settings.themeLight,
      desc: t.settings.themeLightDesc,
      icon: '☀️',
      swatchBg: '#f7f4ec',
      swatchSurface: '#eae3d2',
      swatchText: '#1c1813',
      swatchAccent: '#226b5d',
    },
    {
      mode: 'dark',
      title: t.settings.themeDark,
      desc: t.settings.themeDarkDesc,
      icon: '🌙',
      swatchBg: '#1a1712',
      swatchSurface: '#2b251c',
      swatchText: '#efe8d6',
      swatchAccent: '#8db5ab',
    },
    {
      mode: 'system',
      title: t.settings.themeSystem,
      desc: t.settings.themeSystemDesc,
      icon: '⚙️',
      swatchBg: resolvedTheme === 'dark' ? '#1a1712' : '#f7f4ec',
      swatchSurface: resolvedTheme === 'dark' ? '#2b251c' : '#eae3d2',
      swatchText: resolvedTheme === 'dark' ? '#efe8d6' : '#1c1813',
      swatchAccent: resolvedTheme === 'dark' ? '#8db5ab' : '#226b5d',
    },
  ];

  return (
    <div className="wrap">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <h2>{t.settings.title}</h2>
          <p className="muted" style={{ marginTop: '10px' }}>
            {t.settings.subtitle}
          </p>
        </div>

        {onNavigate && (
          <button
            type="button"
            className="btn"
            style={{ fontSize: '.85rem', padding: '8px 16px' }}
            onClick={() => onNavigate('public')}
          >
            {isRtl ? '→ ' + t.nav.backToOverview.replace(/[←→]/g, '').trim() : t.nav.backToOverview}
          </button>
        )}
      </div>

      {feedbackMessage && (
        <div
          style={{
            marginTop: '20px',
            padding: '12px 18px',
            background: 'var(--badge-water-bg)',
            borderLeft: isRtl ? 'none' : '4px solid var(--water)',
            borderRight: isRtl ? '4px solid var(--water)' : 'none',
            color: 'var(--water)',
            borderRadius: '2px',
            fontSize: '.9rem',
            fontWeight: 500,
          }}
        >
          ✓ {feedbackMessage}
        </div>
      )}

      {/* SECTION 1: THEME SELECTOR (Light, Dark, System Default) */}
      <section style={{ marginTop: '36px' }}>
        <div style={{ marginBottom: '18px' }}>
          <h3 style={{ fontSize: '1.35rem', color: 'var(--ivory)' }}>
            {t.settings.themeSectionTitle}
          </h3>
          <p className="muted" style={{ fontSize: '.88rem', margin: '4px 0 0' }}>
            {t.settings.themeSectionDesc}
          </p>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '16px' }}>
          {THEME_OPTIONS.map((opt) => {
            const isSelected = theme === opt.mode;

            return (
              <div
                key={opt.mode}
                className="portal-card"
                onClick={() => handleSelectTheme(opt.mode)}
                style={{
                  background: 'var(--earth)',
                  border: `2px solid ${isSelected ? 'var(--water)' : 'var(--clay)'}`,
                  borderRadius: '4px',
                  padding: 'clamp(16px, 4vw, 24px)',
                  cursor: 'pointer',
                  position: 'relative',
                  transition: 'all 0.25s ease',
                  boxShadow: isSelected ? '0 6px 20px rgba(0,0,0,0.15)' : 'none',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                }}
              >
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <span style={{ fontSize: '1.6rem' }}>{opt.icon}</span>
                      <h4 style={{ margin: 0, fontSize: '1.15rem', color: 'var(--ivory)' }}>
                        {opt.title}
                      </h4>
                    </div>

                    {isSelected && (
                      <span
                        style={{
                          fontSize: '.72rem',
                          fontWeight: 700,
                          padding: '3px 8px',
                          borderRadius: '2px',
                          background: 'var(--water)',
                          color: 'var(--basalt)',
                          letterSpacing: '.05em',
                        }}
                      >
                        {t.settings.activeThemeBadge}
                      </span>
                    )}
                  </div>

                  <p className="muted" style={{ fontSize: '.88rem', lineHeight: 1.5, margin: '0 0 20px' }}>
                    {opt.desc}
                  </p>
                </div>

                {/* Visual Palette Swatch Preview */}
                <div
                  style={{
                    background: opt.swatchBg,
                    border: '1px solid rgba(166,157,137,0.3)',
                    borderRadius: '3px',
                    padding: '12px 14px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <div
                      style={{
                        width: '20px',
                        height: '20px',
                        borderRadius: '50%',
                        background: opt.swatchSurface,
                        border: `1.5px solid ${opt.swatchAccent}`,
                      }}
                    />
                    <span
                      style={{
                        fontSize: '.8rem',
                        fontWeight: 600,
                        color: opt.swatchText,
                        fontFamily: 'var(--serif)',
                      }}
                    >
                      FURMA
                    </span>
                  </div>

                  <span
                    style={{
                      fontSize: '.74rem',
                      fontWeight: 600,
                      color: opt.swatchAccent,
                    }}
                  >
                    ● {opt.mode === 'system' ? `${t.settings.currentlyActive}: ${resolvedTheme === 'dark' ? t.settings.themeDark : t.settings.themeLight}` : opt.title}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* SECTION 2: LANGUAGE & LOCALIZATION SELECTOR */}
      <section style={{ marginTop: '48px', paddingTop: '36px', borderTop: '1px solid var(--clay)' }}>
        <div style={{ marginBottom: '18px' }}>
          <h3 style={{ fontSize: '1.35rem', color: 'var(--ivory)' }}>
            {t.settings.languageSectionTitle}
          </h3>
          <p className="muted" style={{ fontSize: '.88rem', margin: '4px 0 0' }}>
            {t.settings.languageSectionDesc}
          </p>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(135px, 1fr))', gap: '12px' }}>
          {supportedLanguages.map((l) => {
            const isCurrent = language === l.code;

            return (
              <button
                key={l.code}
                type="button"
                className="btn"
                onClick={() => setLanguage(l.code as Language)}
                style={{
                  padding: '14px 18px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  background: isCurrent ? 'var(--clay)' : 'var(--earth)',
                  borderColor: isCurrent ? 'var(--water)' : 'var(--clay)',
                  color: isCurrent ? 'var(--water)' : 'var(--ivory)',
                  fontWeight: isCurrent ? 600 : 400,
                  fontSize: '.92rem',
                  borderRadius: '3px',
                }}
              >
                <span>{l.name}</span>
                {isCurrent && <span style={{ fontSize: '.8rem', color: 'var(--water)' }}>✓</span>}
              </button>
            );
          })}
        </div>
      </section>

      {/* SECTION 3: SYSTEM CONNECTIVITY & PERSISTENCE INFO */}
      <section style={{ marginTop: '48px', paddingTop: '36px', borderTop: '1px solid var(--clay)' }}>
        <h3 style={{ fontSize: '1.35rem', color: 'var(--ivory)', marginBottom: '14px' }}>
          {t.settings.systemInfoTitle}
        </h3>

        <div
          style={{
            background: 'var(--earth)',
            border: '1px solid var(--clay)',
            borderRadius: '4px',
            padding: '20px 24px',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            gap: '18px',
            fontSize: '.88rem',
          }}
        >
          <div>
            <div style={{ color: 'var(--stone)', fontSize: '.78rem', textTransform: 'uppercase' }}>
              {t.settings.versionLabel}
            </div>
            <div className="ltr-val" style={{ color: 'var(--ivory)', fontWeight: 600, marginTop: '4px' }}>
              v1.0.0 (Capacitor Android + React)
            </div>
          </div>

          <div>
            <div style={{ color: 'var(--stone)', fontSize: '.78rem', textTransform: 'uppercase' }}>
              {t.settings.networkLabel}
            </div>
            <div className="ltr-val" style={{ color: 'var(--water)', fontWeight: 600, marginTop: '4px' }}>
              Solana Devnet (11111111111111111111111111111111)
            </div>
          </div>

          <div>
            <div style={{ color: 'var(--stone)', fontSize: '.78rem', textTransform: 'uppercase' }}>
              {t.settings.storageLabel}
            </div>
            <div style={{ color: 'var(--ivory)', fontWeight: 600, marginTop: '4px' }}>
              {t.settings.storageActive}
            </div>
          </div>

          <div>
            <div style={{ color: 'var(--stone)', fontSize: '.78rem', textTransform: 'uppercase' }}>
              Direction & Theme
            </div>
            <div className="ltr-val" style={{ color: 'var(--ochre)', fontWeight: 600, marginTop: '4px' }}>
              {isRtl ? 'RTL' : 'LTR'} • {theme.toUpperCase()} ({resolvedTheme})
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
