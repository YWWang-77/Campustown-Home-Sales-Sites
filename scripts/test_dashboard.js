#!/usr/bin/env node
"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.resolve(__dirname, "..");
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
const app = fs.readFileSync(path.join(root, "app.js"), "utf8");
const csv = fs.readFileSync(path.join(root, "data/college_town_home_sales.csv"), "utf8");

class MockElement {
  constructor(tagName = "div", id = "", attributes = {}) {
    this.tagName = tagName.toUpperCase();
    this.id = id;
    this.children = [];
    this.listeners = {};
    this.attributes = {};
    this.dataset = {};
    this.style = { setProperty() {} };
    this.hidden = false;
    this.min = attributes.min || "";
    this.max = attributes.max || "";
    this.step = attributes.step || "";
    this._value = attributes.value || "";
    this._text = "";
    this.classes = new Set();
    this.classList = {
      add: name => this.classes.add(name),
      remove: name => this.classes.delete(name),
      toggle: (name, force) => {
        const enabled = force === undefined ? !this.classes.has(name) : force;
        if (enabled) this.classes.add(name);
        else this.classes.delete(name);
        return enabled;
      },
      contains: name => this.classes.has(name)
    };
  }

  get value() { return this._value; }
  set value(value) { this._value = String(value); }
  get textContent() { return this._text; }
  set textContent(value) {
    this._text = String(value);
    this.children = [];
  }
  get options() {
    return this.children.flatMap(child => child.tagName === "OPTGROUP" ? child.options : child.tagName === "OPTION" ? [child] : []);
  }
  get selectedOptions() {
    return this.options.filter(option => option.value === this.value);
  }

  append(...elements) {
    elements.forEach(element => {
      if (typeof element === "string") {
        this._text += element;
        return;
      }
      this.children.push(element);
      if (this.tagName === "SELECT" && this.children.length === 1) {
        const firstOption = element.tagName === "OPTGROUP" ? element.options[0] : element;
        if (firstOption) this._value = firstOption.value;
      }
    });
  }

  replaceChildren(...elements) {
    this.children = [];
    this._text = "";
    if (this.tagName === "SELECT") this._value = "";
    this.append(...elements);
  }

  addEventListener(type, callback) {
    (this.listeners[type] ||= []).push(callback);
  }

  dispatch(type) {
    (this.listeners[type] || []).forEach(callback => callback({ target: this }));
  }

  setAttribute(name, value) { this.attributes[name] = String(value); }
  getAttribute(name) { return this.attributes[name] ?? null; }
  querySelector() { return this.children[0] || null; }
  querySelectorAll(selector) { return selector === "thead th" ? Array(this.columnCount || 0).fill({}) : []; }
  closest(selector) {
    if (selector !== "table") return null;
    return { querySelectorAll: () => Array(this.columnCount || 0).fill({}) };
  }
}

const elements = new Map();
for (const match of html.matchAll(/<([a-z][\w-]*)\b([^>]*?)\bid="([^"]+)"([^>]*)>/gi)) {
  const attributes = `${match[2]} ${match[4]}`;
  const getAttribute = name => attributes.match(new RegExp(`\\b${name}="([^"]*)"`))?.[1] || "";
  elements.set(match[3], new MockElement(match[1], match[3], {
    value: getAttribute("value"),
    min: getAttribute("min"),
    max: getAttribute("max"),
    step: getAttribute("step")
  }));
}

for (const [selectId, select] of elements) {
  if (select.tagName !== "SELECT") continue;
  const markup = html.match(new RegExp(`<select\\b[^>]*\\bid="${selectId}"[^>]*>([\\s\\S]*?)<\\/select>`))?.[1] || "";
  for (const option of markup.matchAll(/<option\b([^>]*)>([\s\S]*?)<\/option>/gi)) {
    const value = option[1].match(/\bvalue="([^"]*)"/)?.[1] ?? option[2].trim();
    const element = new MockElement("option");
    element.value = value;
    element.textContent = option[2].replace(/<[^>]+>/g, "").trim();
    select.append(element);
  }
}

