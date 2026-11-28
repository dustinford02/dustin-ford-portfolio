import React from 'react';
import bio from './bio.json';
import './bio.css';
import {Picture} from './components/Picture.jsx';

export function Bio(){return <>
  <header className="page-intro bio-intro"><p className="eyebrow">A personal introduction</p><h1>{bio.title}</h1><p className="bio-lead">{bio.intro}</p></header>
  <figure className="bio-banner reveal"><Picture src="/media/bio-banner.png" sizes="(min-width:1240px) 1180px, 100vw" width="2172" height="724" alt="Conceptual illustration connecting a naval horizon, a compass and a network of people in midnight blue, teal and brass." fetchPriority="high"/></figure>
  <section className="bio-layout" aria-label="Dustin’s biography">
    <div className="bio-letter prose"><h2>People first. <em>Purpose always.</em></h2>{bio.paragraphs.map((p,i)=><p key={i}>{p}</p>)}<div className="actions"><a className="button" href="/contact/">Let’s connect</a><a className="text-link" href="/work/">Explore my work</a></div></div>
    <aside className="bio-aside" aria-label="A little more about Dustin"><figure><Picture src="/media/dustin-ford.jpg" sizes="300px" width="650" height="760" alt="Dustin S. Ford, wearing a blue suit and bow tie." loading="lazy"/><figcaption>Dustin S. Ford</figcaption></figure><dl><dt>Service</dt><dd>U.S. Navy · 2002–2022<br/>Chief Air Traffic Controller</dd><dt>Business education</dt><dd>MBA · University of West Florida<br/>Conferred May 2024</dd><dt>Project management</dt><dd>PMP · Project Management Institute<br/>Awarded August 2024</dd></dl><a className="text-link" href="/writing/">Writing & speaking</a></aside>
  </section>
  <section className="bio-principles reveal"><p className="eyebrow">How I hope we’ll work together</p><div>{bio.principles.map(p=><article key={p.title}><h2>{p.title}</h2><p>{p.text}</p></article>)}</div></section>
</>}
