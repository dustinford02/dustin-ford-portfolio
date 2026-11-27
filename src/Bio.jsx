import React from 'react';
import bio from './bio.json';
import './bio.css';

export function Bio(){return <>
  <header className="page-intro bio-intro"><p className="eyebrow">A PERSONAL INTRODUCTION</p><h1>{bio.title}</h1><p className="bio-lead">{bio.intro}</p></header>
  <figure className="bio-banner"><img src="/media/bio-banner.png" width="2172" height="724" alt="Conceptual illustration connecting a naval horizon, a compass and a network of people in midnight blue, teal and brass." fetchPriority="high"/></figure>
  <section className="bio-layout" aria-label="Dustin’s biography">
    <div className="bio-letter prose"><h2>People first.<br/>Purpose always.</h2>{bio.paragraphs.map((p,i)=><p key={i}>{p}</p>)}<div className="actions"><a className="button" href="/contact/">Let’s connect</a><a className="text-link" href="/work/">Explore my work</a></div></div>
    <aside className="bio-aside" aria-label="A little more about Dustin"><figure><img src="/media/dustin-ford.jpg" width="650" height="760" alt="Dustin S. Ford, wearing a blue suit and bow tie." loading="lazy"/><figcaption>Dustin S. Ford</figcaption></figure><dl><dt>Service</dt><dd>U.S. Navy · 2002–2022<br/>Chief Air Traffic Controller</dd><dt>Business education</dt><dd>MBA · University of West Florida<br/>Conferred May 2024</dd><dt>Project management</dt><dd>PMP · Project Management Institute<br/>Awarded August 2024</dd></dl><a className="text-link" href="/writing/">Writing & speaking</a></aside>
  </section>
  <section className="bio-principles"><p className="eyebrow">HOW I HOPE WE’LL WORK TOGETHER</p><div>{bio.principles.map(p=><article key={p.title}><h2>{p.title}</h2><p>{p.text}</p></article>)}</div></section>
</>}
