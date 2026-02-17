function cloneProcess(raw) {
  return {
    id: String(raw.id),
    arrival: Number(raw.arrival),
    burst: Number(raw.burst),
    priority: Number(raw.priority ?? 0)
  };
}

function validateProcesses(processes) {
  if (!Array.isArray(processes) || !processes.length) {
    throw new Error("Provide at least one process");
  }

  for (const p of processes) {
    if (!p.id || Number.isNaN(Number(p.arrival)) || Number.isNaN(Number(p.burst))) {
      throw new Error("Invalid process format");
    }
    if (Number(p.arrival) < 0 || Number(p.burst) <= 0) {
      throw new Error("Arrival must be >= 0 and burst must be > 0");
    }
  }
}

function finalizeMetrics(jobs, timeline) {
  const metrics = [];

  for (const job of jobs.values()) {
    const completion = job.completion;
    const turnaround = completion - job.arrival;
    const waiting = turnaround - job.burst;
    const response = job.firstStart - job.arrival;

    metrics.push({
      id: job.id,
      arrival: job.arrival,
      burst: job.burst,
      priority: job.priority,
      completion,
      turnaround,
      waiting,
      response
    });
  }

  metrics.sort((a, b) => a.id.localeCompare(b.id));

  const n = metrics.length;
  const avg = {
    waiting: metrics.reduce((s, m) => s + m.waiting, 0) / n,
    turnaround: metrics.reduce((s, m) => s + m.turnaround, 0) / n,
    response: metrics.reduce((s, m) => s + m.response, 0) / n
  };

  const makespan = timeline.length ? timeline[timeline.length - 1].end : 0;
  const busy = timeline
    .filter((slot) => slot.pid !== "IDLE")
    .reduce((sum, slot) => sum + (slot.end - slot.start), 0);

  return {
    timeline,
    metrics,
    averages: {
      waiting: Number(avg.waiting.toFixed(3)),
      turnaround: Number(avg.turnaround.toFixed(3)),
      response: Number(avg.response.toFixed(3))
    },
    makespan,
    cpuUtilization: makespan ? Number(((busy / makespan) * 100).toFixed(2)) : 0
  };
}

function pushSlice(timeline, pid, start, end) {
  if (start === end) {
    return;
  }
  const last = timeline[timeline.length - 1];
  if (last && last.pid === pid && last.end === start) {
    last.end = end;
  } else {
    timeline.push({ pid, start, end });
  }
}

export function scheduleFcfs(input) {
  validateProcesses(input);
  const processes = input.map(cloneProcess).sort((a, b) => a.arrival - b.arrival || a.id.localeCompare(b.id));
  const timeline = [];
  const jobs = new Map();

  let time = 0;
  for (const p of processes) {
    const job = { ...p, remaining: p.burst, firstStart: null, completion: null };
    jobs.set(job.id, job);

    if (time < job.arrival) {
      pushSlice(timeline, "IDLE", time, job.arrival);
      time = job.arrival;
    }

    if (job.firstStart === null) {
      job.firstStart = time;
    }

    pushSlice(timeline, job.id, time, time + job.remaining);
    time += job.remaining;
    job.remaining = 0;
    job.completion = time;
  }

  return finalizeMetrics(jobs, timeline);
}

export function scheduleSjfNonPreemptive(input) {
  validateProcesses(input);
  const processes = input.map(cloneProcess).sort((a, b) => a.arrival - b.arrival || a.id.localeCompare(b.id));
  const jobs = new Map(processes.map((p) => [p.id, { ...p, remaining: p.burst, firstStart: null, completion: null }]));
  const timeline = [];

  let time = 0;
  let done = 0;

  while (done < processes.length) {
    const ready = [...jobs.values()]
      .filter((job) => job.remaining > 0 && job.arrival <= time)
      .sort((a, b) => a.burst - b.burst || a.arrival - b.arrival || a.id.localeCompare(b.id));

    if (!ready.length) {
      const nextArrival = Math.min(...[...jobs.values()].filter((j) => j.remaining > 0).map((j) => j.arrival));
      pushSlice(timeline, "IDLE", time, nextArrival);
      time = nextArrival;
      continue;
    }

    const job = ready[0];
    if (job.firstStart === null) {
      job.firstStart = time;
    }

    pushSlice(timeline, job.id, time, time + job.remaining);
    time += job.remaining;
    job.remaining = 0;
    job.completion = time;
    done += 1;
  }

  return finalizeMetrics(jobs, timeline);
}

