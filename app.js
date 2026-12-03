const PRICE_MIN = 10000;
const PRICE_MAX = 5000000;
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 2 });
const percentFormat = new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const charts = new Map();
const colors = ["#176b87", "#d08436", "#4d916b", "#9d638f", "#5476a5", "#bb6255"];
const DISTANCE_BIN_SIZE = 1;
const DISTANCE_BIN_COUNT = 16;
const medianDistanceMarker = {
  id: "medianDistanceMarker",
  afterDatasetsDraw(chart, _args, options) {
    if (!Number.isFinite(options.value)) return;
    const scale = chart.scales.x;
    const area = chart.chartArea;
    const index = Math.floor(options.value / options.binSize);
    const fraction = options.value / options.binSize - index;
    const first = scale.getPixelForValue(index);
    const second = scale.getPixelForValue(index + 1);
    const x = first + (second - first) * fraction;
    if (x < area.left || x > area.right) return;

    const context = chart.ctx;
    context.save();
    context.beginPath();
    context.setLineDash([5, 4]);
    context.strokeStyle = "#a63d35";
    context.lineWidth = 2;
    context.moveTo(x, area.top);
    context.lineTo(x, area.bottom);
    context.stroke();
    context.setLineDash([]);
    context.fillStyle = "#8b302b";
    context.font = "600 12px system-ui, sans-serif";
    context.textAlign = x > area.right - 120 ? "right" : "left";
    context.fillText(options.label, x + (context.textAlign === "left" ? 6 : -6), area.top + 14);
    context.restore();
  }
};

function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = "";
  let quoted = false;

  for (let index = 0; index < text.length; index += 1) {
    const character = text[index];
    const next = text[index + 1];
    if (character === '"' && quoted && next === '"') {
      field += '"';
      index += 1;
    } else if (character === '"') {
      quoted = !quoted;
    } else if (character === "," && !quoted) {
      row.push(field);
      field = "";
    } else if ((character === "\n" || character === "\r") && !quoted) {
      if (character === "\r" && next === "\n") index += 1;
      row.push(field);
      if (row.some(value => value !== "")) rows.push(row);
      row = [];
      field = "";
    } else {
      field += character;
    }
  }
  if (field !== "" || row.length) {
    row.push(field);
    rows.push(row);
  }
  return rows;
}

function numeric(value) {
  if (value === undefined || value === null || value.trim() === "") return null;
  const result = Number(value);
  return Number.isFinite(result) ? result : null;
}

function median(values) {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}

function sameNumber(first, second) {
  return first !== null && second !== null
    && Math.abs(first - second) <= Number.EPSILON * 8 * Math.max(1, Math.abs(first), Math.abs(second));
}

function mean(values) {
  return values.length ? values.reduce((total, value) => total + value, 0) / values.length : null;
}

function cityName(row) {
  return `${row.city}, ${row.state}`;
}

function hasValidPrice(row) {
  return row.sale_price !== null && row.sale_price >= PRICE_MIN && row.sale_price <= PRICE_MAX;
}

function saleYear(row) {
  return row.sale_date ? Number(row.sale_date.slice(0, 4)) : null;
}

function daysOnMarket(row) {
  if (!row.list_date || !row.contract_date) return null;
  const listed = Date.parse(`${row.list_date}T00:00:00Z`);
  const contracted = Date.parse(`${row.contract_date}T00:00:00Z`);
  if (!Number.isFinite(listed) || !Number.isFinite(contracted)) return null;
  return (contracted - listed) / 86400000;
}

function groupBy(rows, keyFn) {
  const groups = new Map();
  rows.forEach(row => {
    const key = keyFn(row);
    if (key === null || key === undefined || key === "") return;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(row);
  });
  return groups;
}

function formatPrice(value) {
  return value === null || !Number.isFinite(value) ? "Not available" : usd.format(value);
}

function formatCompactPrice(value) {
  if (value === null || !Number.isFinite(value)) return "Not available";
  const absolute = Math.abs(value);
  if (absolute >= 1000000) return `$${formatNumber(value / 1000000, 1)}M`;
  if (absolute >= 1000) return `$${formatNumber(value / 1000, 1)}k`;
  return formatPrice(value);
}

function formatNumber(value, digits = 2) {
  if (value === null || !Number.isFinite(value)) return "Not available";
  return new Intl.NumberFormat("en-US", { maximumFractionDigits: digits }).format(value);
}

function formatPercent(value) {
  return value === null || !Number.isFinite(value) ? "Not available" : `${percentFormat.format(value)}%`;
}

