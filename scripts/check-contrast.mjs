import {readFileSync} from 'node:fs';

const tokens = JSON.parse(readFileSync(new URL('../design/tokens.json', import.meta.url), 'utf8'));
const pro = tokens.color.pro;
const lab = tokens.color.lab;
const status = tokens.status;

function hexToRgb(hex) {
  const h = hex.replace('#', '');
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
}
function linear(channel) {
  return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
}
function luminance(hex) {
  const [r, g, b] = hexToRgb(hex).map(linear);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function ratio(a, b) {
  const hi = Math.max(luminance(a), luminance(b));
  const lo = Math.min(luminance(a), luminance(b));
  return (hi + 0.05) / (lo + 0.05);
}

const floors = {body: 7, normal: 4.5, large: 3, nontext: 3};
const rows = [];
function add(mode, fg, bg, kind, use) {
  const value = ratio(fg, bg);
  rows.push({mode, fg, bg, kind, use, ratio: value, pass: value + 1e-9 >= floors[kind]});
}

const proBackgrounds = [['pro/bg', pro['pro/bg']], ['pro/surface', pro['pro/surface']], ['pro/raised', pro['pro/raised']]];
for (const [name, bg] of proBackgrounds) {
  add('pro', pro['pro/text'], bg, 'body', `text on ${name}`);
  add('pro', pro['pro/textSec'], bg, 'body', `secondary text on ${name}`);
  add('pro', pro['pro/muted'], bg, 'body', `muted text on ${name}`);
  add('pro', pro['pro/accent'], bg, 'normal', `accent on ${name}`);
  add('pro', pro['pro/accent2'], bg, 'normal', `org gold on ${name}`);
  add('pro', pro['pro/lineStrong'], bg, 'nontext', `line on ${name}`);
  add('pro', pro['pro/focus'], bg, 'nontext', `focus on ${name}`);
}
for (const [key, item] of Object.entries(status)) {
  add('pro', item.color, pro['pro/raised'], 'normal', `${item.word} outline on raised`);
  add('pro', item.color, pro['pro/bg'], 'normal', `${item.word} outline on bg`);
}
add('pro', pro['pro/accentInk'], pro['pro/accent'], 'normal', 'primary button');
add('pro', pro['pro/text'], pro['pro/bg'], 'normal', 'secondary button on bg');
add('pro', pro['pro/text'], pro['pro/raised'], 'normal', 'secondary button on raised');
add('pro', pro['pro/accentInk'], pro['pro/accent2'], 'normal', 'placeholder ink on gold');

const labBackgrounds = [['lab/void', lab['lab/void']], ['lab/stage', lab['lab/stage']], ['lab/panel', lab['lab/panel']]];
const agents = ['agent/prime', 'agent/primeAccent', 'agent/nova', 'agent/novaAccent', 'agent/vera', 'agent/veraAccent'];
for (const [name, bg] of labBackgrounds) {
  add('lab', lab['lab/text'], bg, 'body', `text on ${name}`);
  add('lab', lab['lab/textSec'], bg, 'body', `secondary text on ${name}`);
  add('lab', lab['lab/muted'], bg, 'body', `muted text on ${name}`);
  for (const agent of agents) add('lab', lab[agent], bg, 'normal', `${agent} on ${name}`);
  add('lab', lab['lab/lineStrong'], bg, 'nontext', `line on ${name}`);
}
for (const [key, item] of Object.entries(status)) {
  add('lab', lab['lab/accentInk'], item.color, 'normal', `${item.word} filled chip`);
  add('lab', item.color, lab['lab/void'], 'nontext', `${key} fill on void`);
}
for (const agent of ['agent/prime', 'agent/nova', 'agent/vera']) {
  add('lab', lab['lab/accentInk'], lab[agent], 'normal', `button ink on ${agent}`);
}
add('lab', lab['lab/text'], lab['lab/panel'], 'normal', 'text link on panel');

const failed = rows.filter((row) => !row.pass);
function lowest(mode, kinds) {
  return rows.filter((row) => row.mode === mode && kinds.includes(row.kind)).sort((a, b) => a.ratio - b.ratio)[0];
}
for (const mode of ['pro', 'lab']) {
  const body = lowest(mode, ['body']);
  const text = lowest(mode, ['body', 'normal']);
  const edge = lowest(mode, ['nontext', 'large']);
  console.log(`${mode} lowest body ${body.ratio.toFixed(2)}:1 ${body.fg} on ${body.bg} (${body.use})`);
  console.log(`${mode} lowest text ${text.ratio.toFixed(2)}:1 ${text.fg} on ${text.bg} (${text.use})`);
  console.log(`${mode} lowest nontext ${edge.ratio.toFixed(2)}:1 ${edge.fg} on ${edge.bg} (${edge.use})`);
}
console.log(`${rows.length} pairs, ${failed.length} fail`);
if (failed.length) {
  for (const row of failed) console.error(`FAIL ${row.mode} ${row.ratio.toFixed(2)} < ${floors[row.kind]} ${row.use}`);
  process.exit(1);
}
