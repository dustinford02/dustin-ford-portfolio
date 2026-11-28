import React, {useEffect, useState} from 'react';
import article from './article.json';
import {Bio} from './Bio.jsx';
import bio from './bio.json';
import {HeroField} from './components/HeroField.jsx';
import {Picture} from './components/Picture.jsx';

const links = {
  linkedin: 'https://www.linkedin.com/in/dustin-s-ford/',
  github: 'https://github.com/dustinford02',
  orcid: 'https://orcid.org/0009-0003-8272-0473',
};

export const routes = ['/','/bio/','/work/','/about/','/writing/','/resume/','/contact/','/work/operating-beat/','/work/servicenow/','/work/learning-hub/','/writing/operating-beat/','/privacy/'];
export const titles = {
  '/': 'Dustin S. Ford — Programs, learning & technology',
  '/bio/': 'Bio — Dustin S. Ford',
  '/work/': 'Selected work — Dustin S. Ford',
  '/about/': 'About — Dustin S. Ford',
  '/writing/': 'Writing & speaking — Dustin S. Ford',
  '/resume/': 'Résumé — Dustin S. Ford',
  '/contact/': 'Contact — Dustin S. Ford',
  '/work/operating-beat/': 'Operating BEAT — Dustin S. Ford',
  '/work/servicenow/': 'ServiceNow Safety Issue Tracking — Dustin S. Ford',
  '/work/learning-hub/': 'Azure DevOps Learning Hub — Dustin S. Ford',
  '/writing/operating-beat/': 'Operating BEAT: preserved article — Dustin S. Ford',
  '/privacy/': 'Privacy — Dustin S. Ford',
};

/* Published, finished work (content carried over unchanged from the R3 site). */
const projects = [
  {id:'01', key:'operating-beat', type:'Framework', label:'Personal framework · Concept stage', title:'The Operating BEAT framework', description:'An approach to examining acquisition timelines through the clock, the barrier, and the possible lever.', image:'presentation.jpg', alt:'Dustin presenting beside a projected framework diagram.', tags:['Acquisition thinking','Framework design']},
  {id:'02', key:'servicenow', type:'Application', label:'Self-directed laboratory project', title:'ServiceNow Safety Issue Tracking', description:'Exploring a safety reporting workflow, custom tables, roles, and access controls in a personal learning environment.', image:'servicenow.png', alt:'The Safety Issue Tracking browser-based access control simulator.', tags:['Workflow design','ServiceNow']},
  {id:'03', key:'learning-hub', type:'Learning', label:'Interactive learning resource', title:'Azure DevOps Learning Hub', description:'A connected way to explore a delivery platform, practice decisions, and make the learning stick.', image:'learning-hub.png', alt:'The Azure DevOps Learning Hub start page.', tags:['Learning experience','Technology']},
];

/*
  In-progress work. Wording follows the Figma concept (FIGMA_CONCEPT_2026-11-28.md).
  `todo` strings are PLACEHOLDERS for Dustin to fill in; they render in a dashed "placeholder" style.
*/
const lab = [
  {key:'quest-prime', label:'Meta Quest · Unity 6', title:'Quest Prime', text:'A Meta Quest VR/AI assistant built in Unity 6.', todo:'[Add a one-sentence summary of what it does]', tags:['VR / AI assistant','Unity 6'], status:'In progress'},
  {key:'agents', label:'AI operations', title:'AI agent fleet', text:'Running and coordinating a fleet of AI agents, working with Cloudflare AI Gateway.', todo:'[Add what the fleet does]', tags:['AI agents','Cloudflare AI Gateway'], status:'Running'},
  {key:'security', label:'Continuing learning', title:'Cybersecurity study', text:'Ongoing cybersecurity study.', todo:'[Add focus area, labs or write-ups]', tags:['Security','Learning'], status:'Studying'},
];

function Placeholder({children}){ return <span className="placeholder" title="Placeholder — Dustin to fill in">{children}</span>; }

const nav = [['Bio','/bio/'],['Work','/work/'],['About','/about/'],['Writing','/writing/'],['Résumé','/resume/'],['Contact','/contact/']];