function setAnswer(id, text) {
  document.getElementById(id).textContent = text;
}

function setTable(id, rows) {
  const body = document.getElementById(id);
  body.replaceChildren();
  if (!rows.length) {
    const tr = document.createElement("tr");
    const td = document.createElement("td");
    td.colSpan = body.closest("table").querySelectorAll("thead th").length;
    td.textContent = "No records match these conditions.";
    tr.append(td);
    body.append(tr);
    return;
  }
  rows.forEach(row => {
    const tr = document.createElement("tr");
    if (row.highlight) tr.classList.add("highlight");
    row.cells.forEach((value, index) => {
      const td = document.createElement("td");
      td.textContent = value;
      if (row.classes?.[index]) td.className = row.classes[index];
      tr.append(td);
    });
    body.append(tr);
  });
}

function showChartUnavailable(canvas) {
  const note = document.createElement("p");
  note.className = "chart-unavailable";
  note.textContent = "The chart library did not load. The complete results remain available in the table.";
  canvas.replaceWith(note);
}

function drawChart(id, type, data, options = {}) {
  const canvas = document.getElementById(id);
  if (!window.Chart) {
    if (canvas?.tagName === "CANVAS") showChartUnavailable(canvas);
    return;
  }
  const config = {
    type,
    data,
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: "index", intersect: false },
      plugins: {
        legend: { display: data.datasets.length > 1, position: "bottom" },
        title: { display: true, text: options.title, color: "#1d2a35", font: { size: 14, weight: "600" } },
        tooltip: { callbacks: options.tooltip || {} },
        medianDistanceMarker: options.medianMarker || {}
      },
      scales: options.scales || undefined,
      indexAxis: options.indexAxis || "x"
    },
    plugins: options.extraPlugins || []
  };
  if (charts.has(id)) {
    charts.get(id).destroy();
    charts.delete(id);
  }
  charts.set(id, new Chart(canvas, config));
}

function valueAxis(title, formatter) {
  return {
    beginAtZero: true,
    title: { display: true, text: title },
    ticks: formatter ? { callback: formatter } : {}
  };
}

function chartColor(index) {
  return colors[index % colors.length];
}

function populateSelect(select, values, labelFn = value => String(value), preferred = null) {
  select.replaceChildren();
  values.forEach(value => {
    const option = document.createElement("option");
    option.value = String(value);
    option.textContent = labelFn(value);
    select.append(option);
  });
  if (preferred !== null && values.some(value => String(value) === String(preferred))) {
    select.value = String(preferred);
  }
}