const tableColumns = {
  "q1-table": 3, "q2-table": 4, "q3-table": 6, "q4-table": 6, "q5-table": 3,
  "q6-table": 5, "q7-table": 3, "q8-table": 3, "q9-table": 2, "q10-table": 6,
  "explore-results-table": 4
};
Object.entries(tableColumns).forEach(([id, count]) => {
  elements.get(id).columnCount = count;
});

const sortButtons = ["city", "count", "median", "distance"].map(key => {
  const button = new MockElement("button");
  button.dataset.sort = key;
  const indicator = new MockElement("span");
  button.append(indicator);
  button.querySelector = () => indicator;
  return button;
});
const sortHeaders = sortButtons.map(button => {
  const header = new MockElement("th");
  header.querySelector = () => button;
  return header;
});
const body = new MockElement("body");
body.dataset = {};
const distanceTrack = new MockElement("div");
const document = {
  body,
  getElementById(id) {
    if (!elements.has(id)) elements.set(id, new MockElement());
    return elements.get(id);
  },
  createElement(tagName) { return new MockElement(tagName); },
  querySelector(selector) { return selector === ".distance-range" ? distanceTrack : null; },
  querySelectorAll(selector) {
    if (selector === ".sortable-table thead th") return sortHeaders;
    if (selector === ".sortable-table [data-sort]") return sortButtons;
    return [];
  }
};

class MockChart {
  constructor(canvas, config) {
    this.canvas = canvas;
    this.data = config.data;
    this.options = config.options;
    window.renderedCharts.set(canvas.id, this);
  }
  destroy() { window.renderedCharts.delete(this.canvas.id); }
  update() {}
}

const mockMarkers = [];
const map = {
  invalidateSize() {},
  setView() { return this }
};
const leaflet = {
  map() { return map; },
  tileLayer() { return { addTo() {} }; },
  circleMarker(coords) {
    const marker = {
      coords,
      styles: [],
      events: {},
      addTo() { return this; },
      bindPopup() {},
      on(type, callback) { this.events[type] = callback; return this; },
      setStyle(style) { this.styles.push(style); }
    };
    mockMarkers.push(marker);
    return marker;
  }
};

const location = { href: "https://dashboard.test/" };
Object.defineProperties(location, {
  search: { get() { return new URL(this.href).search; } },
  pathname: { get() { return new URL(this.href).pathname; } }
});
const window = {
  Chart: MockChart,
  L: leaflet,
  renderedCharts: new Map(),
  location,
  setTimeout(callback) { callback(); },
  addEventListener() {},
  history: {
    replaceState(_state, _title, url) {
      location.href = new URL(url, location.href).href;
    }
  }
};

const context = {
  document,
  window,
  Chart: MockChart,
  fetch: async () => ({ ok: true, text: async () => csv }),
  URL,
  URLSearchParams,
  console,
  setTimeout,
  __dirname: path.join(root, "scripts")
};
const controllableApp = app.replace(/\nloadDashboard\(\);\s*$/, "\nglobalThis.__dashboardReady = loadDashboard();");
vm.runInNewContext(controllableApp, context, { filename: "app.js" });

function assertEqual(actual, expected, message) {
  assert.equal(actual, expected, message);
}

function change(id, value, event = "change") {
  const input = document.getElementById(id);
  input.value = String(value);
  input.dispatch(event);
}

