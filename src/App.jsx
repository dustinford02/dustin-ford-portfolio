import {useEffect, useRef, useState} from 'react';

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
        <p className="lede">Over 20 years of military service, U.S. Navy 2002 to 2022. 15+ years in DoD operations, training and IT projects.</p>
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

const NOVA_FRONT_ALT = 'NOVA from the front, a blue-gray metal humanoid with a dark visor and silver joints.';
const PRIME_ALT = 'Quest Prime, a navy blue armored figure with gold trim, a white visor, white hands, and a round chest light, standing in a three-quarter view.';

// 3D loads by itself only where it will run well: a fine pointer and a wide screen, WebGL2, no data saver,
// not a slow link, enough memory, and no reduced-motion preference. Elsewhere the approved still stays and a
// 3D button loads the model on request. The button always carries the download size (visible on wide screens, in the
// accessible name up to 1100 px).
let webgl2Probe; // checked once per page
function robotWebGL2() {
  if (typeof window === 'undefined') return false;
  if (webgl2Probe === undefined) {
    const gl = document.createElement('canvas').getContext('webgl2');
    webgl2Probe = !!gl;
    gl?.getExtension('WEBGL_lose_context')?.loseContext(); // release the probe context right away
  }
  return webgl2Probe;
}

function robotSlowLink() {
  const net = typeof navigator === 'undefined' ? null : navigator.connection;
  return !!(net?.saveData || /(^|-)2g|3g/.test(net?.effectiveType || ''));
}

function robotAuto3D(reduce) {
  if (reduce || typeof window === 'undefined') return false;
  // Read the preference here too: child effects run before RobotBay's effect sets its reduce state.
  if (window.matchMedia('(prefers-reduced-motion: reduce), (max-width: 699px), (pointer: coarse)').matches) return false;
  if (robotSlowLink() || (navigator.deviceMemory && navigator.deviceMemory < 4)) return false;
  return robotWebGL2();
}

// Compressed transfer, rounded up so the label never understates the download.
// JavaScript is gzipped. WebP and the .bin stay raw. The glTF is counted raw too: Prime is
// 1.89 MB that way (1.87 MB if the edge gzips the glTF). NOVA stays under 1.8 MB either way.
const ROBOT_3D_SIZE = {prime: '1.9 MB', nova: '1.8 MB'};

function abortError() {
  return new DOMException('Aborted', 'AbortError');
}

// Production builds replace this with the hashed viewer filename. It is not a static import,
// so Vite does not emit a second copy of the chunk. Dev keeps the placeholder and skips the prefetch.
const VIEWER_CHUNK = '__ROBOT_VIEWER_CHUNK__';

// Cancel aborts the production viewer-chunk fetch. import() then reads that response from cache
// when the fetch finished. The module loader itself has no AbortSignal.
function importViewer(signal) {
  if (signal.aborted) return Promise.reject(abortError());
  const prefetch = VIEWER_CHUNK.startsWith('robot-viewer-')
    ? fetch(new URL(VIEWER_CHUNK, import.meta.url), {signal, credentials: 'same-origin'}).then(async (response) => {
      if (!response.ok) throw new Error(`${response.status}`);
      await response.arrayBuffer();
    })
    : Promise.resolve();
  return prefetch.then(() => {
    if (signal.aborted) throw abortError();
    return new Promise((resolve, reject) => {
      const onAbort = () => reject(abortError());
      signal.addEventListener('abort', onAbort, {once: true});
      import('./robot-viewer.js').then((mod) => {
        signal.removeEventListener('abort', onAbort);
        if (signal.aborted) reject(abortError());
        else resolve(mod);
      }, (error) => {
        signal.removeEventListener('abort', onAbort);
        reject(error);
      });
    });
  });
}