function renderFixedQuestions(rows, cities, campuses) {
  const validRows = rows.filter(hasValidPrice);

  const q1Groups = groupBy(validRows, cityName);
  const q1 = [...q1Groups.entries()].map(([city, group]) => ({
    city,
    count: group.length,
    median: median(group.map(row => row.sale_price))
  })).sort((a, b) => b.median - a.median || a.city.localeCompare(b.city));
  const highestPrice = q1[0]?.median ?? null;
  const q1Ties = q1.filter(item => item.median === highestPrice);
  setAnswer("overview-highest-price", formatCompactPrice(highestPrice));
  setAnswer("overview-highest-city", q1Ties.length
    ? q1Ties.map(item => item.city).join("; ")
    : "No valid sale prices");
  setAnswer("q1-answer", q1Ties.length
    ? `Highest median: ${q1Ties.map(item => `${item.city} (${formatPrice(item.median)})`).join("; ")}.`
    : "No valid sale prices are available.");
  setTable("q1-table", q1.map(item => ({
    cells: [item.city, item.count.toLocaleString("en-US"), formatPrice(item.median)],
    highlight: item.median === highestPrice
  })));
  drawChart("q1-chart", "bar", {
    labels: q1.map(item => item.city),
    datasets: [{ label: "Median sale price (USD)", data: q1.map(item => item.median), backgroundColor: chartColor(0) }]
  }, {
    title: "Median sale price by city (valid prices)",
    indexAxis: "y",
    scales: { x: { ...valueAxis("Median sale price (USD)", value => formatCompactPrice(value)) }, y: { reverse: true, ticks: { autoSkip: false } } },
    tooltip: { label: context => `Median: ${formatPrice(context.raw)}` }
  });

  const q2 = [...groupBy(rows, cityName).entries()].map(([city, group]) => {
    const prices = group.map(row => row.sale_price).filter(value => value !== null);
    const cityMedian = median(prices);
    const cityMean = mean(prices);
    return { city, count: prices.length, mean: cityMean, median: cityMedian, gap: (cityMean - cityMedian) / cityMedian };
  }).filter(item => item.median !== null && item.median !== 0)
    .sort((a, b) => b.gap - a.gap || a.city.localeCompare(b.city));
  const largestGap = q2[0]?.gap ?? null;
  const largestGapCities = q2.filter(item => sameNumber(item.gap, largestGap));
  setAnswer("overview-largest-gap", largestGap === null ? "Not available" : formatPercent(largestGap * 100));
  setAnswer("overview-gap-city", largestGapCities.length ? largestGapCities.map(item => item.city).join("; ") : "Q2 · all sale prices");
  setAnswer("q2-answer", largestGapCities.length
    ? `${largestGapCities.map(item => item.city).join("; ")} ${largestGapCities.length === 1 ? "has" : "tie for"} the largest gap: the mean is ${formatPercent(largestGap * 100)} above the median (${formatPrice(largestGapCities[0].mean)} vs. ${formatPrice(largestGapCities[0].median)}). Because this question keeps every recorded price, unusually high values can pull the mean above the midpoint; the median is less affected by those extremes.`
    : "No city has enough non-missing sale prices for this comparison.");
  setTable("q2-table", q2.map(item => ({
    cells: [item.city, formatPrice(item.mean), formatPrice(item.median), formatPercent(item.gap * 100)],
    highlight: sameNumber(item.gap, largestGap)
  })));
  drawChart("q2-chart", "scatter", {
    datasets: [{
      label: "City",
      data: q2.map(item => ({ x: item.median, y: item.mean, city: item.city })),
      pointRadius: 5,
      pointHoverRadius: 7,
      backgroundColor: chartColor(0)
    }]
  }, {
    title: "Mean versus median sale price by city (all rows)",
    scales: {
      x: { ...valueAxis("Median sale price (USD)", value => formatCompactPrice(value)) },
      y: { ...valueAxis("Mean sale price (USD)", value => formatCompactPrice(value)) }
    },
    tooltip: {
      title: items => items[0]?.raw?.city || "",
      label: item => `Mean ${formatPrice(item.raw.y)} · median ${formatPrice(item.raw.x)}`
    }
  });

  function rankedMeans(groupMap) {
    const values = [...groupMap.entries()].map(([city, group]) => ({
      city,
      count: group.filter(row => row.sale_price !== null).length,
      total: group.reduce((sum, row) => sum + (row.sale_price ?? 0), 0)
    })).filter(item => item.count > 0).map(item => ({ ...item, value: item.total / item.count }))
      .sort((a, b) => {
        const difference = BigInt(b.total) * BigInt(a.count) - BigInt(a.total) * BigInt(b.count);
        return difference > 0n ? 1 : difference < 0n ? -1 : a.city.localeCompare(b.city);
      });
    const ranks = new Map();
    let previous = null;
    let rank = 0;
    values.forEach((item, index) => {
      const tied = previous && BigInt(item.total) * BigInt(previous.count) === BigInt(previous.total) * BigInt(item.count);
      if (index === 0 || !tied) rank = index + 1;
      ranks.set(item.city, rank);
      previous = item;
    });
    return { values, ranks };
  }
  const allRanks = rankedMeans(groupBy(rows, cityName));
  const validRanks = rankedMeans(groupBy(validRows, cityName));
  const q3 = cities.map(city => ({
    city,
    allMean: allRanks.values.find(item => item.city === city)?.value ?? null,
    validMean: validRanks.values.find(item => item.city === city)?.value ?? null,
    allRank: allRanks.ranks.get(city) ?? null,
    validRank: validRanks.ranks.get(city) ?? null
  })).map(item => ({ ...item, change: item.allRank !== null && item.validRank !== null ? item.validRank - item.allRank : null }))
    .sort((a, b) => a.city.localeCompare(b.city));
  const changed = q3.filter(item => item.change !== null && item.change !== 0);
  const largestMove = changed.length ? Math.max(...changed.map(item => Math.abs(item.change))) : 0;
  const largestMoveCities = changed.filter(item => Math.abs(item.change) === largestMove);
  setAnswer("q3-answer", changed.length
    ? `${changed.length} of ${q3.length} cities change rank. Largest movement: ${largestMoveCities.map(item => `${item.city} (${item.change > 0 ? "down" : "up"} ${Math.abs(item.change)} ${Math.abs(item.change) === 1 ? "position" : "positions"})`).join("; ")}. Positive changes mean a lower rank after filtering to valid prices.`
    : "No city changes rank when using only valid sale prices.");
  setTable("q3-table", q3.map(item => ({
    cells: [item.city, item.allRank ?? "Not ranked", item.validRank ?? "Not ranked", item.change === null ? "Not available" : item.change > 0 ? `Down ${item.change}` : item.change < 0 ? `Up ${Math.abs(item.change)}` : "No change", formatPrice(item.allMean), formatPrice(item.validMean)]
  })));
  const q3ChartRows = [...q3].sort((a, b) => (a.allRank ?? Infinity) - (b.allRank ?? Infinity) || a.city.localeCompare(b.city));
  drawChart("q3-chart", "bar", {
    labels: q3ChartRows.map(item => item.city),
    datasets: [
      { label: "All rows", data: q3ChartRows.map(item => item.allRank), backgroundColor: chartColor(0), borderRadius: 3 },
      { label: "Valid sale prices", data: q3ChartRows.map(item => item.validRank), backgroundColor: chartColor(1), borderRadius: 3 }
    ]
  }, {
    title: "Mean sale-price rank by city (rank 1 is highest)",
    indexAxis: "y",
    scales: {
      x: { reverse: true, min: 1, max: cities.length, title: { display: true, text: "Mean-price rank (rank 1 is highest)" }, ticks: { stepSize: 1, precision: 0 } },
      y: { reverse: true, ticks: { autoSkip: false } }
    },
    tooltip: { label: context => `${context.dataset.label}: rank ${context.raw ?? "not available"}` }
  });

  const q4Groups = groupBy(validRows.filter(row => [2024, 2025].includes(saleYear(row))), row => row.university);
  const q4 = campuses.map(campus => {
    const group = q4Groups.get(campus) || [];
    const values = year => group.filter(row => saleYear(row) === year).map(row => row.sale_price);
    const prices24 = values(2024);
    const prices25 = values(2025);
    const median24 = median(prices24);
    const median25 = median(prices25);
    return { campus, median24, median25, count24: prices24.length, count25: prices25.length, change: median24 && median25 !== null ? ((median25 - median24) / median24) * 100 : null };
  });
  const increases = q4.filter(item => item.change !== null && item.change > 0);
  const largestIncrease = increases.length ? Math.max(...increases.map(item => item.change)) : null;
  const increaseTies = largestIncrease === null ? [] : increases.filter(item => sameNumber(item.change, largestIncrease));
  const decreases = q4.filter(item => item.change !== null && item.change < 0);
  setAnswer("overview-increase", largestIncrease === null ? "Not available" : formatPercent(largestIncrease));
  setAnswer("overview-increase-campus", increaseTies.length
    ? increaseTies.map(item => item.campus).join("; ")
    : "Q4 · 2024 to 2025");
  setAnswer("q4-answer", `Largest increase: ${increaseTies.length ? increaseTies.map(item => `${item.campus} (${formatPercent(item.change)})`).join("; ") : "none with both years available"}. Campus areas with decreases: ${decreases.length ? decreases.map(item => `${item.campus} (${formatPercent(item.change)})`).join("; ") : "none"}.`);
  setTable("q4-table", q4.map(item => ({
    cells: [item.campus, formatPrice(item.median24), formatPrice(item.median25), formatPercent(item.change), item.count24.toLocaleString("en-US"), item.count25.toLocaleString("en-US")],
    highlight: item.change !== null && sameNumber(item.change, largestIncrease)
  })));
  const q4ChartRows = [...q4].sort((a, b) => {
    if (a.change === null) return b.change === null ? a.campus.localeCompare(b.campus) : 1;
    if (b.change === null) return -1;
    return b.change - a.change || a.campus.localeCompare(b.campus);
  });
  drawChart("q4-chart", "bar", {
    labels: q4ChartRows.map(item => item.campus),
    datasets: [{ label: "Median sale price change 2024–2025 (%)", data: q4ChartRows.map(item => item.change), backgroundColor: q4ChartRows.map(item => item.change === null ? "#aebdc5" : item.change < 0 ? "#bb6255" : chartColor(2)) }]
  }, {
    title: "Change in median sale price, 2024 to 2025",
    indexAxis: "y",
    scales: { x: { title: { display: true, text: "Percentage change (%)" }, ticks: { callback: value => `${value}%` } }, y: { reverse: true, ticks: { autoSkip: false } } },
    tooltip: { label: context => `${formatPercent(context.raw)} change` }
  });

  const q5Groups = groupBy(validRows.map(row => ({ ...row, dom: daysOnMarket(row) })).filter(row => row.dom !== null), row => row.university);
  const q5 = campuses.map(campus => {
    const group = q5Groups.get(campus) || [];
    return { campus, count: group.length, median: median(group.map(row => row.dom)) };
  });
  const domValues = q5.map(item => item.median).filter(value => value !== null);
  const fastest = domValues.length ? Math.min(...domValues) : null;
  const slowest = domValues.length ? Math.max(...domValues) : null;
  const fastestAreas = q5.filter(item => item.median === fastest && fastest !== null);
  const slowestAreas = q5.filter(item => item.median === slowest && slowest !== null);
  setAnswer("overview-fastest", fastest === null ? "Not available" : `${formatNumber(fastest)} days`);
  setAnswer("overview-fastest-campus", fastestAreas.length ? fastestAreas.map(item => item.campus).join("; ") : "Q5 · days to contract");
  setAnswer("q5-answer", `Fastest: ${fastestAreas.length ? fastestAreas.map(item => `${item.campus} (${formatNumber(item.median)} days)`).join("; ") : "not available"}. Slowest: ${slowestAreas.length ? slowestAreas.map(item => `${item.campus} (${formatNumber(item.median)} days)`).join("; ") : "not available"}.`);
  setTable("q5-table", q5.map(item => ({
    cells: [item.campus, item.count.toLocaleString("en-US"), item.median === null ? "Not available" : `${formatNumber(item.median)} days`],
    highlight: item.median !== null && (item.median === fastest || item.median === slowest)
  })));
  const q5ChartRows = [...q5].sort((a, b) => {
    if (a.median === null) return b.median === null ? a.campus.localeCompare(b.campus) : 1;
    if (b.median === null) return -1;
    return b.median - a.median || a.campus.localeCompare(b.campus);
  });
  drawChart("q5-chart", "bar", {
    labels: q5ChartRows.map(item => item.campus),
    datasets: [{ label: "Median days on market (days)", data: q5ChartRows.map(item => item.median), backgroundColor: chartColor(2) }]
  }, {
    title: "Median days on market by campus area",
    indexAxis: "y",
    scales: { x: { ...valueAxis("Median days on market (days)") }, y: { reverse: true, ticks: { autoSkip: false } } },
    tooltip: { label: context => `${formatNumber(context.raw)} days` }
  });

  const q6 = campuses.map(campus => {
    const group = validRows.filter(row => row.university === campus && row.tax_annual_amount !== null && row.tax_annual_amount > 0 && row.tax_annual_amount < row.sale_price * 0.1);
    const taxTotal = group.length ? group.reduce((total, row) => total + row.tax_annual_amount, 0) : null;
    const saleTotal = group.length ? group.reduce((total, row) => total + row.sale_price, 0) : null;
    return { campus, count: group.length, taxTotal, saleTotal, burden: saleTotal ? taxTotal / saleTotal * 100 : null };
  });
  const taxValues = q6.map(item => item.burden).filter(value => value !== null);
  const lowestTax = taxValues.length ? Math.min(...taxValues) : null;
  const highestTax = taxValues.length ? Math.max(...taxValues) : null;
  const lowTaxAreas = q6.filter(item => sameNumber(item.burden, lowestTax));
  const highTaxAreas = q6.filter(item => sameNumber(item.burden, highestTax));
  setAnswer("q6-answer", `Highest tax burden: ${highTaxAreas.length ? highTaxAreas.map(item => `${item.campus} (${formatPercent(item.burden)})`).join("; ") : "not available"}. Lowest: ${lowTaxAreas.length ? lowTaxAreas.map(item => `${item.campus} (${formatPercent(item.burden)})`).join("; ") : "not available"}.`);
  setTable("q6-table", q6.map(item => ({
    cells: [item.campus, item.count.toLocaleString("en-US"), formatPrice(item.taxTotal), formatPrice(item.saleTotal), formatPercent(item.burden)],
    highlight: sameNumber(item.burden, highestTax) || sameNumber(item.burden, lowestTax)
  })));
  const q6ChartRows = [...q6].sort((a, b) => {
    if (a.burden === null) return b.burden === null ? a.campus.localeCompare(b.campus) : 1;
    if (b.burden === null) return -1;
    return b.burden - a.burden || a.campus.localeCompare(b.campus);
  });
  drawChart("q6-chart", "bar", {
    labels: q6ChartRows.map(item => item.campus),
    datasets: [{ label: "Annual tax burden (%)", data: q6ChartRows.map(item => item.burden), backgroundColor: chartColor(3) }]
  }, {
    title: "Annual property tax as a share of sale prices",
    indexAxis: "y",
    scales: { x: { ...valueAxis("Annual taxes / sale prices (%)", value => `${value}%`) }, y: { reverse: true, ticks: { autoSkip: false } } },
    tooltip: { label: context => `${formatPercent(context.raw)} tax burden` }
  });
}

