import { useState, useEffect, useRef } from 'react';

interface RoleData {
  title: string;
  roleKey: string;
  desc: string;
  do: string;
  cant: string;
}

const ROLES: RoleData[] = [
  {
    title: 'Citizens',
    roleKey: 'citizen',
    desc: 'Report broken water points and corroborate what others report.',
    do: 'Give the first signal and confirm it on the ground.',
    cant: 'Declare a repair complete.',
  },
  {
    title: 'Institutions',
    roleKey: 'institution',
    desc: 'Accept responsibility for incidents they own.',
    do: 'Take an incident by name and assign a technician.',
    cant: 'Close an incident without verification.',
  },
  {
    title: 'Technicians',
    roleKey: 'technician',
    desc: 'Carry out repairs and submit evidence of the work.',
    do: 'Do the repair and document it.',
    cant: 'Verify their own work.',
  },
  {
    title: 'Independent verifiers',
    roleKey: 'verifier',
    desc: 'Confirm that service has actually returned.',
    do: "Verify restoration and, if it hasn't, dispute the incident.",
    cant: 'Be the technician or the responsible institution on the same incident.',
  },
  {
    title: 'Funders',
    roleKey: 'funder',
    desc: 'Support infrastructure outcomes that have been verified.',
    do: 'Fund conditionally and follow the record.',
    cant: 'Release funds against unverified repairs.',
  },
];

const STEPS = [
  {
    step: 'Step 1',
    title: 'Report',
    desc: 'A resident reports a failed water point with its location and photos.',
    isKey: false,
  },
  {
    step: 'Step 2',
    title: 'Corroborate',
    desc: 'Other residents or signals confirm the report, so a single account never decides an incident alone.',
    isKey: false,
  },
  {
    step: 'Step 3',
    title: 'Accept responsibility',
    desc: 'The responsible institution formally takes the incident. From here, a named body is accountable.',
    isKey: false,
  },
  {
    step: 'Step 4',
    title: 'Assign technician',
    desc: 'The institution assigns a technician to the repair.',
    isKey: false,
  },
  {
    step: 'Step 5',
    title: 'Submit repair evidence',
    desc: 'The technician submits evidence of the work. This is a claim. It is not yet a result.',
    isKey: false,
  },
  {
    step: 'Step 6 — the step that counts',
    title: 'Independently verify restoration',
    desc: 'A verifier who is neither the technician nor the institution confirms that service has actually returned at the site.',
    isKey: true,
  },
  {
    step: 'Step 7',
    title: 'Close or dispute',
    desc: 'Verified: the incident closes. Not verified: it is disputed and stays open.',
    isKey: true,
  },
];

const CONDITIONS = [
  'Repair evidence submitted',
  'Independent verifier confirms service is restored',
  'No open dispute',
];

const IMPACT_DATA = [
  { label: 'Reported', value: 40, max: 40, type: '' },
  { label: 'Responsibility accepted', value: 31, max: 40, type: '' },
  { label: 'Repair evidence submitted', value: 22, max: 40, type: 'cl' },
  { label: 'Independently verified', value: 15, max: 40, type: 'vf' },
];

interface LandingPageProps {
  onNavigateToPortal: (role: string) => void;
}

