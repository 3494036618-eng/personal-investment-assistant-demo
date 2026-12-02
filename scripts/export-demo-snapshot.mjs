import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { isIP } from 'node:net';
import { pathToFileURL } from 'node:url';

const input = process.argv[2];
assert.ok(input, 'Pass the path to the archived demo SQLite backup.');
const database = pathToFileURL(input);
database.searchParams.set('immutable', '1');
const output = new URL('../src/web/demo-snapshot.json', import.meta.url);

const stockIds = new Map([
  ['002594.SZ', 'case-byd'],
  ['601899.SH', 'case-zijin'],
  ['600438.SH', 'case-tongwei'],
  ['600519', 'case-kweichow'],
]);
const filter = "s.exchange = 'CN' AND s.code IN ('002594.SZ', '601899.SH', '600438.SH', '600519')";
const fields = (object, keys) => Object.fromEntries(
  keys.filter((key) => Object.hasOwn(object || {}, key)).map((key) => [key, object[key]]),
);
const query = (sql) => JSON.parse(
  execFileSync('sqlite3', ['-readonly', '-json', database.href, sql], {
    encoding: 'utf8', maxBuffer: 8 * 1024 * 1024,
  }) || '[]',
);

function publicLink(value) {
  if (!value) return null;
  const url = new URL(value);
  assert.ok(['https:', 'http:'].includes(url.protocol) && !url.username && !url.password, 'Unsupported reference URL');
  assert.ok(!isIP(url.hostname.replace(/^\[|\]$/g, '')) && !/(?:^localhost$|\.(?:local|internal)$)/i.test(url.hostname), 'Non-public reference URL');
  assert.ok(![...url.searchParams.keys()].some((key) => /token|api[-_]?key|credential|password|signature/i.test(key)), 'Sensitive URL parameter');
  return value;
}

const displayedDataFields = [
  /^(?:交易日期|交易时间|最新价|收盘价|前收盘价|涨跌幅|涨幅|开盘价|最高价|当日最高|最低价|当日最低|成交量|总成交量|open|high|low|volume)$/i,
  /(?:报告期|实际披露日期|归属于母公司所有者的净利润|销售毛利率|研发费用)$/,
  /(?:^|\/|单季度\.)营业(?:总)?收入$/,
];

function displayEvidence(evidence) {
  const source = fields(evidence, ['id', 'type', 'title', 'publisher', 'hosting_site', 'published_at', 'as_of_date']);
  if (evidence.type === 'web_search') {
    return {
      ...source,
      url: publicLink(evidence.url),
      content: evidence.content,
      ...(evidence.semantic_matches?.length ? {
        semantic_matches: evidence.semantic_matches.map((match) => fields(match, ['preference', 'quote'])),
      } : {}),
    };
  }
  const patterns = evidence.type === 'coverage' ? [/^(?:检查区间|关注方向|监控内容)$/] : displayedDataFields;
  return {
    ...source,
    rows: (evidence.rows || []).map((row) => Object.fromEntries(
      Object.entries(row).filter(([key]) => patterns.some((pattern) => pattern.test(key))),
    )),
  };
}

function displayReport(row, index) {
  const report = JSON.parse(row.report_json);
  const analysis = report.analysis;
  return {
    id: `${stockIds.get(row.code)}-${row.type}-${index + 1}`,
    ...fields(row, ['type', 'status', 'generated_at', 'change_status']),
    report: {
      ...fields(report, ['generated_at', 'data_as_of']),
      analysis: {
        ...fields(analysis, ['summary', 'summary_evidence_ids', 'change_summary', 'change_evidence_ids', 'limitations']),
        conclusion: fields(analysis.conclusion, ['text', 'evidence_ids']),
        sections: analysis.sections.map((section) => ({
          title: section.title,
          claims: section.claims.map((claim) => fields(claim, ['text', 'evidence_ids'])),
        })),
      },
      evidence: report.evidence.map(displayEvidence),
      quality_controls: fields(report.quality_controls, ['review_required', 'review_summary']),
      ...(report.monitor_outcome ? {
        monitor_outcome: fields(report.monitor_outcome, ['status', 'market_signal_count']),
      } : {}),
    },
  };
}

const stocks = query(`SELECT s.name, s.code, s.exchange, s.focus_json FROM stocks s WHERE ${filter} ORDER BY s.created_at`)
  .map(({ focus_json, ...stock }) => ({ id: stockIds.get(stock.code), ...stock, focus: JSON.parse(focus_json) }));
assert.deepEqual(stocks.map((stock) => stock.code), [...stockIds.keys()], 'The archived watchlist must match the four original demo cards');

const reports = Object.fromEntries(stocks.map(({ id }) => [id, { brief: [], monitor: [] }]));
for (const row of query(`SELECT s.code, r.type, r.status, r.generated_at, r.change_status, r.report_json
  FROM reports r JOIN stocks s ON s.id = r.stock_id WHERE ${filter} ORDER BY r.generated_at DESC`)) {
  const history = reports[stockIds.get(row.code)][row.type];
  history.push(displayReport(row, history.length));
}

const settings = Object.fromEntries(query(`SELECT s.code, m.enabled, m.schedule_time, m.schedule_days_json, m.timezone
  FROM monitor_settings m JOIN stocks s ON s.id = m.stock_id WHERE ${filter}`).map((row) => [
  stockIds.get(row.code),
  {
    enabled: Boolean(row.enabled),
    schedule_time: row.schedule_time,
    schedule_days: JSON.parse(row.schedule_days_json),
    timezone: row.timezone,
  },
]));

const runs = Object.fromEntries(stocks.map(({ id }) => [id, []]));
for (const row of query(`SELECT s.code, r.started_at, r.status, r.trigger FROM monitor_runs r
  JOIN stocks s ON s.id = r.stock_id WHERE ${filter} ORDER BY r.started_at DESC`)) {
  const id = stockIds.get(row.code);
  runs[id].push({ id: `${id}-run-${runs[id].length + 1}`, ...fields(row, ['started_at', 'status', 'trigger']) });
}

const json = JSON.stringify({ stocks, reports, settings, runs }, null, 2);
assert.ok(!/\b(?:sk-[\w-]{20,}|gh[op]_[\w]+|ghp_[\w]+)|Bearer [\w.-]{12,}|ARK_API_KEY|credentials\.env|\/Users\/|127\.0\.0\.1/i.test(json), 'The export contains a forbidden private value');
writeFileSync(output, `${json}\n`);
console.log(stocks.map(({ name, id }) => (
  `${name}: ${reports[id].brief.length} 简评 / ${reports[id].monitor.length} 摘要 / ${runs[id].length} 执行记录`
)).join('\n'));
