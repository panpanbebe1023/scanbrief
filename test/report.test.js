const {test} = require('node:test');
const assert = require('node:assert/strict');
const Report = require('../src/report');
const sample = require('../examples/storefront.json');
const {items} = Report.parse(sample);

test('every sample finding is counted once in both charts', () => {
  const {total,groups} = Report.summarize(items);
  assert.deepEqual(Object.values(total),[2,6,10,6,0,0]);
  assert.deepEqual(groups.map(g => g.count), [7,6,5,4,2]);
  for (const level of Report.levels) {
    assert.equal(groups.reduce((n,g) => n+g.levels[level],0), total[level]);
  }
});

test('search, status, severity and category combine', () => {
  const filters = {severity:'Critical',category:'Access control',query:'AUTHORIZATION orders.ts',status:'Open'};
  assert.deepEqual(Report.filter(items,filters).map(i=>i.id),['SB-1041']);
  assert.equal(Report.filter(items,{...filters,status:'Resolved'}).length,0);
});

test('a GitLab SAST subset keeps the file, line, description and identifier', () => {
  const report = Report.parse(require('../examples/gitlab-sast.json'));
  assert.equal(report.items[0].category,'CWE-209');
  assert.equal(report.items[0].line,28);
  assert.equal(report.items[0].file,'src/errors.ts');
  assert.equal(report.items[0].severity,'Medium');
  assert.equal(report.items[0].status,'Open');
  assert.equal(report.date,'2026-12-18');
  assert.ok(report.items[0].description);
});

test('unrecognized severity is visible and never silently treated as Low', () => {
  const result = Report.parse({findings:[{title:'Synthetic',severity:'Other',category:'__proto__'}]});
  assert.equal(Report.summarize(result.items).total.Unknown,1);
  assert.equal(Report.summarize(result.items).groups[0].category,'__proto__');
});

test('missing titles, invalid schema and oversized arrays fail before replacement', () => {
  for (const value of [null,[],{}, {findings:[null]}, {findings:[{title:' '}]},
    {findings:Array(10001).fill({title:'test'})}]) {
    assert.throws(() => Report.parse(value));
  }
  assert.equal(Report.parse({findings:[]}).items.length,0);
});

test('CSV escapes quotes, commas, embedded line breaks and formula prefixes', () => {
  const csv = Report.csv([{title:'a, "b"\nc',file:' =1+1',id:'@id',description:'-100',line:28}]);
  assert.ok(csv.includes('"a, ""b""\nc"'));
  assert.ok(csv.includes('"\' =1+1"'));
  assert.ok(csv.includes('"\'@id"'));
  assert.ok(csv.includes('"\'-100"'));
  assert.ok(csv.includes('"28"'));
});

test('export uses all matches and reflects in-memory changes without mutating input', () => {
  const imported = Report.parse(sample);
  imported.items[0].status = 'Resolved';
  assert.equal(sample.findings[0].status,'Open');
  assert.equal(Report.filter(imported.items,{status:'Resolved'}).length,6);
  assert.equal(Report.csv(imported.items).trim().split('\r\n').length,25);
});
