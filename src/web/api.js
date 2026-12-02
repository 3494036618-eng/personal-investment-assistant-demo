import { sampleStocks } from './demo-data.js';

const storageKey = 'investment-assistant-demo:watchlist:v2';
let sessionStocks = sampleStocks;

function getStocks() {
  try {
    const raw = localStorage.getItem(storageKey);
    if (raw === null) return sessionStocks;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : sessionStocks;
  } catch {
    return sessionStocks;
  }
}

function saveStocks(stocks) {
  sessionStocks = stocks;
  try {
    localStorage.setItem(storageKey, JSON.stringify(stocks));
  } catch {
    // Keep the list usable for the current visit when storage is unavailable.
  }
}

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
    saveStocks([...stocks, stock]);
    return stock;
  },
  async updateStock(id, input) {
    const stocks = getStocks();
    if (!stocks.some((stock) => stock.id === id)) throw new Error('关注列表里没有这只标的。');
    const stock = normalizeStock(id, input, stocks);
    saveStocks(stocks.map((item) => item.id === id ? stock : item));
    return stock;
  },
  async deleteStock(id) {
    saveStocks(getStocks().filter((stock) => stock.id !== id));
  },
};