function setupInteractive(rows, cities, campuses) {
  const beds = [...new Set(rows.map(row => row.beds).filter(value => value !== null))].sort((a, b) => a - b);
  const defaultBedroomCount = beds.includes(3) ? 3 : beds[0];
  populateSelect(document.getElementById("q7-beds"), beds, value => `${value} bedrooms`, defaultBedroomCount);
  document.getElementById("q7-beds").addEventListener("change", () => updateQ7(rows));
  document.getElementById("q7-reset").addEventListener("click", () => {
    document.getElementById("q7-beds").value = String(defaultBedroomCount);
    updateQ7(rows);
  });
  updateQ7(rows);

  ["q8-min", "q8-max"].forEach(id => document.getElementById(id).addEventListener("input", () => updateQ8(rows)));
  document.getElementById("q8-reset").addEventListener("click", () => {
    document.getElementById("q8-min").value = String(PRICE_MIN);
    document.getElementById("q8-max").value = String(PRICE_MAX);
    updateQ8(rows);
  });
  updateQ8(rows);

  const datedRows = rows.filter(row => saleYear(row) !== null);
  const cityCounts = groupBy(datedRows, cityName);
  const q9Cities = [...cityCounts.keys()].sort((a, b) => cityCounts.get(b).length - cityCounts.get(a).length || a.localeCompare(b));
  const years = [...new Set(datedRows.map(saleYear))].sort((a, b) => a - b);
  const defaultCity = q9Cities[0] || "";
  const defaultYear = years[years.length - 1];
  populateSelect(document.getElementById("q9-city"), q9Cities, value => value, defaultCity);
  populateSelect(document.getElementById("q9-year"), years, value => String(value), defaultYear);
  ["q9-city", "q9-year"].forEach(id => document.getElementById(id).addEventListener("change", () => updateQ9(rows)));
  document.getElementById("q9-reset").addEventListener("click", () => {
    document.getElementById("q9-city").value = defaultCity;
    document.getElementById("q9-year").value = String(defaultYear);
    updateQ9(rows);
  });
  updateQ9(rows);

  const defaultCampus = campuses[0] || "";
  populateSelect(document.getElementById("q10-campus"), campuses, value => value, defaultCampus);
  ["q10-budget", "q10-beds"].forEach(id => document.getElementById(id).addEventListener("input", () => updateQ10(rows)));
  document.getElementById("q10-campus").addEventListener("change", () => updateQ10(rows));
  document.getElementById("q10-reset").addEventListener("click", () => {
    document.getElementById("q10-campus").value = defaultCampus;
    document.getElementById("q10-budget").value = "500000";
    document.getElementById("q10-beds").value = "3";
    updateQ10(rows);
  });
  updateQ10(rows);
}

