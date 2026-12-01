import {useEffect} from 'react';

const LINKEDIN = 'https://www.linkedin.com/in/dustin-s-ford/';
const SERVICENOW = 'https://dustinford02.github.io/servicenow-safety-app/demo/';
const AZURE = 'https://dustinford02.github.io/azure-devops-learning-hub/';

export const routes = ['/'];
export const titles = {
  '/': 'Dustin S. Ford — Complex missions, kept on course.',
};

const roles = [
  {
    years: '2002 – 2022',
    title: 'Navy Chief Air Traffic Controller',
    org: 'U.S. Navy',
    detail: 'Over 20 years of military service, finished as Chief Air Traffic Controller.',
  },
  {
    years: '2017 – 2022',
    title: 'Navy instructor tour',
    org: 'NATTC',
    detail: '61 instructors, more than 54,000 training hours and 1,270+ students across the full tour.',
  },
  {
    years: '2023 – 2026',
    title: 'Project Manager, 2024 – 2026',
    org: 'GovCIO',
    detail: 'Managed 5 projects at once and 7 in total. Work included $12M in air traffic control simulator training upgrades and the move of Navy courseware to SCORM and Articulate 360.',
  },
  {
    years: 'Within GovCIO',
    title: 'TDL 064 VR Workbench ($1.49M ceiling)',
    org: 'GovCIO · Maverick (Alliant 2, GWAC)',
    detail: 'Work inside GovCIO: TDL 064, the SOF Virtual Reality Workbench, a $1.49M ceiling-cost effort under Maverick (Alliant 2).',
  },
  {
    years: 'Oct 2026 – now',
    title: '',
    org: 'Navy Federal Credit Union (via TEKsystems)',
    detail: '',
  },
];

const credentials = [
  {
    mark: 'MBA',
    name: 'Master of Business Administration',
    detail: 'University of West Florida · major Human Resource Management, minor hiring and recruitment',
  },
  {
    mark: 'PMP',
    name: 'Project Management Professional',
    detail: 'Project Management Institute · 2024',
  },
  {
    mark: 'Ed.D.',
    name: 'Ed.D. candidate',
    detail: 'University of West Florida · Instructional and Performance Technology',
  },
  {
    mark: 'AI4PI',
    name: 'Artificial Intelligence for Performance Improvement',
    detail: 'ISPI · 2026',
  },
  {
    mark: 'TS',
    name: 'Top Secret clearance',
    detail: 'Security clearance',
  },
  {
    mark: 'USN',
    name: 'Navy veteran',
    detail: 'Over 20 years of military service',
  },
];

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

function Status({children, pulse = false}) {
  return (
    <span className="chip chip-status">
      <span className={pulse ? 'dot dot-pulse' : 'dot'} aria-hidden="true" />
      {children}
    </span>
  );
}

function Header() {
  return (
    <header className="site-header">
      <div className="wrap bar">
        <a className="brand" href="/">
          <span className="brand-mark" aria-hidden="true" />
          Dustin S. Ford
        </a>
        <button className="menu-button" type="button" aria-expanded="false" aria-controls="site-nav" aria-label="Open menu">
          <svg className="icon-menu" width="24" height="24" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            <path d="M4 7H20M4 12H20M4 17H20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
          <svg className="icon-close" width="24" height="24" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            <path d="M6 6L18 18M18 6L6 18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </button>
        <nav id="site-nav" className="site-nav" aria-label="Primary">
          <div className="nav-links">
            <a href="#mission-log">Mission log</a>
            <a href="#credentials">Credentials</a>
            <a href="#lab">Lab</a>
            <a href="#contact">Contact</a>
          </div>
          <External className="button button-secondary nav-cta" href={LINKEDIN}>
            Connect on LinkedIn <Arrow />
          </External>
        </nav>
      </div>
    </header>
  );
}

function Footer() {
  return (
    <footer className="site-footer">
      <div className="wrap footer-inner">
        <p>Dustin S. Ford · Project leader, Navy veteran, lifelong learner</p>
        <External href={LINKEDIN}>LinkedIn</External>
      </div>
    </footer>
  );
}

function Role({years, title, org, detail}) {
  const head = (
    <span className="role-head">
      <span className="role-years">{years}</span>
      <span className="role-main">
        {title ? <span className="role-title">{title}</span> : null}
        <span className="role-org">{org}</span>
      </span>
    </span>
  );
  if (!detail) return <article className="role">{head}</article>;
  return (
    <details className="role" open>
      <summary>{head}</summary>
      <div className="role-panel">
        <div className="role-panel-inner">
          <p className="role-detail">{detail}</p>
        </div>
      </div>
    </details>
  );
}

