import {useEffect, useRef, useState} from 'react';
import primeSvg from './assets/robots/prime.svg?raw';
import novaSvg from './assets/robots/nova.svg?raw';
import veraSvg from './assets/robots/vera.svg?raw';

const LINKEDIN = 'https://www.linkedin.com/in/dustin-s-ford/';
const STARC = 'https://dustinford02.github.io/starc-secplus/';
const SERVICENOW = 'https://dustinford02.github.io/servicenow-safety-app/demo/';
const AZURE = 'https://dustinford02.github.io/azure-devops-learning-hub/';

export const routes = ['/'];
export const titles = {
  '/': 'Dustin S. Ford | Portfolio',
};

const MODES = [
  {id: 'pro', label: 'Professional', panel: 'professional'},
  {id: 'lab', label: 'Innovation Lab', panel: 'lab'},
];

const STATUS = {
  functional: {word: 'Functional', glyph: '✓', border: 'solid'},
  tested: {word: 'Tested', glyph: '✓✓', border: 'solid'},
  demo: {word: 'Demo', glyph: '▶', border: 'solid'},
  prototype: {word: 'Prototype', glyph: '⚒', border: 'solid'},
  experimental: {word: 'Experimental', glyph: '⚗', border: 'dotted'},
  concept: {word: 'Concept', glyph: '◇', border: 'dashed'},
  planned: {word: 'Planned', glyph: '○', border: 'dashed'},
};

