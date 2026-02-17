<div align="center">
  <img src="docs/hero.svg" alt="Scheduler Studio Hero" width="100%" />
</div>

# Scheduler Studio

Interactive CPU scheduling simulator for comparing classic OS algorithms.

## Features

- Algorithms:
  - FCFS
  - SJF (non-preemptive)
  - Priority (non-preemptive)
  - Round Robin (configurable quantum)
- Editable process workload input (`id,arrival,burst,priority`)
- Visual Gantt timeline
- Per-process metrics:
  - completion
  - turnaround
  - waiting
  - response
- Aggregate metrics:
  - average waiting/turnaround/response
  - CPU utilization
  - makespan

## Run locally

```bash
cd /Users/mo/Downloads/scheduler-studio
python3 -m http.server 8866
```

Open: `http://127.0.0.1:8866`

## Tests

```bash
cd /Users/mo/Downloads/scheduler-studio
npm test
```

## Project files

- `/Users/mo/Downloads/scheduler-studio/index.html`
- `/Users/mo/Downloads/scheduler-studio/styles.css`
- `/Users/mo/Downloads/scheduler-studio/src/scheduler.js`
- `/Users/mo/Downloads/scheduler-studio/src/app.js`
- `/Users/mo/Downloads/scheduler-studio/tests/scheduler.test.mjs`
