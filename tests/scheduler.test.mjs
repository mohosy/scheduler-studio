import test from "node:test";
import assert from "node:assert/strict";

import {
  formatProcessRows,
  parseProcessText,
  runByName,
  sampleProcesses,
  scheduleFcfs,
  scheduleRoundRobin,
  scheduleSjfNonPreemptive
} from "../src/scheduler.js";

test("parseProcessText parses CSV lines", () => {
  const raw = "P1,0,5,2\nP2,2,3,1";
  const p = parseProcessText(raw);
  assert.equal(p.length, 2);
  assert.equal(p[0].id, "P1");
  assert.equal(p[1].burst, 3);
});

test("FCFS yields expected order and completion", () => {
  const result = scheduleFcfs([
    { id: "P1", arrival: 0, burst: 3, priority: 0 },
    { id: "P2", arrival: 1, burst: 2, priority: 0 }
  ]);

  const p1 = result.metrics.find((m) => m.id === "P1");
  const p2 = result.metrics.find((m) => m.id === "P2");
  assert.equal(p1.completion, 3);
  assert.equal(p2.completion, 5);
});

test("SJF non-preemptive prefers shorter ready burst", () => {
  const result = scheduleSjfNonPreemptive([
    { id: "P1", arrival: 0, burst: 7, priority: 0 },
    { id: "P2", arrival: 0, burst: 2, priority: 0 },
    { id: "P3", arrival: 0, burst: 4, priority: 0 }
  ]);

  const order = result.timeline.filter((s) => s.pid !== "IDLE").map((s) => s.pid);
  assert.deepEqual(order, ["P2", "P3", "P1"]);
});

test("Round robin slices by quantum", () => {
  const result = scheduleRoundRobin(
    [
      { id: "P1", arrival: 0, burst: 5, priority: 0 },
      { id: "P2", arrival: 0, burst: 5, priority: 0 }
    ],
    2
  );

  const order = result.timeline.map((s) => s.pid);
  assert.deepEqual(order.slice(0, 4), ["P1", "P2", "P1", "P2"]);
});

test("runByName dispatches all modes", () => {
  const processes = sampleProcesses();
  const modes = ["fcfs", "sjf", "priority", "rr"];
  for (const mode of modes) {
    const result = runByName(mode, processes, 2);
    assert.ok(result.metrics.length > 0);
    assert.ok(result.timeline.length > 0);
  }
});

test("formatProcessRows round-trips sample list", () => {
  const rows = formatProcessRows(sampleProcesses());
  const parsed = parseProcessText(rows);
  assert.equal(parsed.length, sampleProcesses().length);
});
