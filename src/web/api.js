import { sampleMonitorRuns, sampleMonitorSettings, sampleReports, sampleStocks } from './demo-data.js';

const watchlistKey = 'investment-assistant-demo:watchlist:v3';
const previousWatchlistKey = 'investment-assistant-demo:watchlist:v2';
const settingsKey = 'investment-assistant-demo:monitor:v1';
const session = new Map();

function load(key) {
  if (session.has(key)) return session.get(key);
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch {
    return null;
  }
}

function save(key, value) {
  session.set(key, value);
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Keep the list usable for the current visit when storage is unavailable.
  }
}

function getStocks() {
  const loaded = load(watchlistKey);
  if (Array.isArray(loaded)) return loaded;
  const previous = load(previousWatchlistKey);
  if (!Array.isArray(previous)) return sampleStocks;

  const addedCodes = new Set(['601899.SH', '600438.SH']);
  const usedIds = new Set();
  const merged = sampleStocks.flatMap((sample) => {
    const existing = previous.find((stock) => stock.id === sample.id && !usedIds.has(stock.id))
      || previous.find((stock) => (
        stock.exchange === sample.exchange && stock.code === sample.code && !usedIds.has(stock.id)
      ));
    if (existing) {
      usedIds.add(existing.id);
      return [existing];
    }
    const alreadyPresent = previous.some((stock) => stock.exchange === sample.exchange && stock.code === sample.code);
    return addedCodes.has(sample.code) && !alreadyPresent ? [sample] : [];
  });
  merged.push(...previous.filter((stock) => !usedIds.has(stock.id)));
  save(watchlistKey, merged);
  return merged;
}

function getStock(id) {
  const stock = getStocks().find((item) => item.id === id);
  if (!stock) throw new Error('关注列表里没有这只标的。');
  return stock;
}

const defaultSettings = {
  enabled: false,
  schedule_time: '18:00',
  schedule_days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
  timezone: 'Asia/Shanghai',
};

function normalizeStock(id, input, stocks) {
  const name = input.name.trim();
  const code = input.code.trim().toUpperCase();
  const focus = [...new Set(input.focus)];
  if (!name || !code || !focus.length) throw new Error('请填写证券名称、代码和关注方向。');
  if (stocks.some((stock) => stock.id !== id && stock.code === code && stock.exchange === input.exchange)) {
    throw new Error('这只标的已在关注列表里。');
  }
  return { id, name, code, exchange: input.exchange, focus };
}

export const api = {
  async stocks() {
    return { items: getStocks() };
  },
  async createStock(input) {
    const stocks = getStocks();
    const stock = normalizeStock(crypto.randomUUID(), input, stocks);
    save(watchlistKey, [...stocks, stock]);
    return stock;
  },
  async updateStock(id, input) {
    const stocks = getStocks();
    if (!stocks.some((stock) => stock.id === id)) throw new Error('关注列表里没有这只标的。');
    const stock = normalizeStock(id, input, stocks);
    save(watchlistKey, stocks.map((item) => item.id === id ? stock : item));
    return stock;
  },
  async deleteStock(id) {
    save(watchlistKey, getStocks().filter((stock) => stock.id !== id));
  },
  async reportHistory(id, type) {
    return { items: sampleReports(getStock(id), type) };
  },
  async monitorSettings(id) {
    const stock = getStock(id);
    return load(settingsKey)?.[id] || sampleMonitorSettings(stock) || defaultSettings;
  },
  async monitorRuns(id) {
    return { items: sampleMonitorRuns(getStock(id)).slice(0, 8) };
  },
  async saveMonitorSettings(id, input) {
    getStock(id);
    const settings = Object.fromEntries(Object.keys(defaultSettings).map((key) => [key, input[key]]));
    save(settingsKey, { ...(load(settingsKey) || {}), [id]: settings });
    return settings;
  },
};
