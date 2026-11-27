import fs from 'node:fs/promises';
import path from 'node:path';
import {build} from 'vite';
await build({build:{ssr:'src/entry-server.jsx',outDir:'dist/ssr',emptyOutDir:true}});
const {render,routes,titles}=await import('../dist/ssr/entry-server.js');
const template=await fs.readFile('dist/client/index.html','utf8');
const siteUrl='https://dustin-ford-portfolio.dustinford02.workers.dev';
const escape=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const bioDescription='Meet Dustin S. Ford: Navy veteran, project leader and lifelong learner. A personal introduction to the experience, values and questions behind his approach to teamwork.';
for(const route of [...routes,'/404/']){
 const title=titles[route]||'Page not found — Dustin S. Ford';
 let html=template.replace('<div id="root"></div>',()=>`<div id="root">${render(route)}</div>`).replace(/<title>.*?<\/title>/,()=>`<title>${escape(title)}</title>`);
 html=html.replace(/<meta property="og:title" content="[^"]*"\s*\/>/,()=>`<meta property="og:title" content="${escape(title)}" />`);
 if(route==='/bio/'){
  html=html.replace(/<meta name="description" content="[^"]*"\s*\/>/,()=>`<meta name="description" content="${escape(bioDescription)}" />`).replace(/<meta property="og:description" content="[^"]*"\s*\/>/,()=>`<meta property="og:description" content="${escape(bioDescription)}" />`).replace(/<meta property="og:image" content="[^"]*"\s*\/>/,()=>`<meta property="og:image" content="${siteUrl}/media/bio-banner.png" />`);
 }
 html=html.replace('</head>',()=>`${route==='/404/'?'<meta name="robots" content="noindex, follow" />':`<link rel="canonical" href="${siteUrl}${route}" />`}\n</head>`);
 const file=route==='/404/'?'dist/client/404.html':path.join('dist/client',route.slice(1),'index.html');
 await fs.mkdir(path.dirname(file),{recursive:true});await fs.writeFile(file,html);
}
await fs.writeFile('dist/client/sitemap.xml',`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${routes.map(route=>`<url><loc>${siteUrl}${route}</loc></url>`).join('\n')}\n</urlset>\n`);
await fs.writeFile('dist/client/robots.txt',`User-agent: *\nAllow: /\nSitemap: ${siteUrl}/sitemap.xml\n`);
console.log(`Rendered ${routes.length} complete pages plus 404, including the new Bio.`);