function Arrow() {
  return (
    <svg className="arrow" width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
      <path d="M3 8H13M9 12L13 8L9 4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function External({href, className, children}) {
  return (
    <a className={className} href={href} target="_blank" rel="noopener noreferrer">
      {children}
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  );
}

function Chip({kind, tone, word, suffix, pulse = false}) {
  const item = STATUS[kind];
  const label = suffix ? `${word || item.word} · ${suffix}` : (word || item.word);
  return (
    <span className={`chip chip-${tone} chip-${kind} is-${item.border}${pulse ? ' is-pulse' : ''}`}>
      <span className="chip-icon" aria-hidden="true">{item.glyph}</span>
      <span>{label}</span>
    </span>
  );
}

function Header({mode, setMode}) {
  const [open, setOpen] = useState(false);
  function onTabsKey(event) {
    const index = MODES.findIndex((item) => item.id === mode);
    let next = null;
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next = MODES[(index + 1) % MODES.length];
    if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') next = MODES[(index - 1 + MODES.length) % MODES.length];
    if (event.key === 'Home') next = MODES[0];
    if (event.key === 'End') next = MODES[MODES.length - 1];
    if (!next || next.id === mode) return;
    event.preventDefault();
    setMode(next.id);
    const tab = document.getElementById(`tab-${next.id}`);
    tab?.focus();
    document.getElementById(next.panel)?.scrollIntoView({block: 'start'});
  }
  const links = [
    ['Home', '#top'],
    ['Professional', '#professional'],
    ['Personal Projects', '#personal-projects'],
    ['Robots and Agents', '#robots'],
    ['Contact', '#contact'],
  ];
  return (
    <header className="site-header" id="top">
      <div className="wrap bar">
        <a className="brand" href="#top">
          <span className="brand-mark" aria-hidden="true" />
          Dustin Ford
        </a>
        <button className="menu-button" type="button" aria-expanded={open} aria-controls="site-nav" onClick={() => setOpen((value) => !value)}>
          <span className="sr-only">{open ? 'Close menu' : 'Open menu'}</span>
          <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
            <path d={open ? 'M6 6L18 18M18 6L6 18' : 'M4 7H20M4 12H20M4 17H20'} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </button>
        <nav id="site-nav" className={open ? 'site-nav is-open' : 'site-nav'} aria-label="Primary">
          <div className="nav-links">
            {links.map(([label, href]) => <a key={href} href={href} onClick={() => setOpen(false)}>{label}</a>)}
          </div>
        </nav>
        <div className="switch" role="tablist" aria-label="Site mode" onKeyDown={onTabsKey}>
          {MODES.map((item) => (
            <button
              key={item.id}
              id={`tab-${item.id}`}
              type="button"
              role="tab"
              aria-selected={mode === item.id}
              aria-controls={item.panel}
              tabIndex={mode === item.id ? 0 : -1}
              className={mode === item.id ? 'is-on' : ''}
              onClick={() => {
                setMode(item.id);
                document.getElementById(item.panel)?.scrollIntoView({block: 'start'});
              }}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>
    </header>
  );
}

function Professional() {
  return (
    <section id="professional" className="professional" role="tabpanel" aria-labelledby="tab-pro" tabIndex={-1}>
      <div className="wrap">
        <p className="kicker">01 · Professional</p>
        {/* DRAFT headline, pending Dustin's OK. */}
        <h1>Complex missions, kept on course.</h1>
        <p className="lede">Over 20 years of military service, U.S. Navy 2002 to 2022. 15+ years leading people, projects and training.</p>
        <div className="pro-grid">
          <div>
            <h2 className="block-label">Career timeline</h2>
            <article className="tl fade-up">
              <p className="yr">Oct 2026 – now</p>
              <div>
                <h3>Navy Federal Credit Union (via TEKsystems)</h3>
                <p className="org">Current</p>
              </div>
            </article>
            <article className="tl fade-up">
              <p className="yr">2023 – 2026</p>
              <div>
                <h3>GovCIO</h3>
                <p>Project Manager, 2024 to 2026</p>
                <p>Managed 5 projects at once and 7 in total.</p>
              </div>
            </article>
            <article className="tl fade-up">
              <p className="yr">2017 – 2022</p>
              <div>
                <h3>NATTC training tour</h3>
                <p className="org">NATTC</p>
                <p>54,000+ training hours. 1,270+ students and 61 instructors over the full tour.</p>
              </div>
            </article>
            <article className="tl fade-up">
              <p className="yr">2002 – 2022</p>
              <div>
                <h3>Air Traffic Controller, U.S. Navy</h3>
                <p className="org">U.S. Navy</p>
                <p>Over 20 years of military service. Finished as Chief Air Traffic Controller.</p>
              </div>
            </article>
          </div>
          <div>
            <h2 className="block-label">Credentials</h2>
            <article className="cred fade-up"><p className="mark">PMP</p><div><h3>Project Management Professional</h3><p>2024</p></div></article>
            <article className="cred fade-up"><p className="mark">MBA</p><div><h3>MBA, University of West Florida</h3><p>Major HRM, minor hiring and recruitment</p></div></article>
            <article className="cred fade-up"><p className="mark">AI</p><div><h3>AI4PI (ISPI)</h3><p>2026</p></div></article>
            <article className="cred fade-up"><p className="mark">EdD</p><div><h3>Ed.D. candidate</h3><p>UWF, Instructional and Performance Technology</p></div></article>
            <div className="contact-actions" id="contact">
              <External className="btn btn-primary" href={LINKEDIN}>LinkedIn <Arrow /></External>
              <External className="btn btn-secondary" href={LINKEDIN}>Contact via LinkedIn</External>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

const ROBOTS = [
  {
    id: 'prime',
    svg: primeSvg,
    label: 'Quest Prime, a navy and gold robot with a white visor and a cyan chest core.',
  },
  {
    id: 'nova',
    svg: novaSvg,
    label: 'NOVA, an azure figure with a gold light band and a chest lens.',
  },
  {
    id: 'vera',
    svg: veraSvg,
    label: 'VERA, concentric rings around a pale core.',
  },
];

function RobotStage({id, svg, label}) {
  const ref = useRef(null);
  const seen = useRef(false);
  function play() {
    const stage = ref.current;
    if (!stage || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    stage.classList.remove('is-signature');
    void stage.offsetWidth;
    stage.classList.add('is-signature');
  }
  useEffect(() => {
    const stage = ref.current;
    if (!stage || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const observer = new IntersectionObserver((entries) => {
      if (seen.current || !entries.some((entry) => entry.isIntersecting)) return;
      seen.current = true;
      play();
      observer.disconnect();
    }, {threshold: 0.55});
    observer.observe(stage);
    return () => observer.disconnect();
  }, []);
  return (
    <button
      ref={ref}
      className={`stage bot bot-${id}`}
      type="button"
      aria-label={label}
      onClick={play}
      onAnimationEnd={(event) => {
        if (event.animationName === 'nova-project') return;
        if (['visor-sweep', 'nova-gesture', 'vera-ripple'].includes(event.animationName)) {
          event.currentTarget.classList.remove('is-signature');
        }
      }}
    >
      {id === 'prime' ? (
        <>
          <span className="aim aim-l" aria-hidden="true" />
          <span className="aim aim-r" aria-hidden="true" />
        </>
      ) : null}
      <span className="bot-figure" dangerouslySetInnerHTML={{__html: svg}} />
    </button>
  );
}

function Lab() {
  const figures = Object.fromEntries(ROBOTS.map((robot) => [robot.id, robot]));
  return (
    <section id="lab" className="lab" role="tabpanel" aria-labelledby="tab-lab" tabIndex={-1}>
      <div className="wrap">
        <div className="lab-tag">
          <Chip kind="experimental" tone="lab" suffix="Personal projects" />
        </div>
        <p className="kicker">02 · Innovation Lab · Robots and agents</p>
        <h2 id="robots">Personal builds, shown as they really are.</h2>
        <p className="lede">Independent research and prototypes, kept separate from professional work. Each card states what runs today.</p>
        <div className="agents">
          <article className="agent is-feat" style={{'--sig': 'var(--agent-prime)'}}>
            <RobotStage {...figures.prime} />
            <div className="agent-body">
              <Chip kind="prototype" tone="lab" word="In progress" pulse />
              <h3 className="agent-name">Quest Prime</h3>
              <p>A VR and AI assistant I am building for Meta Quest.</p>
              <button className="btn btn-unavailable" type="button" disabled>No public link yet</button>
            </div>
          </article>
          <article className="agent" style={{'--sig': 'var(--agent-nova)'}}>
            <RobotStage {...figures.nova} />
            <div className="agent-body">
              <Chip kind="demo" tone="lab" suffix="Scripted on web" pulse />
              <h3 className="agent-name">NOVA</h3>
              <p>The web version plays pre-written lines, not live AI.</p>
              <External className="btn btn-agent" href={STARC}>Meet NOVA <Arrow /></External>
            </div>
          </article>
          <article className="agent" style={{'--sig': 'var(--agent-vera)'}}>
            <RobotStage {...figures.vera} />
            <div className="agent-body">
              <Chip kind="demo" tone="lab" suffix="Scripted on web" pulse />
              <h3 className="agent-name">VERA</h3>
              <p>“I am VERA. I give short hints and bring back what you miss.” The web version plays pre-written lines, not live AI.</p>
              <External className="btn btn-agent" href={STARC}>Meet VERA <Arrow /></External>
            </div>
          </article>
        </div>
        <div className="projects" id="personal-projects">
          <article className="proj">
            <img src="/media/servicenow-lab-demo_1200x750.webp" width="1200" height="750" alt="ServiceNow laboratory access-control simulator, with a list of safety issues and an evaluation trace." loading="lazy" />
            <div>
              <Chip kind="demo" tone="lab" />
              <h3>ServiceNow lab</h3>
              <p>A laboratory application for exploring service workflows.</p>
              <External className="text-link" href={SERVICENOW}>View the project <Arrow /></External>
            </div>
          </article>
          <article className="proj">
            <img src="/media/azure-devops-hub_1200x750.webp" width="1200" height="750" alt="Azure DevOps Learning Hub home page, headed Learn Azure DevOps as one connected delivery system." loading="lazy" />
            <div>
              <Chip kind="functional" tone="lab" />
              <h3>Azure DevOps Learning Hub</h3>
              <p>A practical learning resource for Boards, Repos and Pipelines.</p>
              <External className="text-link" href={AZURE}>Open the hub <Arrow /></External>
            </div>
          </article>
        </div>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="site-footer">
      <div className="wrap footer-inner">
        <p>Dustin Ford · <External href={LINKEDIN}>linkedin.com/in/dustin-s-ford</External></p>
      </div>
    </footer>
  );
}

function NotFound() {
  return (
    <section className="not-found">
      <div className="wrap">
        <p className="kicker">404</p>
        <h1>Page not found.</h1>
        <p className="lede">That address does not lead to a page on this site.</p>
        <a className="btn btn-primary" href="/">Return home <Arrow /></a>
      </div>
    </section>
  );
}

function Home() {
  const [mode, setMode] = useState('pro');
  return (
    <>
      <Header mode={mode} setMode={setMode} />
      <main id="content" tabIndex={-1}>
        <Professional />
        <Lab />
      </main>
      <Footer />
      <Motion />
    </>
  );
}

function Motion() {
  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const fine = window.matchMedia('(pointer: fine)').matches;
    if (reduce || !fine) return undefined;
    const cards = [...document.querySelectorAll('[data-tilt]')];
    const clean = [];
    cards.forEach((card) => {
      const move = (event) => {
        if (event.pointerType && event.pointerType !== 'mouse') return;
        const rect = card.getBoundingClientRect();
        const px = (event.clientX - rect.left) / rect.width - 0.5;
        const py = (event.clientY - rect.top) / rect.height - 0.5;
        card.classList.add('is-tilting');
        card.style.transform = `perspective(900px) rotateX(${(-py * 12).toFixed(2)}deg) rotateY(${(px * 12).toFixed(2)}deg)`;
      };
      const leave = () => {
        card.classList.remove('is-tilting');
        card.style.transform = 'perspective(900px) rotateX(0deg) rotateY(0deg)';
      };
      card.addEventListener('pointermove', move);
      card.addEventListener('pointerleave', leave);
      clean.push(() => {
        card.removeEventListener('pointermove', move);
        card.removeEventListener('pointerleave', leave);
      });
    });
    return () => clean.forEach((fn) => fn());
  }, []);
  return null;
}

export function App({path: givenPath}) {
  let path = givenPath || (typeof window !== 'undefined' ? window.location.pathname : '/');
  if (path !== '/' && !path.endsWith('/')) path += '/';
  if (path === '/') {
    return (
      <>
        <a className="skip-link" href="#content">Skip to content</a>
        <Home />
      </>
    );
  }
  return (
    <>
      <a className="skip-link" href="#content">Skip to content</a>
      <Header mode="pro" setMode={() => {}} />
      <main id="content" tabIndex={-1}><NotFound /></main>
      <Footer />
    </>
  );
}
