"use strict";

const byId = (id) => document.getElementById(id);
const metroAreas = new Set(["서울", "경기", "인천"]);
const areas = [
  "서울", "경기", "인천", "강원", "대전", "세종", "충북", "충남",
  "대구", "경북", "부산", "울산", "경남", "전북", "전남광주", "제주",
];
const fields = ["인문사회", "자연과학", "예체능", "공학", "의학"];
const records = window.TUITION_DATA.map(([name, foundation, region, previous, current]) => ({
  name, foundation, region, previous, current,
}));
const filters = byId("filters");
const foundation = byId("foundation");
const region = byId("region");
const search = byId("school-search");
const magnitude = new Intl.NumberFormat("ko-KR", {
  minimumFractionDigits: 1, maximumFractionDigits: 1,
});
const exact = new Intl.NumberFormat("ko-KR", { maximumFractionDigits: 1 });
const collator = new Intl.Collator("ko-KR");
let selected = records;

function element(tag, className = "", text = "") {
  const node = document.createElement(tag);
  if (className) node.className = className;
  node.textContent = text;
  return node;
}

function inRegion(row, value) {
  if (!value) return true;
  if (value === "metro") return metroAreas.has(row.region);
  if (value === "other") return !metroAreas.has(row.region);
  return row.region === value;
}

function matchesFoundation(row) {
  if (!foundation.value) return true;
  if (foundation.value === "public") return ["국립", "공립"].includes(row.foundation);
  return row.foundation === foundation.value;
}

function summarize(rows, column = 0) {
  let previous = 0, current = 0, up = 0, flat = 0, down = 0;
  for (const row of rows) {
    const a = row.previous[column];
    const b = row.current[column];
    if (a <= 0 || b <= 0) continue;
    previous += a;
    current += b;
    if (b > a) up++;
    else if (b < a) down++;
    else flat++;
  }
  const count = up + flat + down;
  if (!count) return null;
  return {
    count, up, flat, down,
    previous: previous / count,
    current: current / count,
    difference: (current - previous) / count,
    rate: previous === current ? 0 : (current - previous) / previous * 100,
  };
}

function money(value) {
  return magnitude.format(value / 10000);
}

function rate(value) {
  return `${value > 0 ? "+" : ""}${value.toFixed(2)}%`;
}

function share(count, total) {
  return `${(count / total * 100).toFixed(1)}%`;
}

function shownLabel(select) {
  return select.selectedOptions[0].textContent;
}

function empty(container, message = "조건에 맞는 대학교·캠퍼스가 없습니다.") {
  container.replaceChildren(element("p", "empty", message));
}

function renderMetrics(summary) {
  byId("average-25").textContent = summary ? money(summary.previous) : "—";
  byId("average-26").textContent = summary ? money(summary.current) : "—";
  for (const unit of document.querySelectorAll(".amount-unit")) unit.hidden = !summary;
  const change = byId("change-rate");
  change.textContent = summary ? rate(summary.rate) : "—";
  change.classList.toggle("negative", Boolean(summary && summary.rate < 0));
  let changeLabel = "비교 대상 없음";
  if (summary) {
    const difference = summary.difference;
    if (!difference) changeLabel = "전년과 동일";
    else if (Math.abs(difference) < 1000) changeLabel = `${exact.format(Math.abs(difference))}원 ${difference > 0 ? "상승" : "하락"}`;
    else changeLabel = `${money(Math.abs(difference))}만 원 ${difference > 0 ? "상승" : "하락"}`;
  }
  byId("change-amount").textContent = changeLabel;
  byId("up-rate").textContent = summary ? share(summary.up, summary.count) : "—";
  byId("up-count").textContent = summary ? `${summary.count}곳 중 ${summary.up}곳` : "0곳";
}

function chartLine(amount, maximum, style, label) {
  const line = element("div", "chart-line");
  const track = element("div", "rail");
  const bar = element("i", style);
  bar.style.setProperty("--size", `${amount / maximum * 100}%`);
  track.setAttribute("aria-hidden", "true");
  track.append(bar);
  const value = element("span", "chart-number", money(amount));
  value.setAttribute("aria-label", `${label} ${money(amount)}만 원`);
  line.append(track, value);
  return line;
}