function useRobot3D(robot, frame, reduce, alt, name) {
  const [want3D, setWant3D] = useState(false); // load the 3D viewer
  const [attempt, setAttempt] = useState(0); // bumps on retry so the loader runs again
  const [offer, setOffer] = useState(false); // the visitor can ask for 3D (WebGL2 is there)
  const [live, setLive] = useState(false); // 3D is on screen
  const [failed, setFailed] = useState(false); // the last load failed
  const [asked, setAsked] = useState(false); // the visitor asked for 3D with the button
  const focusOnReady = useRef(false);
  const focusButton = useRef(false);
  const buttonRef = useRef(null);
  const canvasRef = useRef(null);
  const ignoreShowPhotoUntil = useRef(0);
  const [narrow, setNarrow] = useState(false);
  useEffect(() => {
    const query = window.matchMedia('(max-width: 1100px)');
    const apply = () => setNarrow(query.matches);
    apply();
    query.addEventListener('change', apply);
    return () => query.removeEventListener('change', apply);
  }, []);
  useEffect(() => {
    if (robotAuto3D(reduce)) setWant3D(true);
    else setOffer(robotWebGL2());
  }, [reduce]);
  useEffect(() => {
    const node = frame.current;
    if (!node || !want3D) return undefined;
    let stop = false;
    let dispose = () => {};
    const fail = () => {
      if (!stop) {
        focusButton.current = true;
        setLive(false);
        setWant3D(false);
        setFailed(true);
        setOffer(robotWebGL2());
      }
    };
    // The browser dropped the WebGL context: the viewer has already cleaned up. Show the still and offer 3D again.
    const lost = () => { if (!stop) { setLive(false); setWant3D(false); setOffer(true); } };
    const observer = new IntersectionObserver((entries) => {
      if (stop || !entries.some((entry) => entry.isIntersecting)) return;
      observer.disconnect();
      const controller = new AbortController();
      dispose = () => controller.abort();
      importViewer(controller.signal)
        .then(({mountRobotViewer}) => (stop ? null : mountRobotViewer(node, robot, {
          alt,
          signal: controller.signal,
          still: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
          onReady: (canvas) => {
            if (stop) return;
            canvasRef.current = canvas;
            ignoreShowPhotoUntil.current = performance.now() + 400;
            setLive(true);
            if (focusOnReady.current) { focusOnReady.current = false; canvas.focus({preventScroll: true}); }
          },
          onFail: fail,
          onLost: lost,
        })))
        .then((fn) => { if (fn) { dispose = () => { controller.abort(); fn(); }; if (stop) dispose(); } })
        .catch((error) => { if (!stop && error?.name !== 'AbortError') fail(); });
    }, {rootMargin: '160px'});
    observer.observe(node);
    return () => {
      stop = true;
      observer.disconnect();
      dispose();
    };
  }, [want3D, attempt]);
  // After Show photo, Cancel, or a failed load, move focus to the button that is now on the still.
  useEffect(() => {
    if (focusButton.current && buttonRef.current) { focusButton.current = false; buttonRef.current.focus({preventScroll: true}); }
  });
  const loading = want3D && !live && asked;
  const load = () => {
    if (loading) return;
    focusOnReady.current = true;
    setAsked(true);
    setFailed(false);
    setWant3D(true);
    setAttempt((n) => n + 1);
  };
  const showPhoto = () => {
    if (performance.now() < ignoreShowPhotoUntil.current) return;
    focusButton.current = true;
    canvasRef.current = null;
    setLive(false);
    setWant3D(false);
  };
  const resetTurn = () => canvasRef.current?.robotReset?.();
  const cancelLoad = () => {
    focusButton.current = true;
    setAsked(false);
    setWant3D(false);
  };
  const size = ROBOT_3D_SIZE[robot];
  let button = null;
  if (live && (asked || reduce)) {
    button = (
      <div className="view-3d">
        {asked ? <button type="button" className="btn btn-agent" onClick={showPhoto}>Show photo</button> : null}
        {reduce ? <button type="button" className="btn btn-agent" onClick={resetTurn}>Reset</button> : null}
      </div>
    );
  } else if (loading) {
    button = (
      <div className="view-3d" role="status" aria-live="polite">
        <span className="sr-only">Loading the 3D view.</span>
        <button type="button" className="btn btn-agent" onClick={cancelLoad}>Cancel</button>
      </div>
    );
  } else if (offer && !want3D) {
    button = (
      <div className="view-3d">
        <button
          type="button"
          ref={buttonRef}
          className="btn btn-agent"
          aria-labelledby={narrow && !failed ? `view-3d-${robot}` : undefined}
          onClick={load}
        >
          {failed ? 'Try 3D again' : (
            <>
              <span className="view-3d-full">View {name} in 3D, about {size}</span>
              <span className="view-3d-short" aria-hidden="true">View 3D</span>
              <span className="sr-only view-3d-extra" id={`view-3d-${robot}`}>View 3D: {name}, about {size}</span>
            </>
          )}
        </button>
        {failed && !loading ? <p className="view-3d-note" role="status">3D did not load. The photo stays.</p> : null}
      </div>
    );
  }
  return {live, button};
}

function NovaStage({reduce}) {
  const host = useRef(null);
  const {live, button} = useRobot3D('nova', host, reduce, NOVA_FRONT_ALT, 'NOVA');
  return (
    <>
      <div className={live ? 'bay-stage is-live' : 'bay-stage'} ref={host}>
        <img className="bay-poster" src="/media/robots/nova-poster-front.webp" width="443" height="1024" alt={live ? '' : NOVA_FRONT_ALT} />
      </div>
      {button}
    </>
  );
}