function updateQ7(rows) {
  const selectedBeds = Number(document.getElementById("q7-beds").value);
  const grouped = groupBy(rows.filter(row => hasValidPrice(row) && row.beds === selectedBeds), cityName);
  const results = [...grouped.entries()].map(([city, group]) => ({ city, count: group.length, median: median(group.map(row => row.sale_price)) }))
    .sort((a, b) => a.median - b.median || a.city.localeCompare(b.city));
  const lowest = results[0]?.median ?? null;
  const ties = results.filter(item => item.median === lowest);
  setAnswer("q7-answer", ties.length
    ? `${ties.map(item => item.city).join("; ")} ${ties.length === 1 ? "has" : "tie for"} the lowest median at ${formatPrice(lowest)} for ${selectedBeds} bedrooms.`
    : `No sales with valid prices were found for exactly ${selectedBeds} bedrooms.`);
  setTable("q7-table", results.map(item => ({
    cells: [item.city, item.count.toLocaleString("en-US"), formatPrice(item.median)],
    highlight: item.median === lowest
  })));
  drawChart("q7-chart", "bar", {
    labels: results.map(item => item.city),
    datasets: [{ label: "Median sale price (USD)", data: results.map(item => item.median), backgroundColor: results.map(item => item.median === lowest ? "#4d916b" : chartColor(0)) }]
  }, {
    title: `Median sale price by city (${selectedBeds} bedrooms)`,
    indexAxis: "y",
    scales: { x: { ...valueAxis("Median sale price (USD)", value => formatCompactPrice(value)) }, y: { reverse: true, ticks: { autoSkip: false } } },
    tooltip: { label: context => `Median: ${formatPrice(context.raw)}` }
  });
}