function renderYearChart(summary) {
  const container = byId("year-chart");
  byId("year-heading").textContent = region.value ? "선택 지역의 평균 등록금" : "권역별 평균 등록금";
  if (!summary) return empty(container);
  const groups = region.value
    ? [[shownLabel(region), summary]]
    : [["수도권", summarize(selected.filter((row) => inRegion(row, "metro")))],
       ["비수도권", summarize(selected.filter((row) => inRegion(row, "other")))]];
  const maximum = Math.max(1000000, Math.ceil(Math.max(...groups.flatMap(([, entry]) =>
    entry ? [entry.previous, entry.current] : [0])) / 1000000) * 1000000);
  const series = groups.map(([label, entry]) => {
    const group = element("div", "series");
    const title = element("div", "series-title");
    title.append(element("strong", "", label), element("span", "", `${entry?.count ?? 0}곳`));
    group.append(title);
    if (!entry) group.append(element("p", "unit", "비교 대상 없음"));
    else group.append(chartLine(entry.previous, maximum, "before", "2025년"),
      chartLine(entry.current, maximum, "current", "2026년"));
    return group;
  });
  const axis = element("div", "axis-labels");
  axis.setAttribute("aria-hidden", "true");
  axis.append(element("span", "", "0"), element("span", "", magnitude.format(maximum / 10000).replace(/\.0$/, "")));
  container.replaceChildren(...series, axis);
}

function renderDirection(summary) {
  const container = byId("direction-chart");
  byId("direction-total").textContent = summary ? `${summary.count}곳` : "";
  if (!summary) return empty(container);
  const distribution = [
    ["상승", summary.up, "tone-up"],
    ["동결", summary.flat, "tone-flat"],
    ["하락", summary.down, "tone-down"],
  ];
  const bar = element("div", "direction-bar");
  bar.setAttribute("aria-hidden", "true");
  const rows = element("div", "direction-rows");
  for (const [label, value, tone] of distribution) {
    const fraction = share(value, summary.count);
    if (value) {
      const segment = element("i", tone);
      segment.style.width = fraction;
      bar.append(segment);
    }
    const item = element("div", "direction-row");
    const name = element("span");
    name.append(element("i", `swatch ${tone}`), document.createTextNode(label));
    item.append(name, element("strong", "", `${value}곳`), element("span", "", fraction));
    rows.append(item);
  }
  container.replaceChildren(bar, rows);
}

function renderRank() {
  const container = byId("region-chart");
  const ranked = areas
    .map((label) => [label, summarize(selected.filter((row) => row.region === label))])
    .filter(([, summary]) => summary)
    .sort(([left, a], [right, b]) => b.rate - a.rate || collator.compare(left, right));
  byId("region-chart-context").textContent = `${ranked.length}개 지역`;
  if (!ranked.length) return empty(container);
  const low = Math.min(0, ...ranked.map(([, entry]) => entry.rate));
  const high = Math.max(0, ...ranked.map(([, entry]) => entry.rate));
  const span = high - low || 1;
  const zero = -low / span * 100;
  container.replaceChildren(...ranked.map(([label, entry]) => {
    const row = element("button", "rank-row");
    row.type = "button";
    row.value = label;
    row.setAttribute("aria-pressed", String(region.value === label));
    row.setAttribute("aria-label", `${label} ${rate(entry.rate)}, ${entry.count}곳. 지역 필터 ${region.value === label ? "해제" : "적용"}`);
    const rail = element("span", "rank-bar");
    rail.setAttribute("aria-hidden", "true");
    rail.style.setProperty("--zero", `${zero}%`);
    const bar = element("i", entry.rate < 0 ? "negative" : "");
    bar.style.setProperty("--size", `${Math.abs(entry.rate) / span * 100}%`);
    bar.style.setProperty("--left", `${zero + Math.min(0, entry.rate) / span * 100}%`);
    rail.append(bar);
    row.append(element("span", "rank-name", label), rail, element("span", "chart-number rank-value", rate(entry.rate)),
      element("span", "rank-count", `${entry.count}곳`));
    return row;
  }));
}

function renderFields() {
  const container = byId("field-chart");
  const chart = fields.map((label, index) => [label, summarize(selected, index + 1)]);
  if (!chart.some(([, entry]) => entry)) return empty(container, "선택한 학교의 계열별 비교 자료가 없습니다.");
  const maximum = Math.ceil(Math.max(...chart.flatMap(([, entry]) => entry ?
    [entry.previous, entry.current] : [0])) / 1000000) * 1000000;
  container.replaceChildren(...chart.map(([label, summary]) => {
    const row = element("div", "field-line");
    const title = element("div", "field-title");
    title.append(element("strong", "", label), element("span", "", summary ?
      `${summary.count}곳 · ${rate(summary.rate)}` : "비교 자료 없음"));
    row.append(title);
    if (summary) row.append(chartLine(summary.previous, maximum, "before", "2025년"),
      chartLine(summary.current, maximum, "current", "2026년"));
    return row;
  }));
}

function searchKey(value) {
  return value.toLocaleLowerCase("ko-KR").replace(/\s/g, "");
}