function External({href, children, className=''}){
  return <a href={href} className={className} target="_blank" rel="noreferrer">{children}<span className="sr-only"> (opens in a new tab)</span></a>;
}
function Arrow(){ return <span className="arrow" aria-hidden="true">→</span>; }
function Eyebrow({children}){ return <p className="eyebrow">{children}</p>; }

function Header({path}){
  const [open, setOpen] = useState(false);
  return <header className="site-header">
    <div className="header-inner">
      <a className="wordmark" href="/" aria-label="Dustin S. Ford home"><span className="wordmark-mark" aria-hidden="true"><svg viewBox="0 0 32 32" width="28" height="28"><circle cx="16" cy="16" r="8" fill="none" stroke="currentColor" strokeWidth="2"/><ellipse cx="16" cy="16" rx="14" ry="5.5" fill="none" stroke="currentColor" strokeWidth="1.6" transform="rotate(-24 16 16)"/><circle cx="28" cy="10.5" r="2" fill="currentColor"/></svg></span><span>Dustin S. Ford</span></a>
      <button className="menu-button" aria-expanded={open} aria-controls="main-nav" onClick={()=>setOpen(!open)}><span className="menu-icon" aria-hidden="true"/>{open ? 'Close' : 'Menu'}</button>
      <nav id="main-nav" aria-label="Main navigation" className={open ? 'is-open' : ''}>
        {nav.map(([label,url]) => <a key={url} href={url} aria-current={path.startsWith(url) ? 'page' : undefined}>{label}</a>)}
        <a className="nav-cta" href="/contact/">Let’s connect</a>
      </nav>
    </div>
  </header>;
}

function Footer(){
  return <footer className="footer">
    <div className="footer-inner">
      <div>
        <a className="wordmark" href="/"><span className="wordmark-mark" aria-hidden="true"><svg viewBox="0 0 32 32" width="28" height="28"><circle cx="16" cy="16" r="8" fill="none" stroke="currentColor" strokeWidth="2"/><ellipse cx="16" cy="16" rx="14" ry="5.5" fill="none" stroke="currentColor" strokeWidth="1.6" transform="rotate(-24 16 16)"/><circle cx="28" cy="10.5" r="2" fill="currentColor"/></svg></span><span>Dustin S. Ford</span></a>
        <p className="footer-tag">Clarity in complexity.</p>
      </div>
      <div className="footer-links">
        <External href={links.linkedin}>LinkedIn</External>
        <External href={links.github}>GitHub</External>
        <External href={links.orcid}>ORCID</External>
      </div>
    </div>
    <div className="footer-bottom">
      <span className="mono">© 2026 Dustin S. Ford</span>
      <span className="footer-nav mono"><a href="/bio/">Bio</a><a href="/privacy/">Privacy</a><a href="#top">Back to top</a></span>
    </div>
  </footer>;
}

function Intro({eyebrow, title, children, className=''}){
  return <div className={'page-intro '+className}>
    <Eyebrow>{eyebrow}</Eyebrow>
    <h1>{title}</h1>
    {children && <div className="intro-copy">{children}</div>}
  </div>;
}

function Tags({items}){ return <ul className="tags" aria-label="Topics">{items.map(t => <li key={t}>{t}</li>)}</ul>; }

function ProjectCards({items=projects, headingLevel='h3', before=null}){
  const Heading = headingLevel;
  return <div className="project-grid">
    {before}
    {items.map(p => <article className="project-card reveal" key={p.key}>
      <a className="project-media" href={'/work/'+p.key+'/'} tabIndex={-1} aria-hidden="true">
        <Picture src={'/media/'+p.image} sizes="(min-width:1100px) 400px, (min-width:760px) 50vw, 100vw" alt="" loading="lazy" decoding="async" width="800" height="500"/>
        <span className="project-number">{p.id}</span>
      </a>
      <div className="project-body">
        <p className="project-label">{p.label}</p>
        <Heading><a className="stretched" href={'/work/'+p.key+'/'}>{p.title}</a></Heading>
        <p>{p.description}</p>
        <Tags items={p.tags}/>
        <span className="project-action" aria-hidden="true">View case study <Arrow/></span>
      </div>
    </article>)}
  </div>;
}

