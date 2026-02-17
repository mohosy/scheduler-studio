import {
  formatProcessRows,
  parseProcessText,
  runByName,
  sampleProcesses
} from "./scheduler.js";

const palette = [
  "#0ea5e9",
  "#22c55e",
  "#f97316",
  "#eab308",
  "#ef4444",
  "#a855f7",
  "#14b8a6",
  "#06b6d4"
];

const refs = {
  input: document.getElementById("process-input"),
  algo: document.getElementById("algo-select"),
  quantum: document.getElementById("quantum-input"),
  runBtn: document.getElementById("run-btn"),
  sampleBtn: document.getElementById("sample-btn"),
  status: document.getElementById("status"),
  gantt: document.getElementById("gantt"),
  summary: document.getElementById("summary"),
  metricsBody: document.querySelector("#metrics-table tbody")
};

function pidColor(pid) {
  let hash = 0;
  for (let i = 0; i < pid.length; i += 1) {
    hash = (hash * 31 + pid.charCodeAt(i)) >>> 0;
  }
  return palette[hash % palette.length];
}

function setStatus(message, isError = false) {
  refs.status.textContent = message;
  refs.status.style.color = isError ? "#fca5a5" : "#9ef2c5";
}

function renderTimeline(timeline) {
  refs.gantt.innerHTML = "";

  if (!timeline.length) {
    refs.gantt.textContent = "No timeline generated";
    return;
  }

  const total = timeline[timeline.length - 1].end - timeline[0].start || 1;

  for (const slice of timeline) {
    const slot = document.createElement("div");
    slot.className = `slot ${slice.pid === "IDLE" ? "idle" : ""}`;

    const width = Math.max(48, ((slice.end - slice.start) / total) * 1000);
    slot.style.width = `${width}px`;

    if (slice.pid !== "IDLE") {
      slot.style.background = `linear-gradient(145deg, ${pidColor(slice.pid)}cc, ${pidColor(slice.pid)}99)`;
    }

    const pid = document.createElement("div");
    pid.className = "pid";
    pid.textContent = slice.pid;

    const range = document.createElement("div");
    range.className = "range";
    range.textContent = `${slice.start} -> ${slice.end}`;

    slot.append(pid, range);
    refs.gantt.appendChild(slot);
  }
}

function renderSummary(result) {
  refs.summary.innerHTML = "";
  const items = [
    `CPU Utilization: ${result.cpuUtilization}%`,
    `Makespan: ${result.makespan}`,
    `Avg Waiting: ${result.averages.waiting}`,
    `Avg Turnaround: ${result.averages.turnaround}`,
    `Avg Response: ${result.averages.response}`
  ];

  for (const label of items) {
    const badge = document.createElement("div");
    badge.className = "badge";
    badge.textContent = label;
    refs.summary.appendChild(badge);
  }
}

function renderMetricsTable(metrics) {
  refs.metricsBody.innerHTML = "";
  for (const row of metrics) {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${row.id}</td>
      <td>${row.arrival}</td>
      <td>${row.burst}</td>
      <td>${row.priority}</td>
      <td>${row.completion}</td>
      <td>${row.turnaround}</td>
      <td>${row.waiting}</td>
      <td>${row.response}</td>
    `;
    refs.metricsBody.appendChild(tr);
  }
}

function runSimulation() {
  try {
    const processes = parseProcessText(refs.input.value);
    const algorithm = refs.algo.value;
    const quantum = Number(refs.quantum.value || 2);

    const result = runByName(algorithm, processes, quantum);
    renderTimeline(result.timeline);
    renderSummary(result);
    renderMetricsTable(result.metrics);
    setStatus(`Simulation complete with ${algorithm.toUpperCase()}`);
  } catch (error) {
    setStatus(error.message || "Simulation failed", true);
  }
}

function init() {
  refs.input.value = formatProcessRows(sampleProcesses());
  refs.runBtn.addEventListener("click", runSimulation);
  refs.sampleBtn.addEventListener("click", () => {
    refs.input.value = formatProcessRows(sampleProcesses());
    setStatus("Loaded sample workload");
  });

  refs.algo.addEventListener("change", () => {
    const showQuantum = refs.algo.value === "rr";
    refs.quantum.disabled = !showQuantum;
    refs.quantum.parentElement.style.opacity = showQuantum ? "1" : "0.5";
  });

  refs.algo.dispatchEvent(new Event("change"));
  runSimulation();
}

init();
