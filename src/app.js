const $ = id => document.getElementById(id);
const palette = {
  Critical: ['#e33859', '#b31d3c', '#ffe8ed'],
  High: ['#fc8542', '#a0430f', '#fff0e5'],
  Medium: ['#f6c24b', '#895805', '#fff6d6'],
  Low: ['#5083ef', '#2253b7', '#e8f0ff'],
  Info: ['#32acaa', '#146262', '#e1f6f5'],
  Unknown: ['#93a2b9', '#44516b', '#f1f4f9']
};
let report, selected, filtered, page, revision = 0;
const pageSize = 10;

// Imported data is always text. Do not put report values into raw markup.
function el(tag, text, className) {
  const node = document.createElement(tag);
  if (text != null) node.textContent = text;
  if (className) node.className = className;
  return node;
}
function icon(id) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  const use = document.createElementNS(svg.namespaceURI, 'use');
  use.setAttribute('href', '#' + id);
  svg.append(use);
  svg.setAttribute('aria-hidden', 'true');
  return svg;
}
function options(id, values, label) {
  const choices = values.map(v => new Option(v,v));
  if (label) choices.unshift(new Option(label,''));
  $(id).replaceChildren(...choices);
}
function chartFilter(field, value) {
  $(field).value = $(field).value === value ? '' : value;
  refresh();
  if (window.innerWidth <= 790) $('results').scrollIntoView({block:'start'});
}
function drawCharts() {
  const size = report.items.length;
  const {total, groups} = Report.summarize(report.items);
  $('total').textContent = size.toLocaleString();
  $('legend').replaceChildren();
  $('bars').replaceChildren();
  $('ring').replaceChildren();
  let start = 0;
  for (const level of Report.levels) {
    if (!total[level] && (size || ['Info','Unknown'].includes(level))) continue;
    const color = palette[level][0];
    const fraction = size ? total[level] / size : 0;
    const length = size ? fraction * 100 : 100;
    const gap = Math.min(length * 0.12, length === 100 ? 0 : 0.8);
    const arc = document.createElementNS($('ring').namespaceURI, 'circle');
    const attrs = {cx:60, cy:60, r:53, pathLength:100, fill:'none', stroke:size ? color : '#e8eef6',
      'stroke-width':12, 'stroke-dasharray':(length-gap) + ' ' + (100-length+gap),
      'stroke-dashoffset':-start};
    for (const [key, value] of Object.entries(attrs)) arc.setAttribute(key,value);
    $('ring').append(arc);
    start += length;
    const button = el('button');
    const dot = el('i');
    dot.style.backgroundColor = color;
    button.append(dot, el('div',level), el('b',total[level]), el('span',Math.round(fraction*100)+'%'));
    button.dataset.level = level;
    button.disabled = !size;
    button.onclick = () => chartFilter('severity', level);
    $('legend').append(button);
  }
  $('top').textContent = groups.length > 5 ? 'Top 5 of ' + groups.length : '';
  if (!groups.length) $('bars').append(el('p','No categories in this report.'));
  for (const group of groups.slice(0,5)) {
    const button = el('button',null,'bar');
    const track = el('div');
    const parts = [];
    for (const [level,count] of Object.entries(group.levels)) {
      if (!count) continue;
      const segment = el('i');
      segment.style.width = (count * 100 / groups[0].count) + '%';
      segment.style.background = palette[level][0];
      track.append(segment);
      parts.push(count+' '+level);
    }
    button.title = group.category + ' • ' + parts.join(', ');
    button.setAttribute('aria-label',button.title);
    button.dataset.group = group.category;
    button.append(el('span',group.category), track, el('b',group.count));
    button.onclick = () => chartFilter('category', group.category);
    $('bars').append(button);
  }
}
function load(raw, filename) {
  const parsed = Report.parse(raw);
  report = parsed;
  revision++;
  $('mode').textContent = filename ? 'Imported' : 'Sample data';
  $('restore').hidden = !filename;
  const meta = $('meta');
  meta.replaceChildren(icon('branch'),el('span',parsed.name || filename || 'Untitled report'));
  if (parsed.date) {
    const date = new Date(parsed.date+'T00:00:00Z');
    const formatted = date.toLocaleDateString('en-US',{timeZone:'UTC',year:'numeric',month:'short',day:'numeric'});
    meta.append(el('i'),icon('date'),el('span',formatted));
  }
  if (filename) meta.append(el('i'),el('span',parsed.source));
  const categories = [...new Set(report.items.map(i => i.category))].sort();
  options('category',categories,'All categories');
  options('severity',Report.levels.filter(level => report.items.some(i => i.severity === level)),'All severities');
  drawCharts();
  reset();
}
function pill(level) {
  const label = el('span',null,'pill');
  const [dotColor,color,background] = palette[level];
  const dot = el('i');
  dot.style.background = dotColor;
  Object.assign(label.style,{color, background});
  label.append(dot,level);
  return label;
}
function locationOf(item) {
  return (item.file || 'No file provided') + (item.line ? ':' + item.line : '');
}
function showDetails(item) {
  selected = item;
  $('badge').replaceChildren(pill(item.severity));
  $('detailTitle').textContent = item.title;
  $('detailMeta').textContent = item.id + ' · ' + item.category;
  $('fields').replaceChildren();
  for (const [name,value] of [['Location',locationOf(item)],['Description',item.description],
    ['Suggested action',item.recommendation]]) {
    if (value) $('fields').append(el('dt',name),el('dd',value));
  }
  $('review').value = item.status;
  $('details').showModal();
}
function renderTable() {
  const size = filtered.length;
  page = Math.min(page, Math.max(0,Math.ceil(size/pageSize)-1));
  const start = page*pageSize;
  $('rows').replaceChildren();
  for (const item of filtered.slice(start,start+pageSize)) {
    const row = el('tr');
    const cell = () => row.insertCell();
    cell().append(pill(item.severity));
    const title = el('button', item.title, 'truncate');
    title.title = item.title;
    title.setAttribute('aria-label', 'Review ' + item.title + ', ' + item.severity + ', ' + item.status);
    cell().append(title,el('small',item.category,'truncate'));
    const file = el('code', locationOf(item),'truncate');
    file.title = file.textContent;
    cell().append(file);
    const state = el('span',null,'status ' + ['open','review','done'][Report.statuses.indexOf(item.status)]);
    state.append(el('i'),item.status);
    cell().append(state);
    cell().append(icon('next'));
    row.onclick = () => showDetails(item);
    $('rows').append(row);
  }
  $('empty').hidden = !!size;
  $('empty').textContent = report.items.length ?
    'No matching findings. Reset the filters to see the full report.' : 'This report contains no findings.';
  $('pages').hidden = !size;
  $('range').textContent = (start+1) + '–' + Math.min(size,start+pageSize) + ' of ' + size;
  $('prev').disabled = !page;
  $('nextPage').disabled = start+pageSize >= size;
  $('download').disabled = !size;
  $('download').title = 'Export all ' + size + ' matching findings';
  $('count').textContent = size;
}
function refresh(keepPage = false) {
  const filters = Object.fromEntries(['severity','category','status','query'].map(id => [id,$(id).value]));
  $('clear').hidden = !Object.values(filters).some(Boolean);
  for (const b of $('legend').children) b.setAttribute('aria-pressed',b.dataset.level === filters.severity);
  for (const b of document.querySelectorAll('.bar')) b.setAttribute('aria-pressed',b.dataset.group === filters.category);
  filtered = Report.filter(report.items,filters);
  if (!keepPage) page = 0;
  renderTable();
}
function reset() {
  for (const id of ['severity','category','status','query']) $(id).value = '';
  refresh();
}
function download(text,type,name) {
  const link = el('a');
  link.download = name;
  link.href = URL.createObjectURL(new Blob([text],{type}));
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(link.href),30000);
}
$('download').onclick = () => download('\ufeff'+Report.csv(filtered),'text/csv;charset=utf-8','scanbrief-findings.csv');
$('sampleFile').onclick = () => download(JSON.stringify(sample,null,2),'application/json','storefront.json');
$('guide').onclick = () => $('help').showModal();
$('format').onclick = () => { $('importer').close(); $('help').showModal(); };
$('load').onclick = () => {
  $('error').textContent = '';
  $('file').value = '';
  $('importer').showModal();
};
$('file').onchange = async () => {
  const file = $('file').files[0];
  if (!file) return;
  const token = ++revision;
  try {
    if (file.size > Report.maxBytes) throw Error('Choose a smaller file. The limit is 5 MiB.');
    const raw = await file.text();
    if (token !== revision || !$('importer').open) return;
    load(JSON.parse(raw),file.name);
    $('importer').close();
  } catch (err) {
    $('error').textContent = err instanceof SyntaxError ? 'Invalid JSON. Check the file format.' : err.message;
    $('file').value = '';
  }
};
$('importer').onclose = () => revision++;
$('restore').onclick = () => $('confirm').showModal();
$('replace').onclick = () => { $('confirm').close(); load(sample); window.scrollTo(0,0); };
$('save').onclick = () => {
  selected.status = $('review').value;
  $('details').close();
  refresh(true);
};
for (const button of document.querySelectorAll('.exit')) button.onclick = () => button.closest('dialog').close();
for (const id of ['severity','category','status','query']) $(id).oninput = () => refresh();
for (const [id,delta] of [['prev',-1],['nextPage',1]]) {
  $(id).onclick = () => { page += delta; renderTable(); $('results').scrollIntoView({block:'start'}); };
}
$('clear').onclick = reset;
options('status',Report.statuses,'All statuses');
options('review',Report.statuses);
load(sample);