function Home() {
  return (
    <>
      <section className="hero" aria-labelledby="hero-title">
        <div className="hero-grid" aria-hidden="true" />
        <div className="hero-grid hero-grid-hot" aria-hidden="true" />
        <div className="wrap hero-layout">
          <div className="hero-copy">
            <p className="chip chip-accent">Mission log · 2002 → now</p>
            <h1 id="hero-title">Complex missions, kept on course.</h1>
            <p className="lede">
              I'm Dustin S. Ford. I spent over 20 years in the Navy, finishing as Chief Air Traffic Controller, and I have 15+ years leading people, projects and training across military and civilian work.
            </p>
            <div className="hero-actions">
              <a className="button button-primary" href="#mission-log">
                See the mission log <Arrow />
              </a>
              <External className="button button-secondary" href={LINKEDIN}>
                Connect on LinkedIn <Arrow />
              </External>
            </div>
            <p className="cred-line">MBA · PMP · Ed.D. candidate · AI4PI · Top Secret clearance · Navy veteran</p>
          </div>
          <aside className="console" aria-label="Cleared career totals">
            <div className="console-head">
              <p className="chip chip-status chip-plain">Cleared career totals</p>
            </div>
            <div className="stat-grid">
              <article className="stat-card">
                <p className="stat-value">
                  <span className="sr-only">20+</span>
                  <span aria-hidden="true" data-count="20" data-suffix="+" data-final="20+" data-delay="0">20+</span>
                </p>
                <p className="stat-label">Years of military service, U.S. Navy 2002 to 2022</p>
              </article>
              <article className="stat-card">
                <p className="stat-value">
                  <span className="sr-only">15+</span>
                  <span aria-hidden="true" data-count="15" data-suffix="+" data-final="15+" data-delay="80">15+</span>
                </p>
                <p className="stat-label">Years leading people, projects and training</p>
              </article>
              <article className="stat-card">
                <p className="stat-value">
                  <span className="sr-only">$12M</span>
                  <span aria-hidden="true" data-count="12" data-prefix="$" data-suffix="M" data-final="$12M" data-delay="160">$12M</span>
                </p>
                <p className="stat-label">Air traffic control simulator training upgrades</p>
              </article>
              <article className="stat-card">
                <p className="stat-value">
                  <span className="sr-only">54,000+</span>
                  <span aria-hidden="true" data-count="54000" data-group="true" data-suffix="+" data-final="54,000+" data-delay="240">54,000+</span>
                </p>
                <p className="stat-label">Training hours, Navy instructor tour 2017 – 2022</p>
              </article>
              <article className="stat-card">
                <p className="stat-value">
                  <span className="sr-only">1,270+</span>
                  <span aria-hidden="true" data-count="1270" data-group="true" data-suffix="+" data-final="1,270+" data-delay="320">1,270+</span>
                </p>
                <p className="stat-label">Students trained, with 61 instructors over the full tour</p>
              </article>
              <article className="stat-card">
                <p className="stat-value">
                  <span className="sr-only">5 / 7</span>
                  <span aria-hidden="true" data-count="5" data-count-b="7" data-final="5 / 7" data-delay="400">5 / 7</span>
                </p>
                <p className="stat-label">Projects managed at once / in total at GovCIO</p>
              </article>
            </div>
          </aside>
        </div>
      </section>

      <section className="timeline" id="mission-log" aria-labelledby="mission-title">
        <div className="wrap">
          <div className="section-head">
            <p className="kicker">02 · Mission log</p>
            <h2 className="section-title" id="mission-title">Every role, in order.</h2>
            <p className="lede">
              Over 20 years of military service, then civilian project leadership.<span className="detail-hint"> Open any row for the detail.</span>
            </p>
          </div>
          <div className="timeline-layout">
            <div className="rail" aria-hidden="true"><span className="rail-fill" /></div>
            <div className="timeline-rows">
              {roles.map((role) => <Role key={role.years + role.org} {...role} />)}
            </div>
          </div>
        </div>
      </section>

      <section className="credentials" id="credentials" aria-labelledby="credentials-title">
        <div className="wrap">
          <div className="section-head">
            <p className="kicker">03 · Credentials</p>
            <h2 className="section-title" id="credentials-title">Trained, certified, cleared.</h2>
          </div>
          <div className="badge-grid">
            {credentials.map((item) => (
              <article className="badge" key={item.mark}>
                <p className="badge-mark">{item.mark}</p>
                <div>
                  <h3 className="badge-name">{item.name}</h3>
                  <p className="badge-detail">{item.detail}</p>
                </div>
              </article>
            ))}
          </div>
          <article className="research">
            <p className="research-kicker">Research</p>
            <div>
              <h3 className="research-title">Operating BEAT framework, presented at I/ITSEC 2025</h3>
              <p className="research-body">A published personal framework on acquisition timelines. It has never been applied in a DoD or real program.</p>
            </div>
          </article>
        </div>
      </section>

      <section className="lab" id="lab" aria-labelledby="lab-title">
        <div className="wrap">
          <div className="section-head">
            <p className="kicker">04 · Systems online</p>
            <h2 className="section-title" id="lab-title">What I build on my own time.</h2>
            <p className="lede">Personal projects: an XR app for Meta Quest, an AI agent team and two learning tools.</p>
          </div>
          <div className="status-board">
            <p className="status-label">System status</p>
            <p className="status-item"><span>Quest Prime</span> <Status pulse>In progress</Status></p>
            <p className="status-item"><span>AI agent fleet</span> <Status pulse>Running</Status></p>
            <p className="status-item"><span>ServiceNow lab</span> <Status>Lab</Status></p>
            <p className="status-item"><span>Azure DevOps Learning Hub</span> <Status>Live</Status></p>
          </div>
          <article className="prime" data-tilt>
            <div className="prime-stage">
              <div className="prime-backdrop" aria-hidden="true">
                <span className="prime-glow" />
                <span className="prime-shadow" />
              </div>
              <img
                className="prime-figure"
                src="/media/prime-hero-transparent-trim-1200h.webp"
                width="458"
                height="1200"
                alt="Quest Prime, a blue and gold humanoid robot with a white visor and a glowing circular chest core."
              />
            </div>
            <div className="prime-copy">
              <div className="prime-meta">
                <Status pulse>In progress</Status>
                <span className="card-index">01</span>
              </div>
              <h3 className="prime-title">Quest Prime</h3>
              <p className="lede">A VR and AI assistant I am building for Meta Quest.</p>
              <div className="prime-chips">
                <span className="chip chip-neutral">Meta Quest</span>
                <span className="chip chip-neutral">XR</span>
                <span className="chip chip-neutral">AI assistant</span>
              </div>
            </div>
          </article>
          <div className="project-grid">
            <article className="project-card">
              <div className="fleet-art" aria-hidden="true"><span>AI agent fleet</span></div>
              <div className="card-meta">
                <p className="card-status"><span className="dot dot-pulse" aria-hidden="true" />Running</p>
                <p className="card-index">02</p>
              </div>
              <h3>AI agent fleet</h3>
              <p>A team of AI agents that help run my research and projects.</p>
            </article>
            <article className="project-card">
              <div className="project-visual">
                <img src="/media/servicenow-lab-demo_1200x750.webp" width="1200" height="750" alt="ServiceNow laboratory access-control simulator, with a list of safety issues and an evaluation trace." loading="lazy" />
              </div>
              <div className="card-meta">
                <p className="card-status"><span className="dot" aria-hidden="true" />Lab</p>
                <p className="card-index">03</p>
              </div>
              <h3>ServiceNow lab</h3>
              <p>A laboratory application for exploring service workflows.</p>
              <External className="text-link" href={SERVICENOW}>View the project <Arrow /></External>
            </article>
            <article className="project-card">
              <div className="project-visual">
                <img src="/media/azure-devops-hub_1200x750.webp" width="1200" height="750" alt="Azure DevOps Learning Hub home page, headed Learn Azure DevOps as one connected delivery system." loading="lazy" />
              </div>
              <div className="card-meta">
                <p className="card-status"><span className="dot" aria-hidden="true" />Live</p>
                <p className="card-index">04</p>
              </div>
              <h3>Azure DevOps Learning Hub</h3>
              <p>A practical learning resource for Boards, Repos and Pipelines.</p>
              <External className="text-link" href={AZURE}>Open the hub <Arrow /></External>
            </article>
          </div>
        </div>
      </section>

      <section className="contact" id="contact" aria-labelledby="contact-title">
        <div className="wrap contact-inner">
          <p className="kicker">05 · Open a channel</p>
          <h2 className="section-title" id="contact-title">Good work starts with a good question.</h2>
          <p className="lede">Interested in a project, an idea, or a conversation about working together?</p>
          <External className="button button-primary" href={LINKEDIN}>
            Start a conversation on LinkedIn <Arrow />
          </External>
          <External className="contact-url" href={LINKEDIN}>linkedin.com/in/dustin-s-ford</External>
          <p className="contact-note">For a résumé tailored to a role, request it on LinkedIn.</p>
        </div>
      </section>
    </>
  );
}