function updateQ8(rows) {
  const min = numeric(document.getElementById("q8-min").value);
  const max = numeric(document.getElementById("q8-max").value);
  if (min === null || max === null || min < 0 || max < 0 || min > max) {
    setAnswer("q8-answer", "Enter a non-negative minimum and maximum sale price, with the minimum no greater than the maximum.");
    setTable("q8-table", []);
    drawChart("q8-chart", "bar", { labels: [], datasets: [{ label: "Median days on market (days)", data: [], backgroundColor: chartColor(2) }] }, { title: "Median days on market by city", scales: { x: { ...valueAxis("Median days on market (days)") } } });
    return;
  }
  const groups = groupBy(rows.filter(row => hasValidPrice(row) && row.sale_price >= min && row.sale_price <= max && daysOnMarket(row) !== null), cityName);
  const results = [...groups.entries()].map(([city, group]) => ({
    city,
    count: group.length,
    median: median(group.map(daysOnMarket))
  })).sort((a, b) => a.median - b.median || a.city.localeCompare(b.city));
  const shortest = results[0]?.median ?? null;
  const ties = results.filter(item => item.median === shortest);
  setAnswer("q8-answer", ties.length
    ? `${ties.map(item => item.city).join("; ")} ${ties.length === 1 ? "has" : "tie for"} the shortest median time on market at ${formatNumber(shortest)} days, using ${formatPrice(min)}–${formatPrice(max)} inclusive.`
    : `No valid-price sales with both listing dates fall between ${formatPrice(min)} and ${formatPrice(max)} inclusive.`);
  setTable("q8-table", results.map(item => ({
    cells: [item.city, item.count.toLocaleString("en-US"), `${formatNumber(item.median)} days`],
    highlight: item.median === shortest
  })));
  drawChart("q8-chart", "bar", {
    labels: results.map(item => item.city),
    datasets: [{ label: "Median days on market (days)", data: results.map(item => item.median), backgroundColor: results.map(item => item.median === shortest ? "#4d916b" : chartColor(2)) }]
  }, {
    title: "Median days on market by city in selected price range",
    indexAxis: "y",
    scales: { x: { ...valueAxis("Median days on market (days)") }, y: { ticks: { autoSkip: false } } },
    tooltip: { label: context => `${formatNumber(context.raw)} days` }
  });
}