export function schedulePriorityNonPreemptive(input) {
  validateProcesses(input);
  const processes = input.map(cloneProcess).sort((a, b) => a.arrival - b.arrival || a.id.localeCompare(b.id));
  const jobs = new Map(processes.map((p) => [p.id, { ...p, remaining: p.burst, firstStart: null, completion: null }]));
  const timeline = [];

  let time = 0;
  let done = 0;

  while (done < processes.length) {
    const ready = [...jobs.values()]
      .filter((job) => job.remaining > 0 && job.arrival <= time)
      .sort((a, b) => a.priority - b.priority || a.arrival - b.arrival || a.id.localeCompare(b.id));

    if (!ready.length) {
      const nextArrival = Math.min(...[...jobs.values()].filter((j) => j.remaining > 0).map((j) => j.arrival));
      pushSlice(timeline, "IDLE", time, nextArrival);
      time = nextArrival;
      continue;
    }

    const job = ready[0];
    if (job.firstStart === null) {
      job.firstStart = time;
    }

    pushSlice(timeline, job.id, time, time + job.remaining);
    time += job.remaining;
    job.remaining = 0;
    job.completion = time;
    done += 1;
  }

  return finalizeMetrics(jobs, timeline);
}

export function scheduleRoundRobin(input, quantum = 2) {
  validateProcesses(input);
  const q = Number(quantum);
  if (Number.isNaN(q) || q <= 0) {
    throw new Error("Quantum must be > 0");
  }

  const processes = input.map(cloneProcess).sort((a, b) => a.arrival - b.arrival || a.id.localeCompare(b.id));
  const jobs = new Map(processes.map((p) => [p.id, { ...p, remaining: p.burst, firstStart: null, completion: null }]));

  const timeline = [];
  const queue = [];

  let time = 0;
  let idx = 0;
  let done = 0;

  const enqueueArrivals = () => {
    while (idx < processes.length && processes[idx].arrival <= time) {
      queue.push(jobs.get(processes[idx].id));
      idx += 1;
    }
  };

  while (done < processes.length) {
    enqueueArrivals();

    if (!queue.length) {
      const nextArrival = processes[idx]?.arrival;
      if (nextArrival === undefined) {
        break;
      }
      pushSlice(timeline, "IDLE", time, nextArrival);
      time = nextArrival;
      enqueueArrivals();
    }

    const job = queue.shift();
    if (!job || job.remaining <= 0) {
      continue;
    }

    if (job.firstStart === null) {
      job.firstStart = time;
    }

    const runFor = Math.min(q, job.remaining);
    pushSlice(timeline, job.id, time, time + runFor);
    time += runFor;
    job.remaining -= runFor;

    enqueueArrivals();

    if (job.remaining > 0) {
      queue.push(job);
    } else {
      job.completion = time;
      done += 1;
    }
  }

  return finalizeMetrics(jobs, timeline);
}

export function parseProcessText(raw) {
  const lines = raw
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  if (!lines.length) {
    throw new Error("No process rows found");
  }

  return lines.map((line, index) => {
    const [id, arrival, burst, priority] = line.split(",").map((s) => s.trim());
    return {
      id: id || `P${index + 1}`,
      arrival: Number(arrival),
      burst: Number(burst),
      priority: priority === undefined || priority === "" ? 0 : Number(priority)
    };
  });
}

export function sampleProcesses() {
  return [
    { id: "P1", arrival: 0, burst: 7, priority: 2 },
    { id: "P2", arrival: 2, burst: 4, priority: 1 },
    { id: "P3", arrival: 4, burst: 1, priority: 4 },
    { id: "P4", arrival: 5, burst: 4, priority: 3 },
    { id: "P5", arrival: 6, burst: 3, priority: 2 }
  ];
}

export function formatProcessRows(processes) {
  return processes.map((p) => `${p.id},${p.arrival},${p.burst},${p.priority}`).join("\n");
}

export function runByName(name, processes, quantum = 2) {
  if (name === "fcfs") {
    return scheduleFcfs(processes);
  }
  if (name === "sjf") {
    return scheduleSjfNonPreemptive(processes);
  }
  if (name === "priority") {
    return schedulePriorityNonPreemptive(processes);
  }
  return scheduleRoundRobin(processes, quantum);
}