function NotFound() {
  return (
    <section className="not-found">
      <div className="wrap">
        <p className="kicker">404</p>
        <h1 className="section-title">Page not found.</h1>
        <p className="lede">That address doesn’t lead to a page in this portfolio.</p>
        <a className="button button-primary" href="/">Return home <Arrow /></a>
      </div>
    </section>
  );
}

function cubicBezier(x1, y1, x2, y2) {
  const A = (a, b) => 1 - 3 * b + 3 * a;
  const B = (a, b) => 3 * b - 6 * a;
  const C = (a) => 3 * a;
  const sample = (t, a, b) => ((A(a, b) * t + B(a, b)) * t + C(a)) * t;
  const slope = (t, a, b) => 3 * A(a, b) * t * t + 2 * B(a, b) * t + C(a);
  return (x) => {
    let t = x;
    for (let i = 0; i < 6; i += 1) {
      const s = slope(t, x1, x2);
      if (Math.abs(s) < 1e-4) break;
      t = Math.min(1, Math.max(0, t - (sample(t, x1, x2) - x) / s));
    }
    return sample(t, y1, y2);
  };
}

const easeOut = cubicBezier(0.16, 1, 0.3, 1);

function formatStat(node, amount, second) {
  if (node.dataset.countB) return `${Math.round(amount)} / ${Math.round(second)}`;
  const prefix = node.dataset.prefix || '';
  const suffix = node.dataset.suffix || '';
  const rounded = Math.round(amount);
  const body = node.dataset.group === 'true' ? rounded.toLocaleString('en-US') : String(rounded);
  return `${prefix}${body}${suffix}`;
}