function updateQ9(rows) {
  const city = document.getElementById("q9-city").value;
  const year = Number(document.getElementById("q9-year").value);
  document.getElementById("q9-partial-warning").hidden = year !== 2026;
  const counts = Array(12).fill(0);
  rows.forEach(row => {
    if (cityName(row) !== city || saleYear(row) !== year) return;
    const month = Number(row.sale_date.slice(5, 7));
    if (month >= 1 && month <= 12) counts[month - 1] += 1;
  });
  const highest = Math.max(...counts);
  const mostSales = highest > 0 ? MONTHS.filter((_, index) => counts[index] === highest) : [];
  setAnswer("q9-answer", mostSales.length
    ? `Most sales: ${mostSales.join("; ")} with ${highest.toLocaleString("en-US")} ${highest === 1 ? "sale" : "sales"} in ${city} during ${year}.`
    : `No records with a sale date were found for ${city} in ${year}.`);
  setTable("q9-table", MONTHS.map((month, index) => ({
    cells: [month, counts[index].toLocaleString("en-US")],
    highlight: highest > 0 && counts[index] === highest
  })));
  drawChart("q9-chart", "line", {
    labels: MONTHS,
    datasets: [{ label: "Sales (count)", data: counts, borderColor: chartColor(0), backgroundColor: "rgb(23 107 135 / 15%)", fill: true, tension: 0.2 }]
  }, {
    title: `Monthly sales in ${city} (${year}; all recorded sale prices)`,
    scales: { x: { title: { display: true, text: "Month" } }, y: { ...valueAxis("Sales count (sales)") } },
    tooltip: { label: context => `${context.raw.toLocaleString("en-US")} sales` }
  });
}

