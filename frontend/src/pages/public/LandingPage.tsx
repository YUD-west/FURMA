import { useState, useEffect, useRef } from 'react';
import { useTranslation } from '../../i18n';
import { useTheme } from '../../theme';

interface RoleData {
  title: string;
  roleKey: string;
  desc: string;
  do: string;
  cant: string;
}

interface LandingPageProps {
  onNavigateToPortal: (role: string) => void;
}

export function LandingPage({ onNavigateToPortal }: LandingPageProps) {
  const { t, isRtl } = useTranslation();
  const { resolvedTheme } = useTheme();
  const [activeStep, setActiveStep] = useState(0);
  const [activeRole, setActiveRole] = useState(0);
  const [conditions, setConditions] = useState<boolean[]>([false, false, false]);
  const [barsAnimated, setBarsAnimated] = useState(false);

  const heroRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stepsContainerRef = useRef<HTMLOListElement>(null);
  const barsRef = useRef<HTMLDivElement>(null);

  const ROLES: RoleData[] = [
    {
      title: t.landing.roleCitizensTitle,
      roleKey: 'citizen',
      desc: t.landing.roleCitizensDesc,
      do: t.landing.roleCitizensDo,
      cant: t.landing.roleCitizensCant,
    },
    {
      title: t.landing.roleInstitutionsTitle,
      roleKey: 'institution',
      desc: t.landing.roleInstitutionsDesc,
      do: t.landing.roleInstitutionsDo,
      cant: t.landing.roleInstitutionsCant,
    },
    {
      title: t.landing.roleTechniciansTitle,
      roleKey: 'technician',
      desc: t.landing.roleTechniciansDesc,
      do: t.landing.roleTechniciansDo,
      cant: t.landing.roleTechniciansCant,
    },
    {
      title: t.landing.roleVerifiersTitle,
      roleKey: 'verifier',
      desc: t.landing.roleVerifiersDesc,
      do: t.landing.roleVerifiersDo,
      cant: t.landing.roleVerifiersCant,
    },
    {
      title: t.landing.roleFundersTitle,
      roleKey: 'funder',
      desc: t.landing.roleFundersDesc,
      do: t.landing.roleFundersDo,
      cant: t.landing.roleFundersCant,
    },
  ];

  const STEPS = [
    {
      step: isRtl ? 'الخطوة 1' : '1',
      title: t.landing.step1Title,
      desc: t.landing.step1Desc,
      isKey: false,
    },
    {
      step: isRtl ? 'الخطوة 2' : '2',
      title: t.landing.step2Title,
      desc: t.landing.step2Desc,
      isKey: false,
    },
    {
      step: isRtl ? 'الخطوة 3' : '3',
      title: t.landing.step3Title,
      desc: t.landing.step3Desc,
      isKey: false,
    },
    {
      step: isRtl ? 'الخطوة 4' : '4',
      title: t.landing.step4Title,
      desc: t.landing.step4Desc,
      isKey: false,
    },
    {
      step: isRtl ? 'الخطوة 5' : '5',
      title: t.landing.step5Title,
      desc: t.landing.step5Desc,
      isKey: false,
    },
    {
      step: isRtl ? 'الخطوة 6 — الحاسمة' : '6',
      title: t.landing.step6Title,
      desc: t.landing.step6Desc,
      isKey: true,
    },
    {
      step: isRtl ? 'الخطوة 7' : '7',
      title: t.landing.step7Title,
      desc: t.landing.step7Desc,
      isKey: true,
    },
  ];

  const CONDITIONS = [
    t.landing.cond1,
    t.landing.cond2,
    t.landing.cond3,
  ];

  const IMPACT_DATA = [
    { label: t.landing.funnelReported, value: 40, max: 40, type: '' },
    { label: t.landing.funnelAccepted, value: 31, max: 40, type: '' },
    { label: t.landing.funnelClaimed, value: 22, max: 40, type: 'cl' },
    { label: t.landing.funnelVerified, value: 15, max: 40, type: 'vf' },
  ];

  // Parallax pointer tracking
  useEffect(() => {
    const heroEl = heroRef.current;
    if (!heroEl) return;
    const rm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (rm) return;

    let r = 0;
    const handlePointerMove = (e: PointerEvent) => {
      if (r) return;
      r = requestAnimationFrame(() => {
        r = 0;
        const b = heroEl.getBoundingClientRect();
        heroEl.style.setProperty('--mx', (((e.clientX - b.left) / b.width) * 2 - 1).toFixed(3));
        heroEl.style.setProperty('--my', (((e.clientY - b.top) / b.height) * 2 - 1).toFixed(3));
      });
    };
    const handlePointerLeave = () => {
      heroEl.style.setProperty('--mx', '0');
      heroEl.style.setProperty('--my', '0');
    };

    heroEl.addEventListener('pointermove', handlePointerMove);
    heroEl.addEventListener('pointerleave', handlePointerLeave);
    return () => {
      heroEl.removeEventListener('pointermove', handlePointerMove);
      heroEl.removeEventListener('pointerleave', handlePointerLeave);
    };
  }, []);

  // Canvas particle system
  useEffect(() => {
    const cv = canvasRef.current;
    const heroEl = heroRef.current;
    if (!cv || !heroEl) return;

    const rm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (rm || (navigator.hardwareConcurrency || 4) < 4) return;

    const ctx = cv.getContext('2d');
    if (!ctx) return;

    let W = (cv.width = cv.offsetWidth);
    let H = (cv.height = cv.offsetHeight);
    const handleResize = () => {
      if (!cv) return;
      W = cv.width = cv.offsetWidth;
      H = cv.height = cv.offsetHeight;
    };
    window.addEventListener('resize', handleResize);

    const particles: { x: number; y: number; s: number; v: number }[] = [];
    for (let i = 0; i < 34; i++) {
      particles.push({
        x: Math.random(),
        y: Math.random(),
        s: 0.5 + Math.random() * 1.6,
        v: 0.00005 + Math.random() * 0.00012,
      });
    }

    let isIntersecting = false;
    let animId = 0;
    const frame = () => {
      if (!isIntersecting) return;
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = resolvedTheme === 'light' ? 'rgba(94, 84, 68, 0.28)' : 'rgba(239, 232, 214, 0.35)';
      for (const p of particles) {
        p.y -= p.v * 16;
        p.x += Math.sin(p.y * 9) * 0.0004;
        if (p.y < 0) p.y = 1;
        ctx.beginPath();
        ctx.arc(p.x * W, p.y * H, p.s, 0, Math.PI * 2);
        ctx.fill();
      }
      animId = requestAnimationFrame(frame);
    };

    const obs = new IntersectionObserver(([entry]) => {
      isIntersecting = entry.isIntersecting;
      if (isIntersecting) frame();
    });
    obs.observe(heroEl);

    return () => {
      cancelAnimationFrame(animId);
      obs.disconnect();
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  // Proof of Restoration scroll-spy
  useEffect(() => {
    const container = stepsContainerRef.current;
    if (!container) return;

    const listItems = Array.from(container.querySelectorAll('li'));
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const index = listItems.indexOf(entry.target as HTMLLIElement);
            if (index !== -1) setActiveStep(index);
          }
        });
      },
      { rootMargin: '-42% 0px -42% 0px' }
    );

    listItems.forEach((li) => observer.observe(li));
    return () => observer.disconnect();
  }, []);

  // Impact bars animate on viewport entry
  useEffect(() => {
    const el = barsRef.current;
    if (!el) return;
    const rm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (rm) {
      setBarsAnimated(true);
      return;
    }

    const obs = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setBarsAnimated(true);
          obs.disconnect();
        }
      },
      { threshold: 0.3 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  const toggleCondition = (index: number) => {
    setConditions((prev) => {
      const next = [...prev];
      next[index] = !next[index];
      return next;
    });
  };

  const metConditionsCount = conditions.filter(Boolean).length;
  const allConditionsMet = metConditionsCount === CONDITIONS.length;

  const getStepStatus = () => {
    if (activeStep < 5) {
      return {
        title: t.landing.statusClaimedTitle,
        desc: t.landing.statusClaimedDesc,
        isVerified: false,
      };
    } else if (activeStep === 5) {
      return {
        title: t.landing.statusVerificationTitle,
        desc: t.landing.statusVerificationDesc,
        isVerified: true,
      };
    } else {
      return {
        title: t.landing.statusResolvedTitle,
        desc: t.landing.statusResolvedDesc,
        isVerified: true,
      };
    }
  };

  const status = getStepStatus();

  return (
    <>
      {/* Hero Section */}
      <section ref={heroRef} className="hero" id="top" aria-label="FURMA introduction">
        <video
          id="bgv"
          muted
          loop
          playsInline
          preload="metadata"
          poster="/assets/video/hero.jpg"
          aria-hidden="true"
          tabIndex={-1}
          autoPlay
        >
          <source src="/assets/video/hero.mp4" type="video/mp4" />
        </video>
        <canvas ref={canvasRef} id="pt" aria-hidden="true" />
        <div className="hc">
          <div>
            <h1>{t.landing.heroTitle}</h1>
            <p>{t.landing.heroSubtitle}</p>
            <div className="ac">
              <a className="btn p" href="#problem">
                {t.landing.explorePlatform}
              </a>
              <a className="btn" href="#how">
                {t.landing.howItWorks}
              </a>
              <button
                className="btn"
                style={{ borderColor: 'var(--water)', color: 'var(--water)' }}
                onClick={() => onNavigateToPortal('citizen')}
              >
                {t.landing.launchPortals}
              </button>
            </div>
          </div>
          <div className="drop" aria-hidden="true">
            <svg viewBox="0 0 200 260">
              <defs>
                <radialGradient id="g1" cx="38%" cy="62%" r="70%">
                  <stop offset="0" stopColor="#b9d3cb" />
                  <stop offset=".55" stopColor="#5f8a80" />
                  <stop offset="1" stopColor="#1f3a36" />
                </radialGradient>
                <radialGradient id="g2" cx="50%" cy="50%" r="50%">
                  <stop offset="0" stopColor="#fff" stopOpacity=".85" />
                  <stop offset="1" stopColor="#fff" stopOpacity="0" />
                </radialGradient>
              </defs>
              <path
                d="M100 8C100 8 20 108 20 162a80 80 0 0 0 160 0C180 108 100 8 100 8Z"
                fill="url(#g1)"
              />
              <ellipse
                cx="64"
                cy="150"
                rx="13"
                ry="34"
                transform="rotate(14 64 150)"
                fill="url(#g2)"
              />
              <path
                d="M60 205q40 22 82-8"
                fill="none"
                stroke="#dff0ea"
                strokeOpacity=".35"
                strokeWidth="3"
                strokeLinecap="round"
              />
            </svg>
          </div>
        </div>
      </section>

      {/* Problem Section */}
      <section className="band" id="problem">
        <div className="wrap">
          <h2>{t.landing.problemTitle}</h2>
          <p className="muted" style={{ marginTop: '24px' }}>
            {t.landing.problemSubtitle}
          </p>
          <div className="gap">
            <div>
              <h3>{t.landing.gapReportTitle}</h3>
              <p>{t.landing.gapReportDesc}</p>
            </div>
            <div>
              <h3>{t.landing.gapAcceptTitle}</h3>
              <p>{t.landing.gapAcceptDesc}</p>
            </div>
            <div>
              <h3>{t.landing.gapRepairTitle}</h3>
              <p>{t.landing.gapRepairDesc}</p>
            </div>
            <div>
              <h3>{t.landing.gapProveTitle}</h3>
              <p>{t.landing.gapProveDesc}</p>
            </div>
          </div>
          <p className="gapnote">{t.landing.gapNote}</p>
        </div>
      </section>

      {/* Proof of Restoration Section */}
      <section id="proof">
        <div className="wrap">
          <h2>{t.landing.proofTitle}</h2>
          <p className="muted" style={{ marginTop: '24px' }}>
            {t.landing.proofSubtitle}
          </p>
          <div className="pf">
            <div className="panel" aria-live="polite">
              <div className="trk" aria-hidden="true">
                {STEPS.map((_, i) => (
                  <i
                    key={i}
                    className={`${i <= activeStep ? 'on' : ''} ${i >= 5 ? 'v' : ''}`}
                  />
                ))}
              </div>
              <div className={`st ${status.isVerified ? 'v' : ''}`} id="st">
                <b>{status.title}</b>
                {status.desc}
              </div>
            </div>
            <ol className="steps" id="steps" ref={stepsContainerRef}>
              {STEPS.map((s, idx) => (
                <li
                  key={idx}
                  className={`${activeStep === idx ? 'a' : ''} ${s.isKey ? 'k' : ''}`}
                >
                  <small>{s.step}</small>
                  <h3>{s.title}</h3>
                  <p>{s.desc}</p>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      {/* Roles Section */}
      <section className="band" id="how">
        <div className="wrap">
          <h2>{t.landing.rolesTitle}</h2>
          <div className="tabs" role="tablist" aria-label="Roles" id="tabs">
            {ROLES.map((r, i) => (
              <button
                key={r.title}
                role="tab"
                aria-selected={activeRole === i}
                onClick={() => setActiveRole(i)}
              >
                {r.title}
              </button>
            ))}
          </div>
          <div className="rp" role="tabpanel" id="rp" aria-live="polite">
            <div>
              <h3>{ROLES[activeRole].title}</h3>
              <p>{ROLES[activeRole].desc}</p>
              <button
                className="btn p"
                style={{ marginTop: '24px' }}
                onClick={() => onNavigateToPortal(ROLES[activeRole].roleKey)}
              >
                {t.landing.openRolePortal}
              </button>
            </div>
            <dl>
              <dt>{t.landing.whatTheyDo}</dt>
              <dd>{ROLES[activeRole].do}</dd>
              <dt>{t.landing.whatTheyCantDo}</dt>
              <dd>{ROLES[activeRole].cant}</dd>
            </dl>
          </div>
        </div>
      </section>

      {/* Funding Section */}
      <section id="funding">
        <div className="wrap">
          <h2>{t.landing.fundingTitle}</h2>
          <p className="muted" style={{ marginTop: '24px' }}>
            {t.landing.fundingSubtitle}
          </p>
          <div className="fd">
            <div id="cd" role="group" aria-label="Release conditions">
              {CONDITIONS.map((cond, i) => (
                <button
                  key={cond}
                  className="sw"
                  role="switch"
                  aria-checked={conditions[i]}
                  onClick={() => toggleCondition(i)}
                >
                  {cond}
                </button>
              ))}
            </div>
            <div className={`es ${allConditionsMet ? 'r' : ''}`} id="es">
              <span className="muted" style={{ fontSize: '.88rem' }}>
                {t.landing.demoEscrow}
              </span>
              <div className="bar">
                <i
                  style={{
                    width: `${(metConditionsCount / CONDITIONS.length) * 100}%`,
                  }}
                />
              </div>
              <strong id="es1">{allConditionsMet ? t.landing.released : t.landing.held}</strong>
              <small id="es2">
                {allConditionsMet
                  ? t.landing.fundsReleasedDesc
                  : t.landing.fundsHeldDesc}
              </small>
            </div>
          </div>
        </div>
      </section>

      {/* Impact Section */}
      <section className="band" id="impact">
        <div className="wrap">
          <h2>{t.landing.impactTitle}</h2>
          <span className="dm">{t.landing.demoDataNotice}</span>
          <div
            className="bars"
            id="bars"
            role="img"
            ref={barsRef}
          >
            {IMPACT_DATA.map((d) => (
              <div key={d.label}>
                <span>{d.label}</span>
                <span className="t">
                  <i
                    className={d.type}
                    style={{
                      width: barsAnimated ? `${(d.value / d.max) * 100}%` : '0%',
                    }}
                  />
                </span>
                <output>
                  <span className="ltr-val">{d.value}</span> / <span className="ltr-val">{d.max}</span>
                </output>
              </div>
            ))}
          </div>
          <p className="gapn" id="gapn">
            {t.landing.repairsClaimedNotProven}
          </p>
        </div>
      </section>

      {/* Call To Action */}
      <section className="cta" id="start" aria-labelledby="cth">
        <div className="wrap">
          <h2 id="cth">{t.landing.ctaTitle}</h2>
          <a className="btn p" href="mailto:hello@furma.example?subject=FURMA">
            {t.landing.talkToTeam}
          </a>
        </div>
      </section>
    </>
  );
}