async function main() {
  await context.__dashboardReady;
  const validPriceCount = 35371;
  assertEqual(document.getElementById("explore-sales-count").textContent, validPriceCount.toLocaleString("en-US"), "Explore defaults use valid sale prices only");
  assertEqual(mockMarkers.length, 18, "Map has one median-coordinate marker per city");
  assertEqual(document.getElementById("q9-table").children.length, 12, "Q9 retains all twelve months");
  assertEqual(document.getElementById("insight-excluded-count").textContent, "71", "P1 computes the out-of-range record count from source data");
  assertEqual(document.getElementById("insight-mean-all").textContent, "$509,380.43", "P1 computes the all-row mean");
  assertEqual(document.getElementById("insight-mean-valid").textContent, "$500,972.19", "P1 computes the valid-price mean");
  assertEqual(document.getElementById("insight-median-all").textContent, "$410,000.00", "P1 computes the all-row median");
  assertEqual(document.getElementById("insight-rank-moves").textContent, "3", "P1 derives rank changes from Q3 results");
  assertEqual(elements.get("insight-quality-table").children.length, 5, "P1 comparison table includes scope, mean, median, maximum, and excluded-count rows");
  const q1Chart = window.renderedCharts.get("q1-chart");
  assertEqual(q1Chart.data.datasets[0].backgroundColor[0], "#b87333", "Q1 leader is distinctly accented");
  assertEqual(q1Chart.data.datasets[0].backgroundColor.filter(color => color === "#b87333").length,
    q1Chart.data.datasets[0].data.filter(value => value === Math.max(...q1Chart.data.datasets[0].data)).length,
    "Q1 accents every tied winner");
  const q2Chart = window.renderedCharts.get("q2-chart");
  assertEqual(q2Chart.data.datasets[0].backgroundColor[0], "#b87333", "Q2 largest-gap city is distinctly accented");
  const q2GapValues = q2Chart.data.datasets[0].data.map(point => (point.y - point.x) / point.x);
  assertEqual(q2Chart.data.datasets[0].backgroundColor.filter(color => color === "#b87333").length,
    q2GapValues.filter(value => value === Math.max(...q2GapValues)).length,
    "Q2 accents every tied largest gap");
  const q3Chart = window.renderedCharts.get("q3-chart");
  assertEqual(q3Chart.data.datasets.length, 1, "Q3 uses the rank-change visualization rather than paired ranks");
  assert(q3Chart.data.datasets[0].data.includes(-1) && q3Chart.data.datasets[0].data.includes(2), "Q3 chart shows both rank gains and declines");
  assert(new Set(q3Chart.data.datasets[0].backgroundColor).size >= 3, "Q3 chart distinguishes gain, no-change, and decline colors");
  assert(q3Chart.options.scales.x.ticks.callback(-1).includes("1"), "Q3 axis labels rank movements");
  const q4Chart = window.renderedCharts.get("q4-chart");
  const q4Maximum = Math.max(...q4Chart.data.datasets[0].data.filter(Number.isFinite));
  assertEqual(q4Chart.data.datasets[0].backgroundColor.filter(color => color === "#b87333").length,
    q4Chart.data.datasets[0].data.filter(value => value === q4Maximum).length,
    "Q4 accents every tied maximum increase");
  const q5Chart = window.renderedCharts.get("q5-chart");
  assert(q5Chart.data.datasets[0].backgroundColor.includes("#477f64") && q5Chart.data.datasets[0].backgroundColor.includes("#bb6863"), "Q5 distinguishes all fastest and slowest campuses");
  assertEqual(q5Chart.data.datasets[0].backgroundColor.filter(color => color === "#477f64").length,
    q5Chart.data.datasets[0].data.filter(value => value === Math.min(...q5Chart.data.datasets[0].data)).length,
    "Q5 accents every fastest campus tie");
  assertEqual(q5Chart.data.datasets[0].backgroundColor.filter(color => color === "#bb6863").length,
    q5Chart.data.datasets[0].data.filter(value => value === Math.max(...q5Chart.data.datasets[0].data)).length,
    "Q5 accents every slowest campus tie");
  const q6Chart = window.renderedCharts.get("q6-chart");
  assert(q6Chart.data.datasets[0].backgroundColor.includes("#bb6863") && q6Chart.data.datasets[0].backgroundColor.includes("#477f64"), "Q6 distinguishes highest and lowest tax burdens");
  assertEqual(q6Chart.data.datasets[0].backgroundColor.filter(color => color === "#bb6863").length,
    q6Chart.data.datasets[0].data.filter(value => value === Math.max(...q6Chart.data.datasets[0].data)).length,
    "Q6 accents every highest-tax tie");
  assertEqual(q6Chart.data.datasets[0].backgroundColor.filter(color => color === "#477f64").length,
    q6Chart.data.datasets[0].data.filter(value => value === Math.min(...q6Chart.data.datasets[0].data)).length,
    "Q6 accents every lowest-tax tie");
  const insightChart = window.renderedCharts.get("insight-quality-chart");
  assertEqual(insightChart.data.datasets[0].data.length, 2, "P1 chart compares mean and median in each price scope");
  assertEqual(insightChart.options.scales.y.title.text, "Price statistic (USD)", "P1 chart labels its price unit");
  const q7DefaultChart = window.renderedCharts.get("q7-chart");
  assertEqual(q7DefaultChart.data.datasets[0].backgroundColor.filter(color => color === "#477f64").length,
    q7DefaultChart.data.datasets[0].data.filter(value => value === Math.min(...q7DefaultChart.data.datasets[0].data)).length,
    "Q7 accents every city tied for the lowest median");
  const q8DefaultChart = window.renderedCharts.get("q8-chart");
  assertEqual(q8DefaultChart.data.datasets[0].backgroundColor.filter(color => color === "#477f64").length,
    q8DefaultChart.data.datasets[0].data.filter(value => value === Math.min(...q8DefaultChart.data.datasets[0].data)).length,
    "Q8 accents every city tied for the shortest median");
  const q9DefaultChart = window.renderedCharts.get("q9-chart");
  const q9TopMonthCount = Math.max(...q9DefaultChart.data.datasets[0].data);
  assertEqual(q9DefaultChart.data.datasets[0].pointBackgroundColor.filter(color => color === "#b87333").length,
    q9DefaultChart.data.datasets[0].data.filter(value => value === q9TopMonthCount).length,
    "Q9 accents every busiest-month tie");

  const fixedSnapshot = ["q1-answer", "q2-answer", "q3-answer", "q4-answer", "q5-answer", "q6-answer"]
    .map(id => document.getElementById(id).textContent);
  const fixedChartSnapshot = ["q1-chart", "q2-chart", "q3-chart", "q4-chart", "q5-chart", "q6-chart"]
    .map(id => window.renderedCharts.get(id));
  change("explore-basement", "unknown");
  assertEqual(document.getElementById("explore-sales-count").textContent, "14,179", "Unknown basement values remain distinct from No");
  assert.deepEqual(
    ["q1-answer", "q2-answer", "q3-answer", "q4-answer", "q5-answer", "q6-answer"].map(id => document.getElementById(id).textContent),
    fixedSnapshot,
    "Explore filters do not alter Q1–Q6 answers"
  );
  ["q1-chart", "q2-chart", "q3-chart", "q4-chart", "q5-chart", "q6-chart"].forEach((id, index) => {
    assert.equal(window.renderedCharts.get(id), fixedChartSnapshot[index], `Explore filters do not redraw ${id}`);
  });
  change("explore-basement", "yes");
  assertEqual(document.getElementById("explore-sales-count").textContent, "15,269", "Basement Yes filter matches valid-price rows");
  change("explore-basement", "no");
  assertEqual(document.getElementById("explore-sales-count").textContent, "5,923", "Basement No filter matches valid-price rows");

  change("explore-basement", "any");
  change("explore-location", "campus:University of California, Davis");
  assert(Number(document.getElementById("explore-sales-count").textContent.replaceAll(",", "")) > 0, "Campus selection filters matching sales");
  const cityMarker = mockMarkers.find(marker => marker.events.click);
  cityMarker.events.click();
  assert(document.getElementById("explore-location").value.startsWith("city:"), "Map click selects its city");
  const mapCityCount = document.getElementById("explore-sales-count").textContent;
  assert(Number(mapCityCount.replaceAll(",", "")) > 0, "Map selection updates key metrics");
  assertEqual(window.renderedCharts.get("explore-city-chart").data.labels.length, 1, "Map selection filters the related chart");
  assertEqual(elements.get("explore-results-table").children.length, 1, "Map selection filters the related results table");

  change("explore-location", "all");
  change("explore-price-min", "123456", "input");
  change("explore-price-max", "234567", "input");
  assert(Number(document.getElementById("explore-sales-count").textContent.replaceAll(",", "")) > 0, "Arbitrary Explore price endpoints produce results");
  change("explore-price-min", "0", "input");
  change("explore-price-max", "0", "input");
  assertEqual(document.getElementById("explore-sales-count").textContent, "0", "Empty filters show zero matching sales");
  assert.match(document.getElementById("explore-status").textContent, /No sales match/);

  change("explore-price-min", "10000", "input");
  change("explore-price-max", "5000000", "input");
  change("distance-min-range", "1.5", "input");
  assertEqual(document.getElementById("distance-min").value, "1.5", "Minimum distance slider synchronizes with its numeric field");
  change("distance-max", "3", "input");
  assertEqual(document.getElementById("distance-max-range").value, "3", "Maximum distance field synchronizes with its slider");
  change("distance-min", "4", "input");
  assertEqual(document.getElementById("distance-min").value, "3", "Distance handles cannot cross");

  change("explore-reset", "", "click");
  change("explore-year", "2024");
  change("explore-beds", "3");
  change("explore-basement", "any");
  assert(Number(document.getElementById("explore-sales-count").textContent.replaceAll(",", "")) > 0, "Year and bedroom filters update the results");
  change("compare-location-a", "city:Davis, CA");
  change("compare-location-b", "city:Gainesville, FL");
  assertEqual(document.getElementById("comparison-results").children.length, 2, "Comparison renders two locations");
  const comparisonCards = document.getElementById("comparison-results").children;
  assertEqual(comparisonCards[0].children[0].textContent, "Davis, CA", "First comparison identifies its selected city");
  assertEqual(comparisonCards[1].children[0].textContent, "Gainesville, FL", "Second comparison identifies its selected city");
  assert(comparisonCards.every(card => card.children[1].textContent !== "No matching sales" && /matching sales/.test(card.children[2].textContent)), "Both comparison cards show a median and sales count");

  sortButtons.find(button => button.dataset.sort === "count").dispatch("click");
  assertEqual(sortHeaders[1].attributes["aria-sort"], "ascending", "Sortable table exposes ascending direction");
  const countsAscending = elements.get("explore-results-table").children.map(row => Number(row.children[1].textContent.replaceAll(",", "")));
  assert.deepEqual(countsAscending, [...countsAscending].sort((a, b) => a - b), "Sortable table orders results ascending");
  sortButtons.find(button => button.dataset.sort === "count").dispatch("click");
  assertEqual(sortHeaders[1].attributes["aria-sort"], "descending", "Sortable table toggles descending direction");
  const countsDescending = elements.get("explore-results-table").children.map(row => Number(row.children[1].textContent.replaceAll(",", "")));
  assert.deepEqual(countsDescending, [...countsDescending].sort((a, b) => b - a), "Sortable table orders results descending");

  change("theme-toggle", "", "click");
  assertEqual(document.body.dataset.theme, "dark", "Theme toggle enters dark mode");
  assertEqual(document.getElementById("theme-toggle").attributes["aria-pressed"], "true", "Theme toggle exposes its state");
  assertEqual(document.getElementById("sales-map").classList.contains("map-dark"), true, "Map theme updates with the page");
  assertEqual(window.renderedCharts.get("explore-city-chart").options.plugins.title.color, "#e5edf2", "Chart labels update for dark mode");
  change("theme-toggle", "", "click");
  assertEqual(document.body.dataset.theme, "light", "Theme toggle returns to light mode");

  const savedQuery = new URL(location.href).searchParams;
  assertEqual(savedQuery.get("explore-year"), "2024", "Filter state is written to the URL");
  assertEqual(savedQuery.get("explore-sort-direction"), "descending", "Table sort state is written to the URL");
  assertEqual(savedQuery.get("explore-theme"), "light", "Theme state is written to the URL");
  const savedUrl = location.href;
  change("explore-year", "2025");
  location.href = savedUrl;
  context.restoreDashboardState();
  assertEqual(document.getElementById("explore-year").value, "2024", "URL restoration reapplies the saved filter");

  const chartData = id => JSON.stringify(window.renderedCharts.get(id).data.datasets.map(dataset => dataset.data));
  const q7ChartBefore = chartData("q7-chart");
  change("q7-beds", "2");
  assert.match(document.getElementById("q7-answer").textContent, /2 bedrooms/);
  assert.notEqual(chartData("q7-chart"), q7ChartBefore, "Q7 chart updates with the written answer");
  change("q7-reset", "", "click");
  assertEqual(document.getElementById("q7-beds").value, "3", "Q7 reset restores its default");

  const q8ChartBefore = chartData("q8-chart");
  change("q8-min", "123456", "input");
  change("q8-max", "234567", "input");
  assert.match(document.getElementById("q8-answer").textContent, /\$123,456\.00–\$234,567\.00 inclusive/);
  assert.notEqual(chartData("q8-chart"), q8ChartBefore, "Q8 chart updates with its arbitrary price range");
  change("q8-reset", "", "click");
  assertEqual(document.getElementById("q8-min").value, "10000", "Q8 reset restores the minimum price");

  change("q9-year", "2025");
  const q9AnswerBefore = document.getElementById("q9-answer").textContent;
  const q9ChartBefore = chartData("q9-chart");
  change("q9-year", "2026");
  assert.notEqual(document.getElementById("q9-answer").textContent, q9AnswerBefore, "Q9 written answer updates with the selected year");
  assert.notEqual(chartData("q9-chart"), q9ChartBefore, "Q9 chart updates with the selected year");
  assert.equal(document.getElementById("q9-partial-warning").hidden, false, "Q9 warns when partial 2026 data are selected");
  assertEqual(document.getElementById("q9-table").children.length, 12, "Q9 keeps twelve monthly rows in the partial year");
  change("q9-year", "2023");
  assert.equal(document.getElementById("q9-partial-warning").hidden, true, "Q9 warning clears for complete years");
  change("q9-reset", "", "click");
  assertEqual(document.getElementById("q9-year").value, "2026", "Q9 reset restores the latest year default");
  const q10ChartBefore = chartData("q10-chart");
  const q10InitialAnswer = document.getElementById("q10-answer").textContent;
  change("q10-budget", "234567", "input");
  assert.notEqual(document.getElementById("q10-answer").textContent, q10InitialAnswer, "Q10 answer changes for an arbitrary budget");
  assert.notEqual(chartData("q10-chart"), q10ChartBefore, "Q10 histogram updates with its arbitrary budget");
  assert(window.renderedCharts.get("q10-chart").data.datasets[0].data.some(count => count > 0), "Q10 histogram updates for an arbitrary budget");
  change("q10-reset", "", "click");
  assertEqual(document.getElementById("q10-budget").value, "500000", "Q10 reset restores the default budget");

  console.log("Dashboard interaction checks passed: filters, Unknown handling, map selection, range sync, URL restore, comparison, sorting, themes, Q1–Q6 isolation, and Q7–Q10 updates.");
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