function drawQ10Histogram(distances, distanceMedian, matchingSales) {
  const maximum = distances.length ? Math.max(...distances) : 0;
  const binCount = Math.max(DISTANCE_BIN_COUNT, Math.floor(maximum / DISTANCE_BIN_SIZE) + 1);
  const counts = Array(binCount).fill(0);
  distances.forEach(distance => {
    const index = Math.floor(distance / DISTANCE_BIN_SIZE);
    if (index >= 0 && index < binCount) counts[index] += 1;
  });
  const labels = counts.map((_, index) => `${index}–<${index + 1}`);
  drawChart("q10-chart", "bar", {
    labels,
    datasets: [{ label: "Matching sales", data: counts, backgroundColor: chartColor(1), borderRadius: 3 }]
  }, {
    title: `Distance to campus · ${matchingSales.toLocaleString("en-US")} matching sales, ${distances.length.toLocaleString("en-US")} with distance`,
    scales: {
      x: { title: { display: true, text: "Distance to campus (miles)" }, ticks: { autoSkip: true, maxRotation: 0 } },
      y: { ...valueAxis("Matching sales (count)") }
    },
    medianMarker: distanceMedian === null ? {} : {
      value: distanceMedian,
      binSize: DISTANCE_BIN_SIZE,
      label: `Median ${formatNumber(distanceMedian)} mi`
    },
    extraPlugins: distanceMedian === null ? [] : [medianDistanceMarker],
    tooltip: {
      title: items => `${items[0]?.label ?? ""} miles`,
      label: context => `${context.raw.toLocaleString("en-US")} matching ${context.raw === 1 ? "sale" : "sales"}`
    }
  });
}

function updateQ10(rows) {
  const campus = document.getElementById("q10-campus").value;
  const budget = numeric(document.getElementById("q10-budget").value);
  const beds = numeric(document.getElementById("q10-beds").value);
  if (budget === null || beds === null || budget < 0 || beds < 0 || !Number.isInteger(beds)) {
    setAnswer("q10-answer", "Enter a non-negative maximum budget and a whole-number minimum bedroom count.");
    setTable("q10-table", []);
    drawQ10Histogram([], null, 0);
    return;
  }
  const matches = rows.filter(row => row.university === campus && hasValidPrice(row) && row.sale_price <= budget && row.beds !== null && row.beds >= beds);
  const distances = matches.map(row => row.miles_to_campus).filter(value => value !== null);
  const distanceMedian = median(distances);
  setAnswer("q10-answer", matches.length && distances.length
    ? `${formatNumber(distanceMedian)} miles is the median distance for ${matches.length.toLocaleString("en-US")} matching sales in ${campus}; ${distances.length.toLocaleString("en-US")} have a recorded campus distance.`
    : matches.length
      ? `${matches.length.toLocaleString("en-US")} sales in ${campus} match the filters, but none has a recorded campus distance.`
      : `No valid-price sales in ${campus} meet the maximum budget of ${formatPrice(budget)} and minimum ${beds} bedrooms.`);
  setTable("q10-table", matches.length ? [{
    cells: [campus, formatPrice(budget), beds.toLocaleString("en-US"), matches.length.toLocaleString("en-US"), distances.length.toLocaleString("en-US"), formatNumber(distanceMedian)]
  }] : []);
  drawQ10Histogram(distances, distanceMedian, matches.length);
}

async function loadDashboard() {
  const status = document.getElementById("load-status");
  try {
    const response = await fetch("data/college_town_home_sales.csv");
    if (!response.ok) throw new Error(`Dataset request returned ${response.status}.`);
    const parsed = parseCsv(await response.text());
    const headers = parsed.shift().map(value => value.replace(/^\uFEFF/, "").trim());
    const index = Object.fromEntries(headers.map((header, position) => [header, position]));
    const records = parsed.map(values => ({
      listing_id: values[index.listing_id],
      city: values[index.city],
      state: values[index.state],
      university: values[index.university],
      sale_price: numeric(values[index.sale_price]),
      beds: numeric(values[index.beds]),
      tax_annual_amount: numeric(values[index.tax_annual_amount]),
      miles_to_campus: numeric(values[index.miles_to_campus]),
      list_date: values[index.list_date] || null,
      contract_date: values[index.contract_date] || null,
      sale_date: values[index.sale_date] || null
    }));
    const cities = [...new Set(records.map(cityName))].sort((a, b) => a.localeCompare(b));
    const campuses = [...new Set(records.map(row => row.university))].sort((a, b) => a.localeCompare(b));
    renderFixedQuestions(records, cities, campuses);
    setupInteractive(records, cities, campuses);
    status.textContent = `${records.length.toLocaleString("en-US")} sale records loaded. Q1–Q6 use the full dataset; Q7–Q10 update with their controls.`;
  } catch (error) {
    status.textContent = `The sales data could not be loaded. ${error.message}`;
    status.classList.add("error");
  }
}

loadDashboard();
