// Keep parsing and export independent of the browser so the same code can run in Node.
const Report = (() => {
  const levels = ['Critical', 'High', 'Medium', 'Low', 'Info', 'Unknown'];
  const statuses = ['Open', 'In review', 'Resolved'];
  const maxBytes = 5 * 1024 * 1024;
  const clean = value => typeof value === 'string' ? value.trim() : '';

  function parse(raw) {
    const gitlab = Array.isArray(raw?.vulnerabilities);
    const rows = gitlab ? raw.vulnerabilities : raw?.findings;
    if (!Array.isArray(rows)) throw Error('Expected a findings or vulnerabilities array.');
    if (rows.length > 10000) throw Error('Use a report with at most 10,000 findings.');
    const items = rows.map((row, index) => {
      const title = clean(row?.name) || clean(row?.title) || clean(row?.message);
      if (!title) throw Error('Finding ' + (index + 1) + ' needs a name or title.');
      const line = row.location?.start_line ?? row.line;
      const severity = levels.find(s => s.toLowerCase() === clean(row.severity).toLowerCase());
      const identifier = Array.isArray(row.identifiers) ?
        row.identifiers.find(i => clean(i?.type).toLowerCase() === 'cwe') : null;
      return {
        title,
        severity: severity || 'Unknown',
        category: (clean(identifier?.name) || clean(row.category) || 'Uncategorized').slice(0, 150),
        file: clean(row.location?.file) || clean(row.file),
        line: Number.isSafeInteger(line) && line > 0 ? line : null,
        status: statuses.includes(row.status) ? row.status : 'Open',
        description: clean(row.description),
        recommendation: clean(row.solution) || clean(row.recommendation),
        id: clean(row.id) || 'F-' + String(index + 1).padStart(3, '0')
      };
    });
    items.sort((a,b) => levels.indexOf(a.severity) - levels.indexOf(b.severity));
    const time = clean(raw.date) || clean(raw.scan?.end_time);
    return {
      name: clean(raw.project),
      source: clean(raw.scan?.scanner?.name) || (gitlab ? 'GitLab report' : 'JSON report'),
      date: /^\d{4}-\d\d-\d\d/.test(time) && !isNaN(Date.parse(time)) ? time.slice(0,10) : '',
      items
    };
  }

  function filter(items, {severity, category, status, query = ''}) {
    const terms = query.trim().toLowerCase().split(/\s+/);
    return items.filter(item => {
      if (severity && item.severity !== severity) return false;
      if (category && item.category !== category) return false;
      if (status && item.status !== status) return false;
      if (!query) return true;
      const text = [item.title, item.file, item.line, item.category, item.id].join(' ').toLowerCase();
      return terms.every(term => text.includes(term));
    });
  }

  function summarize(items) {
    const counts = () => Object.fromEntries(levels.map(level => [level, 0]));
    const total = counts();
    const groups = new Map();
    for (const {category, severity} of items) {
      if (!groups.has(category)) groups.set(category, {category, count: 0, levels: counts()});
      const group = groups.get(category);
      group.count++;
      group.levels[severity]++;
      total[severity]++;
    }
    return {total, groups: [...groups.values()].sort((a,b) => b.count - a.count)};
  }

  function csv(items) {
    const keys = ['id','severity','title','category','file','line','status','description','recommendation'];
    function quote(value) {
      let text = String(value ?? '');
      // Avoid interpreting imported values as spreadsheet formulas.
      if (/^[\s\u0000-\u001f]*[=+@\-＝＋－＠]/u.test(text)) text = "'" + text;
      return '"' + text.replaceAll('"', '""') + '"';
    }
    const lines = items.map(item => keys.map(key => quote(item[key])).join(','));
    return [keys.join(','), ...lines].join('\r\n') + '\r\n';
  }
  return {levels, statuses, maxBytes, parse, filter, summarize, csv};
})();
if (typeof module !== 'undefined') module.exports = Report;
