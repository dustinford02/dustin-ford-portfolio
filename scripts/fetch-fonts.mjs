import fs from 'node:fs/promises';
await fs.mkdir('public/fonts',{recursive:true});
const cssUrl='https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600&family=DM+Serif+Display&display=swap';
const response=await fetch(cssUrl,{headers:{'User-Agent':'Mozilla/5.0'}}); if(!response.ok)throw new Error('Font CSS '+response.status);
let css=await response.text(); const urls=[...new Set([...css.matchAll(/url\((https[^)]+)\)/g)].map(x=>x[1]))];
for(let i=0;i<urls.length;i++){const r=await fetch(urls[i]);if(!r.ok)throw new Error('Font '+r.status);const name='font-'+i+(urls[i].endsWith('.woff2')?'.woff2':'.ttf');await fs.writeFile('public/fonts/'+name,Buffer.from(await r.arrayBuffer()));css=css.split(urls[i]).join('/fonts/'+name)}
css=css.replaceAll("'DM Sans'","'Portfolio Sans'").replaceAll("'DM Serif Display'","'Portfolio Serif'");await fs.writeFile('public/fonts/fonts.css',css);
for(const family of ['dmsans','dmserifdisplay']){const r=await fetch('https://raw.githubusercontent.com/google/fonts/main/ofl/'+family+'/OFL.txt');if(!r.ok)throw new Error('License '+r.status);await fs.writeFile('public/fonts/'+family+'-OFL.txt',await r.text())}
await fs.writeFile('../review/font-sources.json',JSON.stringify({cssUrl,urls,license:'SIL Open Font License 1.1'},null,2));console.log('Downloaded '+urls.length+' local font files and licenses.');