function renderTable() {
  const term = searchKey(search.value);
  const rows = selected.filter((record) => searchKey(record.name).includes(term));
  byId("table-count").textContent = `${selected.length}곳`;
  byId("search-count").textContent = `검색 결과 ${rows.length}곳`;
  const tbody = byId("school-rows");
  if (!rows.length) {
    const row = element("tr");
    const cell = element("td", "", "조건에 맞는 학교·캠퍼스가 없습니다.");
    cell.colSpan = 6;
    row.append(cell);
    tbody.replaceChildren(row);
    return;
  }
  tbody.replaceChildren(...rows.map((record) => {
    const row = element("tr");
    const { name, foundation, region, previous, current } = record;
    const values = [name, foundation, region, `${money(previous[0])}만 원`,
      `${money(current[0])}만 원`, rate((current[0] - previous[0]) / previous[0] * 100)];
    row.append(...values.map((value) => element("td", "", value)));
    return row;
  }));
}

function render() {
  selected = records.filter((row) => matchesFoundation(row) && inRegion(row, region.value));
  const summary = summarize(selected);
  byId("selection-context").textContent = `${shownLabel(foundation)} · ${shownLabel(region)} · ${selected.length}곳`;
  byId("reset-filters").disabled = !foundation.value && !region.value && !search.value;
  renderMetrics(summary);
  renderYearChart(summary);
  renderDirection(summary);
  renderRank();
  renderFields();
  renderTable();
}

function setupMedia() {
  const tabs = [byId("video-tab"), byId("pdf-tab")];
  const panels = tabs.map((tab) => byId(tab.getAttribute("aria-controls")));
  const video = byId("report-video");
  const pdf = byId("report-pdf");
  const videoPath = video.querySelector("source").getAttribute("src");
  const openLink = byId("media-link");
  const previousPage = byId("pdf-previous");
  const nextPage = byId("pdf-next");
  const pageTopics = [
    "수도권과 비수도권 핵심 지표",
    "학교별 등록금과 증감률 분포",
    "지역별 평균 등록금과 증감",
    "설립구분과 계열별 비교",
    "비교 대상, 자료와 산식",
  ];
  let pageIndex = 0;
  function renderPage() {
    const number = pageIndex + 1;
    pdf.src = `pdf-pages/page-${number}.webp`;
    pdf.alt = `대학 등록금 보고서 ${number}쪽, ${pageTopics[pageIndex]}`;
    byId("pdf-position").textContent = `${number} / ${pageTopics.length}쪽`;
    previousPage.disabled = pageIndex === 0;
    nextPage.disabled = pageIndex === pageTopics.length - 1;
    byId("pdf-scroll").scrollTop = 0;
  }
  previousPage.addEventListener("click", () => {
    if (pageIndex === 0) return;
    pageIndex--;
    renderPage();
    if (previousPage.disabled) nextPage.focus();
  });
  nextPage.addEventListener("click", () => {
    if (pageIndex >= pageTopics.length - 1) return;
    pageIndex++;
    renderPage();
    if (nextPage.disabled) previousPage.focus();
  });
  function activate(index) {
    for (const [i, tab] of tabs.entries()) {
      tab.setAttribute("aria-selected", String(i === index));
      tab.tabIndex = i === index ? 0 : -1;
      panels[i].hidden = i !== index;
    }
    if (index === 1) {
      video.pause();
      if (!pdf.hasAttribute("src")) renderPage();
    }
    openLink.setAttribute("href", index === 1 ? pdf.dataset.src : videoPath);
    openLink.textContent = index === 1 ? "원본 PDF 열기 ↗" : "새 탭에서 열기 ↗";
  }
  for (const [index, tab] of tabs.entries()) {
    tab.addEventListener("click", () => activate(index));
    tab.addEventListener("keydown", (event) => {
      if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
      event.preventDefault();
      const next = event.key === "Home" ? 0 : event.key === "End" ? tabs.length - 1 : (index + 1) % tabs.length;
      activate(next);
      tabs[next].focus();
    });
  }
}

byId("region-options").append(...areas.map((label) => element("option", "", label)));
filters.addEventListener("change", render);
filters.addEventListener("submit", (event) => event.preventDefault());
filters.addEventListener("reset", (event) => {
  event.preventDefault();
  foundation.value = "";
  region.value = "";
  search.value = "";
  render();
});
search.addEventListener("input", () => {
  byId("reset-filters").disabled = !foundation.value && !region.value && !search.value;
  renderTable();
});
byId("region-chart").addEventListener("click", (event) => {
  const target = event.target.closest(".rank-row");
  if (!target) return;
  const next = region.value === target.value ? "" : target.value;
  region.value = next;
  render();
  const sameRow = [...byId("region-chart").children].find((row) => row.value === target.value);
  sameRow?.focus({ preventScroll: true });
});
setupMedia();
render();