function LabCards({headingLevel='h3'}){
  const Heading = headingLevel;
  return lab.map(item => <article className={'project-card lab-card reveal lab-'+item.key} key={item.key}>
    <div className="project-media media-placeholder" aria-hidden="true"><span>[Add project screenshot]</span></div>
    <div className="project-body">
      <div className="lab-top"><p className="project-label">{item.label}</p><span className="status"><span className="status-dot" aria-hidden="true"/>{item.status}</span></div>
      <Heading>{item.title}</Heading>
      <p>{item.text} <Placeholder>{item.todo}</Placeholder></p>
      <Tags items={item.tags}/>
      <span className="project-action muted-action">Case study coming soon</span>
    </div>
  </article>);
}

function ContactBand({withLinks=false}){
  return <section className="contact-band reveal">
    <Eyebrow>The next conversation</Eyebrow>
    <h2>Good work starts with a good question.</h2>
    <p>Interested in a project, an idea, or a conversation about working together?</p>
    {withLinks && <div className="contact-links">
      {[['LinkedIn',links.linkedin,'linkedin.com/in/dustin-s-ford'],['GitHub',links.github,'github.com/dustinford02'],['ORCID',links.orcid,'orcid.org/0009-0003-8272-0473']].map(([n,h,u]) => <External key={n} href={h} className="contact-link"><span><strong>{n}</strong><span className="mono url">{u}</span></span><span className="arrow-ur" aria-hidden="true">↗</span></External>)}
    </div>}
    <div className="actions"><a className="button" href="/contact/">Let’s connect</a></div>
  </section>;
}

function Home(){
  return <>
    <section className="hero">
      <div className="hero-copy">
        <Eyebrow>Quest Prime · AI agent fleet · Cybersecurity</Eyebrow>
        {/* NEEDS DUSTIN'S OK: "Now in 3D." and the intro sentence below are new copy from the Figma concept. */}
        <h1>Clarity in complexity. <span className="accent-line">Now in 3D.</span></h1>
        <p className="hero-description">I’m Dustin S. Ford. I build Quest Prime, a Meta Quest VR/AI assistant, run a fleet of AI agents, and study cybersecurity — bringing 20 years of Navy operations and project leadership to the work.</p>
        <div className="actions">
          <a className="button" href="/work/">Explore my work</a>
          <a className="button secondary" href="/bio/">Meet Dustin</a>
        </div>
        <ul className="chips" aria-label="Tools and platforms">{['Unity 6','Meta Quest','WebXR / three.js','Cloudflare AI Gateway'].map(c => <li key={c}>{c}</li>)}</ul>
      </div>
      <div className="hero-visual"><HeroField/></div>
    </section>

    <section className="band" id="work">
      <div className="band-inner">
        <div className="section-heading reveal">
          <div><Eyebrow>Selected work</Eyebrow><h2>Case studies.</h2></div>
          <a className="text-link" href="/work/">View all work <Arrow/></a>
        </div>
        <ProjectCards before={<LabCards/>}/>
      </div>
    </section>

    <section className="section home-about reveal">
      <div className="home-about-media"><Picture className="about-portrait" src="/media/dustin-ford.jpg" sizes="(min-width:900px) 380px, 100vw" alt="Portrait of Dustin S. Ford." width="550" height="660" loading="lazy" decoding="async"/></div>
      <div>
        <Eyebrow>Meet Dustin</Eyebrow>
        <h2>People. Systems. The space between.</h2>
        <p className="lead">I’m a Navy veteran, project leader and lifelong learner. I served in the U.S. Navy from 2002 to 2022 and finished as a Chief Air Traffic Controller.</p>
        <p>My civilian work at GovCIO moved from instructional development into curriculum management and project leadership. I’m especially curious about how people learn, how teams improve and how technology — from VR to AI agents — can make complex work easier to understand.</p>
        <a className="text-link" href="/bio/">Read the full bio <Arrow/></a>
      </div>
    </section>
    <section className="principles reveal" aria-label="How I work">
      {bio.principles.map((p,i) => <article key={p.title}><span className="mono">0{i+1}</span><h3>{p.title}</h3><p>{p.text}</p></article>)}
    </section>
    <ContactBand withLinks/>
  </>;
}