export function LandingPage({ onNavigateToPortal }: LandingPageProps) {
  const [activeStep, setActiveStep] = useState(0);
  const [activeRole, setActiveRole] = useState(0);
  const [conditions, setConditions] = useState<boolean[]>([false, false, false]);
  const [barsAnimated, setBarsAnimated] = useState(false);

  const heroRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stepsContainerRef = useRef<HTMLOListElement>(null);
  const barsRef = useRef<HTMLDivElement>(null);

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
      ctx.fillStyle = 'rgba(239,232,214,.35)';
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
        title: 'Claimed',
        desc: 'Not yet confirmed by anyone independent.',
        isVerified: false,
      };
    } else if (activeStep === 5) {
      return {
        title: 'Verification',
        desc: 'The only step that counts as proof.',
        isVerified: true,
      };
    } else {
      return {
        title: 'Resolved',
        desc: 'Closed if verified. Disputed if not.',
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
            <h1>Infrastructure deserves more than promises. It deserves proof.</h1>
            <p>
              FURMA connects communities, institutions, technicians, independent verifiers, and
              funders to make public infrastructure restoration transparent, accountable, and
              verifiable.
            </p>
            <div className="ac">
              <a className="btn p" href="#problem">
                Explore the Platform
              </a>
              <a className="btn" href="#how">
                How It Works
              </a>
              <button
                className="btn"
                style={{ borderColor: 'var(--water)', color: 'var(--water)' }}
                onClick={() => onNavigateToPortal('citizen')}
              >
                Launch Role Portals &rarr;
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
          <h2>Reporting a break is the easy part.</h2>
          <p className="muted" style={{ marginTop: '24px' }}>
            A report records that something is broken. It doesn't bind anyone to fix it, and it
            doesn't show that it was fixed. The accountability gap sits in the three steps after it.
          </p>
          <div className="gap">
            <div>
              <h3>Report</h3>
              <p>A community member says a water point has failed.</p>
            </div>
            <div>
              <h3>Accept responsibility</h3>
              <p>Someone with authority has to own the incident by name.</p>
            </div>
            <div>
              <h3>Repair</h3>
              <p>A technician does the work and says it's done.</p>
            </div>
            <div>
              <h3>Prove restoration</h3>
              <p>Someone independent confirms the water is actually flowing.</p>
            </div>
          </div>
          <p className="gapnote">Without the last step, “repaired” is only a claim.</p>
        </div>
      </section>

      {/* Proof of Restoration Section */}
      <section id="proof">
        <div className="wrap">
          <h2>Proof of Restoration</h2>
          <p className="muted" style={{ marginTop: '24px' }}>
            Seven steps. Everything before the sixth is a claim. Scroll to follow an incident from
            broken to proven.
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
          <h2>Five roles. One shared record.</h2>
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
                Open {ROLES[activeRole].title} Portal &rarr;
              </button>
            </div>
            <dl>
              <dt>What they do</dt>
              <dd>{ROLES[activeRole].do}</dd>
              <dt>What they can't do</dt>
              <dd>{ROLES[activeRole].cant}</dd>
            </dl>
          </div>
        </div>
      </section>

      {/* Funding Section */}
      <section id="funding">
        <div className="wrap">
          <h2>Funding follows verification.</h2>
          <p className="muted" style={{ marginTop: '24px' }}>
            FURMA keeps transparent records on Solana and ties funding to conditions. The record
            shows what was decided and when. It can't prove water is flowing. The independent
            verifier does that.
          </p>
          <div className="fd">
            <div id="cd" role="group" aria-label="Release conditions (demonstration)">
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
                Demonstration escrow
              </span>
              <div className="bar">
                <i
                  style={{
                    width: `${(metConditionsCount / CONDITIONS.length) * 100}%`,
                  }}
                />
              </div>
              <strong id="es1">{allConditionsMet ? 'Released' : 'Held'}</strong>
              <small id="es2">
                {allConditionsMet
                  ? 'All 3 conditions are met, so the funds are released.'
                  : `${metConditionsCount} of 3 conditions met. Funds stay in escrow until every condition is satisfied.`}
              </small>
            </div>
          </div>
        </div>
      </section>

      {/* Impact Section */}
      <section className="band" id="impact">
        <div className="wrap">
          <h2>What accountability looks like, measured.</h2>
          <span className="dm">Demonstration data. These are not real results.</span>
          <div
            className="bars"
            id="bars"
            role="img"
            ref={barsRef}
            aria-label="Demonstration funnel: 40 reported, 31 accepted, 22 repair claims, 15 independently verified."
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
                  {d.value} of {d.max}
                </output>
              </div>
            ))}
          </div>
          <p className="gapn" id="gapn">
            7 repairs claimed. Not yet proven.
          </p>
        </div>
      </section>

      {/* Call To Action */}
      <section className="cta" id="start" aria-labelledby="cth">
        <div className="wrap">
          <h2 id="cth">Let's make infrastructure accountability measurable.</h2>
          <a className="btn p" href="mailto:hello@furma.example?subject=FURMA">
            Talk to the FURMA team
          </a>
        </div>
      </section>
    </>
  );
}