function PrimeCard({reduce}) {
  const frame = useRef(null);
  const {live, button} = useRobot3D('prime', frame, reduce, PRIME_ALT, 'Quest Prime');
  useEffect(() => {
    const node = frame.current;
    if (!node || live || reduce || !window.matchMedia('(pointer: fine)').matches) return undefined;
    const img = node.querySelector('img');
    const move = (event) => {
      const rect = node.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width - 0.5;
      const y = (event.clientY - rect.top) / rect.height - 0.5;
      img.style.transform = `translateX(calc(-50% + ${(x * 8).toFixed(1)}px)) translateY(${(y * 6).toFixed(1)}px)`;
    };
    const leave = () => {
      img.style.transform = '';
    };
    node.addEventListener('pointermove', move);
    node.addEventListener('pointerleave', leave);
    return () => {
      node.removeEventListener('pointermove', move);
      node.removeEventListener('pointerleave', leave);
      img.style.transform = '';
    };
  }, [reduce, live]);
  return (
    <>
      <div className={live ? 'prime-card is-live' : 'prime-card'} ref={frame}>
        <img src="/media/prime-three-quarter.png" width="2048" height="2048" alt={live ? '' : PRIME_ALT} />
      </div>
      {button}
    </>
  );
}

function RobotBay() {
  const [focus, setFocus] = useState('nova');
  const [reduce, setReduce] = useState(false);
  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const apply = () => setReduce(query.matches);
    apply();
    query.addEventListener('change', apply);
    return () => query.removeEventListener('change', apply);
  }, []);
  const pedestals = [
    {id: 'nova', name: 'NOVA', line: 'Demo · Scripted on web'},
    {id: 'prime', name: 'Quest Prime', line: 'In progress'},
    {id: 'vera', name: 'VERA', line: 'Demo · Scripted on web'},
  ];
  return (
    <div className={reduce ? 'robot-bay is-still' : `robot-bay is-${focus}`} id="robot-bay">
      {pedestals.map((item) => (
        <article key={item.id} className={focus === item.id ? `pedestal pedestal-${item.id} is-on` : `pedestal pedestal-${item.id}`}>
          <div className="stage">
            {item.id === 'nova' ? <NovaStage reduce={reduce} /> : null}
            {item.id === 'prime' ? <PrimeCard reduce={reduce} /> : null}
            {item.id === 'vera' ? (
              <div className="vera-figure" role="img" aria-label="VERA, shown as a light-blue ring with a small lens, on a light-blue stand">
                <svg className="vera-mark" viewBox="0 0 110 224" aria-hidden="true">
                  <g className="vera-stand">
                    <ellipse cx="55" cy="217" rx="36" ry="6" fill="none" stroke="rgb(143, 211, 255)" strokeWidth="1.75" />
                    <rect x="37" y="96" width="36" height="118" rx="18" fill="rgb(143, 211, 255)" opacity="0.2" />
                    <rect x="47" y="90" width="16" height="124" rx="8" fill="rgb(143, 211, 255)" />
                  </g>
                  <g transform="translate(55 50) scale(3.4286)">
                    <g className="vera-spin">
                      <g transform="translate(-14 -14)">
                        <circle className="vera-stroke" cx="14" cy="14" r="12.5" fill="none" stroke="rgb(143, 211, 255)" strokeWidth="3" />
                        <circle cx="9.5" cy="14" r="4.5" fill="#d6f0ff" />
                      </g>
                    </g>
                  </g>
                </svg>
              </div>
            ) : null}
            <span className="floor-ring" aria-hidden="true" />
          </div>
          <h3 className="agent-name">
            <button type="button" aria-pressed={focus === item.id} onClick={() => setFocus(item.id)}>
              {item.name}
            </button>
          </h3>
          <p className="name-card">{item.line}</p>
          {item.id === 'nova' ? <External className="btn btn-agent" href={STARC}>Meet NOVA <Arrow /></External> : null}
          {item.id === 'prime' ? <button className="btn btn-unavailable" type="button" disabled>No public link yet</button> : null}
          {item.id === 'vera' ? <External className="btn btn-agent" href={STARC}>Meet VERA <Arrow /></External> : null}
        </article>
      ))}
    </div>
  );
}

function Lab() {
  return (
    <section id="lab" className="lab" role="tabpanel" aria-labelledby="tab-lab" tabIndex={-1}>
      <div className="wrap">
        <div className="lab-tag">
          <Chip kind="experimental" tone="lab" suffix="Personal projects" />
        </div>
        <p className="kicker">02 · Innovation Lab · Robots and agents</p>
        <h2 id="robots">Personal builds, shown as they really are.</h2>
        <p className="lede">Independent research and prototypes, kept separate from professional work. Each card states what runs today.</p>
        <RobotBay />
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