function Work(){
  const [filter, setFilter] = useState('All work');
  const items = projects.filter(p => filter === 'All work' || p.type === filter);
  return <>
    <Intro eyebrow="The portfolio" title={<>Ideas, explored. <em>Work, shared.</em></>}>
      <p>Three different ways to turn curiosity into something people can explore: a framework, a laboratory application, and a learning resource — plus what’s in the lab right now.</p>
    </Intro>
    <div className="filters" aria-label="Filter projects">
      {['All work','Framework','Application','Learning'].map(f => <button key={f} aria-pressed={filter===f} onClick={()=>setFilter(f)}>{f}</button>)}
    </div>
    <p className="sr-only" aria-live="polite">{items.length} projects shown</p>
    <ProjectCards items={items} headingLevel="h2"/>
    <section className="section">
      <div className="section-heading reveal">
        <div><Eyebrow>In the lab</Eyebrow><h2>Work in <em>progress.</em></h2></div>
        <p>Projects that are still being built. Case studies will follow as each one matures.</p>
      </div>
      <div className="project-grid"><LabCards/></div>
    </section>
    <ContactBand/>
  </>;
}

function About(){
  return <>
    <Intro eyebrow="Meet Dustin" title={<>People. Systems. <em>The space between.</em></>}>
      <p>I’m Dustin S. Ford. My interests connect the way people work, the systems they use, and the learning that helps them move forward.</p>
    </Intro>
    <section className="about-grid reveal">
      <Picture className="about-portrait" sizes="(min-width:900px) 460px, 100vw" src="/media/dustin-ford.jpg" alt="Portrait of Dustin S. Ford." width="550" height="660" decoding="async"/>
      <div className="prose">
        <Eyebrow>A practical kind of curiosity</Eyebrow>
        <h2>Start with the question.</h2>
        <p>What is creating friction? What does the person doing the work need? What would make the next decision clearer?</p>
        <p>Those questions connect the work I share here. Operating BEAT explores acquisition timelines. The ServiceNow project is a hands-on laboratory for workflows and access controls. The Azure DevOps Learning Hub makes a technical platform easier to approach.</p>
        <p>The same questions now drive my newer work: Quest Prime, a VR assistant for Meta Quest; a fleet of AI agents running through Cloudflare AI Gateway; and ongoing cybersecurity studies.</p>
        <p>Each project gives you a different view of how I think, what I’m exploring, and what I choose to make available for others to use and discuss.</p>
        <a className="text-link" href="/work/">See the work behind the introduction</a>
      </div>
    </section>
    <figure className="wide-photo reveal">
      <Picture src="/media/presentation.jpg" sizes="(min-width:1240px) 1180px, 100vw" alt="Dustin presenting to an audience beside a framework diagram." width="2506" height="989" loading="lazy" decoding="async"/>
      <figcaption>Sharing an idea is an invitation to examine it together.</figcaption>
    </figure>
    <ContactBand/>
  </>;
}

function DocumentLinks(){
  return <div className="document-list">
    <a href="/downloads/operating-beat-presentation.pdf" download>
      <span className="doc-icon" aria-hidden="true">PDF</span>
      <div><h3>Session presentation</h3><p>From Red Tape to Red Bows: Urgent Defense Acquisition Transformation</p></div>
      <span className="doc-meta">24 pages · Download</span>
    </a>
    <a href="/downloads/operating-beat-author-paper.pdf" download>
      <span className="doc-icon" aria-hidden="true">PDF</span>
      <div><h3>Author’s paper</h3><p>The accompanying paper, preserved in its original form.</p></div>
      <span className="doc-meta">14 pages · Download</span>
    </a>
  </div>;
}

function Breadcrumb({href, label, current}){
  return <nav className="breadcrumb" aria-label="Breadcrumb"><a href={href}>{label}</a><span aria-hidden="true">/</span><span aria-current="page">{current}</span></nav>;
}

