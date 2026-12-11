// Tests for the OpenCode 2 Telegram plugin. Run with:
//   node --test image/app/test_sch_telegram_plugin.mjs

import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { PassThrough } from "node:stream";

const PLUGIN_PATH = new URL(
  "../opencode-templates/plugin/sch-telegram.js",
  import.meta.url,
).href;

let importSeq = 0;

async function loadPlugin(t, { enabled = true, inbound = true, timeout = 5, throttle = 0 } = {}) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "sch-plugin-test-"));
  const approval = path.join(tmp, "approval");
  const spool = path.join(tmp, "spool");
  const activity = path.join(tmp, "activity");
  const presence = path.join(tmp, "presence.json");
  const marker = path.join(tmp, "telegram-enabled");
  const saved = { ...process.env };
  Object.assign(process.env, {
    SCH_TELEGRAM_SPOOL_DIR: spool,
    SCH_APPROVAL_DIR: approval,
    SCH_ACTIVITY_DIR: activity,
    SCH_COMMAND_SHELL_PRESENCE_FILE: presence,
    SCH_TELEGRAM_ENABLED_MARKER: marker,
    SCH_ACTIVITY_THROTTLE_MS: String(throttle),
    SCH_APPROVAL_TIMEOUT_S: String(timeout),
    SCH_EXECUTION_MODE: "interactive",
  });
  if (enabled) fs.writeFileSync(marker, JSON.stringify({ interaction_enabled: inbound }));
  const events = new PassThrough({ objectMode: true });
  const hooks = {};
  const register = (domain) => (name, fn) => {
    hooks[`${domain}.${name}`] = fn;
  };
  t.after(() => {
    events.end();
    fs.rmSync(tmp, { recursive: true, force: true });
  });
  try {
    // The plugin reads env at import time. Drive its public event stream and
    // acknowledge each event only after the consumer has handled it.
    const { default: plugin } = await import(`${PLUGIN_PATH}?v=${importSeq++}`);
    const cleanup = await plugin.setup({
      tool: { hook: register("tool") },
      permission: { hook: register("permission") },
      event: {
        async *subscribe() {
          for await (const { event, handled } of events) {
            yield event;
            handled();
          }
        },
      },
    });
    t.after(cleanup);
    const emit = (type, data) => new Promise((handled) => events.write({ event: { type, data }, handled }));
    return { hooks, emit, approval, spool, activity, presence };
  } finally {
    process.env = saved;
  }
}

function spoolEvents(spool) {
  if (!fs.existsSync(spool)) return [];
  return fs
    .readdirSync(spool)
    .sort()
    .map((name) => JSON.parse(fs.readFileSync(path.join(spool, name), "utf-8")));
}

function depositWhenRequested(t, approval, outcome) {
  const requests = path.join(approval, "requests");
  const interval = setInterval(() => {
    if (!fs.existsSync(requests)) return;
    const files = fs.readdirSync(requests).filter((n) => n.endsWith(".json"));
    if (!files.length) return;
    const rid = files[0].replace(/\.json$/, "");
    const decisions = path.join(approval, "decisions");
    fs.mkdirSync(decisions, { recursive: true });
    fs.writeFileSync(
      path.join(decisions, `${rid}.json`),
      JSON.stringify({ id: rid, outcome, source: "telegram" }),
    );
    clearInterval(interval);
  }, 50);
  t.after(() => clearInterval(interval));
}

function activityRecords(activity) {
  if (!fs.existsSync(activity)) return {};
  const records = {};
  for (const name of fs.readdirSync(activity).sort()) {
    records[name.replace(/\.json$/, "")] = JSON.parse(
      fs.readFileSync(path.join(activity, name), "utf-8"),
    );
  }
  return records;
}

async function evaluatePermission(hooks) {
  const evaluation = { sessionID: "session-1", action: "shell", resources: ["ls *"], effect: "ask" };
  await hooks["permission.evaluate"](evaluation);
  return evaluation.effect;
}

test("without Telegram config only the activity hooks are registered", async (t) => {
  const { hooks, emit, spool, activity } = await loadPlugin(t, { enabled: false });
  assert.equal(hooks["permission.evaluate"], undefined);
  assert.ok(hooks["tool.execute.before"]);
  await emit("session.execution.started", { sessionID: "ses1" });
  await emit("session.text.ended", { sessionID: "ses1", text: "hi" });
  // Activity marker written, but nothing ever reaches the Telegram spool.
  assert.equal(activityRecords(activity).ses1.state, "busy");
  await emit("session.execution.succeeded", { sessionID: "ses1" });
  assert.equal(fs.existsSync(spool), false);
});

test("configured plugin intercepts only the evaluate permission hook", async (t) => {
  const { hooks } = await loadPlugin(t);
  assert.deepEqual(Object.keys(hooks).filter((key) => key.startsWith("permission.")), ["permission.evaluate"]);
});

