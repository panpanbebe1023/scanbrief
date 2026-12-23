// Produce one portable HTML file. The browser never needs to fetch the example.
const fs = require('node:fs');
const read = name => fs.readFileSync(name, 'utf8');
const example = JSON.parse(read('examples/storefront.json'));
const safeJSON = JSON.stringify(example).replaceAll('<', '\\u003c');
const html = read('src/page.html')
  .replace('/* STYLE */', () => read('src/style.css'))
  .replace('/* REPORT */', () => read('src/report.js'))
  .replace('/* SAMPLE */', () => safeJSON)
  .replace('/* APP */', () => read('src/app.js'));
fs.writeFileSync('index.html', html);
