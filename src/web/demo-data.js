import snapshot from './demo-snapshot.json' with { type: 'json' };

export const sampleStocks = snapshot.stocks;

function sampleId(stock) {
  return sampleStocks.find((item) => item.exchange === stock.exchange && item.code === stock.code)?.id;
}

export function sampleReports(stock, type) {
  return snapshot.reports[sampleId(stock)]?.[type] || [];
}

export function sampleMonitorSettings(stock) {
  return snapshot.settings[sampleId(stock)] || null;
}

export function sampleMonitorRuns(stock) {
  return snapshot.runs[sampleId(stock)] || [];
}