test("activity markers: busy on text or tool activity, idle on completion", async (t) => {
  const { hooks, emit, activity } = await loadPlugin(t);
  await emit("session.text.delta", { sessionID: "sesA", delta: "a" });
  assert.equal(activityRecords(activity).sesA.state, "busy");
  await hooks["tool.execute.after"]({ tool: "bash", sessionID: "sesA" });
  assert.equal(activityRecords(activity).sesA.state, "busy");
  await emit("session.execution.succeeded", { sessionID: "sesA" });
  assert.equal(activityRecords(activity).sesA.state, "idle");
});

test("an execution error also marks the session idle", async (t) => {
  const { emit, activity } = await loadPlugin(t, { enabled: false });
  await emit("session.execution.started", { sessionID: "sesE" });
  assert.equal(activityRecords(activity).sesE.state, "busy");
  await emit("session.execution.failed", { sessionID: "sesE" });
  assert.equal(activityRecords(activity).sesE.state, "idle");
});

test("busy writes are throttled per session", async (t) => {
  const { emit, activity } = await loadPlugin(t, { throttle: 60000 });
  await emit("session.text.delta", { sessionID: "sesT", delta: "1" });
  const first = activityRecords(activity).sesT.ts;
  await emit("session.text.delta", { sessionID: "sesT", delta: "2" });
  // Second write suppressed by the throttle window.
  assert.equal(activityRecords(activity).sesT.ts, first);
  // Idle bypasses the throttle.
  await emit("session.idle", { sessionID: "sesT" });
  assert.equal(activityRecords(activity).sesT.state, "idle");
});

test("observational without the inbound channel", async (t) => {
  const { hooks, approval, spool } = await loadPlugin(t, { inbound: false });
  assert.equal(await evaluatePermission(hooks), "ask");
  assert.equal(fs.existsSync(approval), false);
  const events = spoolEvents(spool);
  assert.equal(events.length, 1);
  assert.equal(events[0].type, "permission-request");
  assert.equal(events[0].payload.request_id, undefined);
  assert.equal(events[0].payload.tool, "shell");
  assert.equal(events[0].payload.detail, "ls *");
});

test("attached session creates no approval broker or spool event", async (t) => {
  const { hooks, approval, spool, presence } = await loadPlugin(t);
  fs.writeFileSync(presence, JSON.stringify({
    version: 1,
    state: "attached",
    expires_at: 4102444800,
    leases: [{
      shellId: "shell-1",
      attachmentId: "client-1",
      attached_at: 1,
      expires_at: 4102444800,
    }],
  }));
  assert.equal(await evaluatePermission(hooks), "ask");
  assert.equal(fs.existsSync(approval), false);
  assert.equal(fs.existsSync(spool), false);
});

test("remote approve allows the evaluated request", async (t) => {
  const { hooks, approval, spool } = await loadPlugin(t);
  depositWhenRequested(t, approval, "approve");
  assert.equal(await evaluatePermission(hooks), "allow");
  const events = spoolEvents(spool);
  assert.equal(events.length, 1);
  assert.equal(events[0].type, "permission-request");
  assert.deepEqual(fs.readdirSync(path.join(approval, "requests")), [`${events[0].payload.request_id}.json`]);
  assert.equal(events[0].payload.detail, "ls *");
});

test("remote deny rejects the evaluated request", async (t) => {
  const { hooks, approval } = await loadPlugin(t);
  depositWhenRequested(t, approval, "deny");
  assert.equal(await evaluatePermission(hooks), "deny");
});

test("timeout keeps the native prompt and claims the decision slot", async (t) => {
  const { hooks, approval } = await loadPlugin(t, { timeout: 0 });
  assert.equal(await evaluatePermission(hooks), "ask");
  const decisions = fs.readdirSync(path.join(approval, "decisions"));
  assert.equal(decisions.length, 1);
  const decision = JSON.parse(
    fs.readFileSync(path.join(approval, "decisions", decisions[0]), "utf-8"),
  );
  assert.equal(decision.outcome, "timeout");
});

test("pre-resolved timeout keeps the native prompt", async (t) => {
  const { hooks, approval } = await loadPlugin(t);
  depositWhenRequested(t, approval, "timeout");
  assert.equal(await evaluatePermission(hooks), "ask");
});

test("presence fallback returns to native without waiting for timeout", async (t) => {
  const { hooks, approval } = await loadPlugin(t, { timeout: 30 });
  depositWhenRequested(t, approval, "fallback");
  const started = Date.now();
  assert.equal(await evaluatePermission(hooks), "ask");
  assert.ok(Date.now() - started < 5000);
});

test("native reply resolves the timed-out broker request for the session", async (t) => {
  const { hooks, emit, approval } = await loadPlugin(t, { timeout: 0 });
  assert.equal(await evaluatePermission(hooks), "ask");
  // The remote wait timed out; the operator then replies from the TUI.
  await emit("permission.replied", { sessionID: "session-1", requestID: "native-id", reply: "once" });
  const nativeDir = path.join(approval, "native");
  const markers = fs.readdirSync(nativeDir);
  assert.deepEqual(markers, fs.readdirSync(path.join(approval, "decisions")));
  assert.equal(markers.length, 1);
  const marker = JSON.parse(
    fs.readFileSync(path.join(nativeDir, markers[0]), "utf-8"),
  );
  assert.equal(marker.outcome, "once");
});