function Motion() {
  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const fine = window.matchMedia('(pointer: fine)').matches;
    const cleanups = [];

    const button = document.querySelector('.menu-button');
    const nav = document.getElementById('site-nav');
    if (button && nav) {
      const setOpen = (open) => {
        nav.classList.toggle('is-open', open);
        button.setAttribute('aria-expanded', open ? 'true' : 'false');
        button.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
      };
      const onButton = () => {
        const open = button.getAttribute('aria-expanded') !== 'true';
        setOpen(open);
        if (open) nav.querySelector('a')?.focus();
      };
      const onKey = (event) => {
        if (event.key === 'Escape' && button.getAttribute('aria-expanded') === 'true') {
          setOpen(false);
          button.focus();
        }
      };
      const onNav = (event) => {
        if (event.target.closest('a')) setOpen(false);
      };
      const onResize = () => {
        if (window.innerWidth >= 980) setOpen(false);
      };
      button.addEventListener('click', onButton);
      document.addEventListener('keydown', onKey);
      nav.addEventListener('click', onNav);
      window.addEventListener('resize', onResize);
      cleanups.push(() => {
        button.removeEventListener('click', onButton);
        document.removeEventListener('keydown', onKey);
        nav.removeEventListener('click', onNav);
        window.removeEventListener('resize', onResize);
      });
    }

    const hero = document.querySelector('.hero');
    if (hero && fine && !reduce) {
      const move = (event) => {
        if (event.pointerType && event.pointerType !== 'mouse') return;
        const rect = hero.getBoundingClientRect();
        hero.style.setProperty('--px', `${event.clientX - rect.left}px`);
        hero.style.setProperty('--py', `${event.clientY - rect.top}px`);
        hero.classList.add('is-pointer');
      };
      const leave = () => hero.classList.remove('is-pointer');
      hero.addEventListener('pointermove', move);
      hero.addEventListener('pointerleave', leave);
      cleanups.push(() => {
        hero.removeEventListener('pointermove', move);
        hero.removeEventListener('pointerleave', leave);
      });
    }

    const consoleEl = document.querySelector('.console');
    if (consoleEl && !reduce) {
      const nodes = [...consoleEl.querySelectorAll('[data-count]')];
      let frame = 0;
      let started = false;
      const start = () => {
        if (started) return;
        started = true;
        const origin = performance.now();
        nodes.forEach((node) => {
          node.textContent = formatStat(node, 0, 0);
        });
        const step = (now) => {
          let done = true;
          nodes.forEach((node) => {
            const delay = Number(node.dataset.delay || 0);
            const progress = Math.min(1, Math.max(0, (now - origin - delay) / 1200));
            if (progress < 1) done = false;
            const eased = easeOut(progress);
            const end = Number(node.dataset.count);
            const endB = Number(node.dataset.countB || 0);
            node.textContent = progress >= 1 ? node.dataset.final : formatStat(node, end * eased, endB * eased);
          });
          if (!done) frame = requestAnimationFrame(step);
        };
        frame = requestAnimationFrame(step);
      };
      const visible = () => {
        const rect = consoleEl.getBoundingClientRect();
        const shown = Math.min(rect.bottom, window.innerHeight) - Math.max(rect.top, 0);
        return rect.height > 0 && shown / rect.height >= 0.4;
      };
      if (visible()) start();
      const observer = new IntersectionObserver((entries) => {
        if (entries.some((entry) => entry.isIntersecting && entry.intersectionRatio >= 0.4)) {
          start();
          observer.disconnect();
        }
      }, {threshold: [0.4, 0.75, 1]});
      observer.observe(consoleEl);
      cleanups.push(() => {
        observer.disconnect();
        cancelAnimationFrame(frame);
      });
    }

    const prime = document.querySelector('[data-tilt]');
    if (prime && fine && !reduce) {
      const move = (event) => {
        if (event.pointerType && event.pointerType !== 'mouse') return;
        const rect = prime.getBoundingClientRect();
        const px = (event.clientX - rect.left) / rect.width - 0.5;
        const py = (event.clientY - rect.top) / rect.height - 0.5;
        prime.classList.add('is-tilting');
        prime.style.transform = `perspective(900px) rotateX(${(-py * 16).toFixed(2)}deg) rotateY(${(px * 16).toFixed(2)}deg)`;
      };
      const leave = () => {
        prime.classList.remove('is-tilting');
        prime.style.transform = 'perspective(900px) rotateX(0deg) rotateY(0deg)';
      };
      prime.addEventListener('pointermove', move);
      prime.addEventListener('pointerleave', leave);
      cleanups.push(() => {
        prime.removeEventListener('pointermove', move);
        prime.removeEventListener('pointerleave', leave);
      });
    }

    if (!reduce && !CSS.supports('animation-timeline', 'view()')) {
      const rows = [...document.querySelectorAll('.timeline .role')];
      const rail = document.querySelector('.rail-fill');
      const onScroll = () => {
        const mid = window.innerHeight / 2;
        let current = null;
        let best = Infinity;
        rows.forEach((row) => {
          const rect = row.getBoundingClientRect();
          if (rect.bottom < 0 || rect.top > window.innerHeight) return;
          const distance = Math.abs((rect.top + rect.bottom) / 2 - mid);
          if (distance < best) {
            best = distance;
            current = row;
          }
        });
        rows.forEach((row) => row.classList.toggle('is-current', row === current));
        const section = document.querySelector('.timeline-layout');
        if (rail && section) {
          const rect = section.getBoundingClientRect();
          const progress = Math.min(1, Math.max(0.08, (mid - rect.top) / rect.height));
          rail.style.transform = `scaleY(${progress})`;
          rail.style.transformOrigin = 'top center';
          rail.style.height = '100%';
        }
      };
      onScroll();
      window.addEventListener('scroll', onScroll, {passive: true});
      cleanups.push(() => window.removeEventListener('scroll', onScroll));
    } else if (!reduce) {
      const rows = [...document.querySelectorAll('.timeline .role')];
      const onScroll = () => {
        const mid = window.innerHeight / 2;
        let current = null;
        let best = Infinity;
        rows.forEach((row) => {
          const rect = row.getBoundingClientRect();
          if (rect.bottom < 0 || rect.top > window.innerHeight) return;
          const distance = Math.abs((rect.top + rect.bottom) / 2 - mid);
          if (distance < best) {
            best = distance;
            current = row;
          }
        });
        rows.forEach((row) => row.classList.toggle('is-current', row === current));
      };
      window.addEventListener('scroll', onScroll, {passive: true});
      cleanups.push(() => window.removeEventListener('scroll', onScroll));
    }

    return () => cleanups.forEach((fn) => fn());
  }, []);
  return null;
}

export function App({path: givenPath}) {
  let path = givenPath || (typeof window !== 'undefined' ? window.location.pathname : '/');
  if (path !== '/' && !path.endsWith('/')) path += '/';
  const home = path === '/';
  return (
    <>
      <a className="skip-link" href="#content">Skip to content</a>
      <Header />
      <main id="content" tabIndex="-1">
        {home ? <Home /> : <NotFound />}
      </main>
      <Footer />
      <Motion />
    </>
  );
}