function CaseFacts({rows}){
  return <dl className="case-facts">{rows.map(([k,v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>;
}

function Beat(){
  const [tab, setTab] = useState(0);
  const panels = [
    {name:'The clock', title:'Which interval are we examining?', text:'The framework distinguishes Procurement Administrative Lead Time (PALT) from First Delivery (FD). The starting question is which interval a particular delay belongs to.', detail:'PALT: solicitation release to award. First Delivery: funded go-ahead to first user-available capability. These are the definitions used in the published framework.'},
    {name:'The barrier', title:'What is affecting that interval?', text:'The framework asks whether a barrier is structural, organizational, or related to integration. Naming the barrier helps make the question specific.', detail:'The aim is to connect an observed issue with the clock it affects, rather than treating every delay as the same problem.'},
    {name:'The lever', title:'What adjustment could be explored?', text:'The framework considers practical adjustments using existing authority, with evidence and a defined timebox.', detail:'These are proposed lines of inquiry. This portfolio does not claim that the framework has been piloted or has produced measured results.'},
  ];
  return <>
    <Breadcrumb href="/work/" label="Selected work" current="Operating BEAT"/>
    <Intro eyebrow="Case study · Personal framework · Concept stage" title={<>Operating BEAT. <em>A clearer question about time.</em></>}>
      <p>A personal framework for examining acquisition and delivery timelines through the clock, the barrier, and the possible lever.</p>
    </Intro>
    <CaseFacts rows={[['Type','Personal framework'],['Stage','Concept — never piloted'],['Format','Article, paper, presentation'],['Focus','Acquisition timelines']]}/>
    <div className="status-note"><strong>A note from the author</strong><p>Operating BEAT is my personal framework. It has never been actualized or piloted.</p></div>
    <figure className="wide-photo">
      <Picture src="/media/presentation.jpg" sizes="(min-width:1240px) 1180px, 100vw" alt="Dustin presenting beside a projected framework diagram." width="2506" height="989" decoding="async"/>
      <figcaption>Exploring the framework through a presentation and accompanying paper.</figcaption>
    </figure>
    <section className="framework-section">
      <div>
        <Eyebrow>Explore the idea</Eyebrow>
        <h2>Three questions. <em>One line of inquiry.</em></h2>
        <p>The publication organizes the approach around three elements. Select each to explore its role.</p>
      </div>
      <div className="framework-panel">
        <div role="tablist" aria-label="Elements of Operating BEAT">
          {panels.map((p,i) => <button key={p.name} id={'tab-'+i} role="tab" aria-selected={tab===i} aria-controls={'panel-'+i} tabIndex={tab===i?0:-1} onClick={()=>setTab(i)} onKeyDown={e=>{let n;if(e.key==='ArrowRight')n=(i+1)%3;if(e.key==='ArrowLeft')n=(i+2)%3;if(e.key==='Home')n=0;if(e.key==='End')n=2;if(n!==undefined){e.preventDefault();setTab(n);document.getElementById('tab-'+n)?.focus();}}}><span aria-hidden="true">0{i+1}</span>{p.name}</button>)}
        </div>
        {panels.map((panel,i) => <div key={panel.name} id={'panel-'+i} role="tabpanel" aria-labelledby={'tab-'+i} tabIndex="0" hidden={tab!==i}>
          <h3>{panel.title}</h3><p>{panel.text}</p><p className="muted">{panel.detail}</p>
        </div>)}
      </div>
    </section>
    <section className="resources">
      <Eyebrow>Read the source material</Eyebrow>
      <h2>The thinking, in full.</h2>
      <p className="section-description">Original documents, available here independently of the former publication website. Historical wording in the source materials should be read alongside the author’s status note above.</p>
      <DocumentLinks/>
      <a className="text-link" href="/writing/operating-beat/">Read the preserved article and author statement</a>
    </section>
    <ContactBand/>
  </>;
}

function ProjectDetail({kind}){
  const p = projects.find(p => p.key === kind);
  const sn = kind === 'servicenow';
  return <>
    <Breadcrumb href="/work/" label="Selected work" current={sn ? 'ServiceNow' : 'Learning Hub'}/>
    <Intro eyebrow={'Case study · '+p.label} title={p.title}><p>{p.description}</p></Intro>
    <CaseFacts rows={[['Type', sn ? 'Personal laboratory application' : 'Interactive learning resource'],['Focus', sn ? 'Workflow, roles, access control' : 'Understanding, practice, recall'],['Platform', sn ? 'ServiceNow Personal Developer Instance' : 'Azure DevOps'],['Source', <External key="src" href={sn ? 'https://github.com/dustinford02/servicenow-safety-app' : 'https://github.com/dustinford02/azure-devops-learning-hub'}>GitHub</External>]]}/>
    <div className="project-detail-image"><Picture src={'/media/'+p.image} sizes="(min-width:1240px) 1180px, 100vw" alt={p.alt} width="1400" height="850" decoding="async"/></div>
    <section className="detail-layout">
      <div className="case-step"><Eyebrow>01 · The idea</Eyebrow><h2>{sn ? 'Learning by building.' : 'A platform, made approachable.'}</h2></div>
      <div className="prose">
        <p>{sn ? 'Safety Issue Tracking explores how a scoped application can organize a reporting workflow in ServiceNow. The published project documents custom tables, roles, and record and field access controls in a Personal Developer Instance.' : 'The Azure DevOps Learning Hub introduces the platform as a connected delivery system. It combines a guided path, visual maps, a glossary, practice activities, and links to official Microsoft learning resources.'}</p>
      </div>
      <div className="case-step"><Eyebrow>02 · Explore it</Eyebrow><h2>{sn ? 'What to look for' : 'What you can explore'}</h2></div>
      <div className="prose">
        <p>{sn ? 'Follow the public project overview to see the application’s structure and learning scope, or open the browser demonstration to explore the sample experience.' : 'Start with the workflow pictures, move through the guided lessons, and use the practice activities to check understanding. Learning progress is stored locally by the learning hub in the visitor’s browser.'}</p>
        <div className="actions">
          <External className="button" href={sn ? 'https://dustinford02.github.io/servicenow-safety-app/demo/' : 'https://dustinford02.github.io/azure-devops-learning-hub/'}>{sn ? 'Explore the demo' : 'Open the learning hub'}</External>
          <External className="text-link" href={sn ? 'https://dustinford02.github.io/servicenow-safety-app/' : 'https://github.com/dustinford02/azure-devops-learning-hub'}>{sn ? 'Read project overview' : 'View the project source'}</External>
        </div>
      </div>
      <div className="case-step"><Eyebrow>03 · Context</Eyebrow><h2>{sn ? 'Project context' : 'Resource context'}</h2></div>
      <div className="status-note">
        <p>{sn ? 'This is self-directed laboratory work for learning and demonstration. It does not represent a production deployment or client work.' : 'This is a personal learning resource. Official Microsoft documentation remains the authority for product behavior and training.'}</p>
      </div>
    </section>
    <ContactBand/>
  </>;
}

function Writing(){
  return <>
    <Intro eyebrow="Writing & speaking" title={<>Share the idea. <em>Open the conversation.</em></>}>
      <p>A home for the Operating BEAT publication, its accompanying paper, and the presentation behind the discussion.</p>
    </Intro>
    <section className="writing-feature reveal">
      <Picture src="/media/presentation.jpg" sizes="(min-width:960px) 640px, 100vw" alt="Dustin presenting beside a projected diagram." width="900" height="500" decoding="async"/>
      <div>
        <Eyebrow>Featured publication</Eyebrow>
        <h2>Improving Acquisition Timelines with the Operating BEAT Framework</h2>
        <p>The original article and author statement, preserved for reading alongside a current note on the framework’s status.</p>
        <a className="button" href="/writing/operating-beat/">Read the article <Arrow/></a>
      </div>
    </section>
    <section className="resources">
      <Eyebrow>The complete materials</Eyebrow>
      <h2>Take the thinking with you.</h2>
      <DocumentLinks/>
    </section>
    <ContactBand/>
  </>;
}

function Article(){
  return <>
    <Breadcrumb href="/writing/" label="Writing & speaking" current="Preserved publication"/>
    <Intro eyebrow="Preserved publication" title={article.title}><p>Original publication: GovCIO. Preserved October 13, 2026.</p></Intro>
    <div className="archive-notice">
      <strong>Read this historical text with the author’s clarification.</strong>
      <p>Operating BEAT belongs to Dustin Ford and has never been actualized or piloted. The original article’s wording, including its statement about application, is reproduced below for preservation. Historical employment descriptions and contact information are part of that original publication.</p>
      <a href="/work/operating-beat/">See the current framework overview</a>
    </div>
    <div className="article-layout">
      <aside className="article-aside">
        <Eyebrow>In this article</Eyebrow>
        {article.blocks.filter(b => b.tag === 'h2').map((b,i) => <a key={i} href={'#section-'+i}>{b.text}</a>)}
        <a href="/downloads/operating-beat-presentation.pdf" download>Download presentation</a>
        <a href="/downloads/operating-beat-author-paper.pdf" download>Download author’s paper</a>
        <External href={article.originalUrl}>Original publication link</External>
      </aside>
      <article className="article-body">
        {(() => { let h = 0; return article.blocks.map((b,i) => {
          if (b.tag === 'h2') return <h2 id={'section-'+h++} key={i}>{b.text}</h2>;
          if (b.tag === 'ul') { const List = b.ordered ? 'ol' : 'ul'; return <List key={i}>{b.items.map((item,j) => <li key={j} dangerouslySetInnerHTML={{__html:item}}/>)}</List>; }
          return <p key={i} dangerouslySetInnerHTML={{__html:b.html||b.text}}/>;
        }); })()}
        <div className="article-end"><strong>End of preserved article.</strong><p>The source documents remain available in their original form below.</p></div>
      </article>
    </div>
    <section className="resources"><h2>Original downloads.</h2><DocumentLinks/></section>
  </>;
}

function Resume(){
  return <>
    <Intro eyebrow="Résumé & professional context" title={<>Start with the work. <em>Continue the conversation.</em></>}>
      <p>For a current résumé tailored to a role or opportunity, connect with me on LinkedIn.</p>
      <div className="actions">
        <External href={links.linkedin} className="button">Request my résumé on LinkedIn</External>
        <a href="/work/" className="text-link">Explore selected work</a>
      </div>
    </Intro>
    <section className="resume-grid reveal">
      <div><Eyebrow>What this portfolio explores</Eyebrow><h2>A connected set <em>of interests.</em></h2></div>
      <div className="simple-rows">
        <div><h3>Programs & processes</h3><p>Questions about timelines, barriers, and the structure of work.</p></div>
        <div><h3>People & learning</h3><p>Resources that make technical ideas easier to understand and discuss.</p></div>
        <div><h3>Technology & workflows</h3><p>Hands-on exploration through a ServiceNow laboratory project and an interactive learning hub.</p></div>
        <div><h3>Spatial computing & AI</h3><p>Quest Prime, WebXR experiments, and a fleet of AI agents running through Cloudflare AI Gateway.</p></div>
      </div>
    </section>
    <section className="resume-note">
      <h2>The context behind each project matters.</h2>
      <p>Project pages identify what each work represents and where you can explore it further. The résumé conversation can bring that work into the context of a particular role.</p>
    </section>
  </>;
}

function Contact(){
  /* PLACEHOLDER: no public email is in the repo. If Dustin wants one, add a mailto: card here (no form, so no Turnstile needed). */
  const cards = [
    [links.linkedin, 'LinkedIn', 'Professional conversations, opportunities, and résumé requests.', 'Visit profile'],
    [links.github, 'GitHub', 'Explore the projects and the work behind them.', 'Explore projects'],
    [links.orcid, 'ORCID', 'My researcher identifier and public record.', 'Visit record'],
  ];
  return <>
    <Intro eyebrow="Let’s connect" title={<>A good conversation <em>can start here.</em></>}>
      <p>Have a question about the work, an idea to discuss, or an opportunity in mind? LinkedIn is the best place to start.</p>
      <External className="button" href={links.linkedin}>Connect on LinkedIn</External>
    </Intro>
    <section className="connect-links">
      {cards.map(([href,name,text,cta],i) => <External key={name} href={href} className="reveal">
        <span className="project-number">0{i+1}</span>
        <div><h2>{name}</h2><p>{text}</p></div>
        <span className="connect-cta">{cta} <Arrow/></span>
      </External>)}
    </section>
  </>;
}

function Privacy(){
  return <>
    <Intro eyebrow="A simple approach" title="Privacy."><p>This portfolio does not include advertising, a contact form, or tracking cookies. It uses privacy-first, cookie-free visitor counts.</p></Intro>
    <div className="prose privacy-copy">
      <h2>Browsing this site</h2>
      <p>The hosting provider may process standard technical information needed to serve and protect the website, such as IP addresses and request logs. This portfolio does not operate a visitor database.</p>
      <h2>Visitor counts</h2>
      <p>This site uses Cloudflare Web Analytics to count page views and measure how quickly pages load. It does not use cookies or local storage, does not fingerprint visitors, and is not used to identify individuals. Browsers or extensions that block it are respected.</p>
      <h2>External services</h2>
      <p>Links to LinkedIn, GitHub, ORCID, and other websites take you to services with their own privacy practices. The linked learning projects may store progress in your browser as described on those sites.</p>
      <h2>Downloads</h2>
      <p>The presentation and paper are provided as local PDF files. Historical descriptions inside preserved publications remain part of their original text.</p>
      <p>Last updated November 28, 2026.</p>
    </div>
  </>;
}

function NotFound(){
  return <Intro eyebrow="Page not found" title={<>Let’s find a <em>clearer path.</em></>}>
    <p>That address doesn’t lead to a page in this portfolio.</p>
    <a className="button" href="/">Return home</a>
  </Intro>;
}

/* Scroll-reveal for below-the-fold blocks only, so prerendered content never flashes or hides without JS.
   Anything at or above the viewport bottom (including after anchor jumps) is revealed on the next scroll/resize frame. */
function useReveal(path){
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let pending = [...document.querySelectorAll('.reveal')].filter(el => el.getBoundingClientRect().top > window.innerHeight * 0.92);
    pending.forEach(el => el.classList.add('reveal-pending'));
    let frame = 0;
    const check = () => {
      frame = 0;
      const limit = window.innerHeight * 0.92;
      pending = pending.filter(el => {
        if (el.getBoundingClientRect().top < limit) { el.classList.add('reveal-in'); el.classList.remove('reveal-pending'); return false; }
        return true;
      });
      if (!pending.length) stop();
    };
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(check); };
    const stop = () => { window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onScroll); cancelAnimationFrame(frame); };
    window.addEventListener('scroll', onScroll, {passive: true});
    window.addEventListener('resize', onScroll);
    return () => { stop(); pending.forEach(el => el.classList.remove('reveal-pending')); };
  }, [path]);
}

export function App({path: givenPath}){
  let path = givenPath || (typeof window !== 'undefined' ? window.location.pathname : '/');
  if (!path.endsWith('/')) path += '/';
  useReveal(path);
  const pages = {
    '/': <Home/>, '/bio/': <Bio/>, '/work/': <Work/>, '/about/': <About/>, '/writing/': <Writing/>, '/resume/': <Resume/>, '/contact/': <Contact/>,
    '/work/operating-beat/': <Beat/>, '/work/servicenow/': <ProjectDetail kind="servicenow"/>, '/work/learning-hub/': <ProjectDetail kind="learning-hub"/>,
    '/writing/operating-beat/': <Article/>, '/privacy/': <Privacy/>,
  };
  const content = pages[path] || <NotFound/>;
  return <>
    <a className="skip-link" href="#content">Skip to content</a>
    <div id="top"/>
    <Header path={path}/>
    <main id="content" className={'main' + (path === '/' ? ' is-home' : '')} tabIndex="-1">{content}</main>
    <Footer/>
  </>;
}
