#!/usr/bin/env node
// Fail the build if an image pin would trigger Claude Code's model-upgrade
// dialog on a fresh Bedrock workspace (runtime-image R12a).
// Usage: check-claude-model-pins.mjs [--binary PATH]. Pins come from the env.
// Exit 1 for a bad pin, 2 when the binary or its catalog cannot be checked.

import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const TIERS = ["opus", "sonnet", "haiku"];

function defaultBinary() {
  // The claude on PATH in the image is SCH's workspace dispatcher.
  const root = execFileSync("npm", ["root", "-g"], { encoding: "utf8" }).trim();
  return join(root, "@anthropic-ai", "claude-code", "bin", "claude.exe");
}

function queryModels(binary, home, tier) {
  // `--model sonnet` can resolve to Sonnet 4.5 even when the picker row
  // named "Sonnet" advertises 5.5. Ask for the applied alias explicitly.
  // Never pass the image pins, credentials or workspace settings to the probe:
  // a pin must be compared with the binary's default, not with itself.
  const requests = ["initialize", "get_settings"].map((subtype) => ({
    type: "control_request", request_id: subtype, request: { subtype },
  }));
  const output = execFileSync(binary, [
    "--model", tier, "--bare", "--print", "--verbose", "--strict-mcp-config",
    "--no-session-persistence", "--input-format", "stream-json", "--output-format", "stream-json",
  ], {
    cwd: home,
    input: requests.map((request) => JSON.stringify(request)).join("\n") + "\n",
    encoding: "utf8",
    timeout: 30000,
    killSignal: "SIGKILL",
    env: {
      HOME: home,
      PATH: process.env.PATH,
      CLAUDE_CODE_USE_BEDROCK: "1",
      AWS_REGION: process.env.AWS_REGION || "us-east-1",
      AWS_EC2_METADATA_DISABLED: "true",
      CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC: "1",
      DISABLE_AUTOUPDATER: "1",
    },
  });
  const responses = new Map();
  for (const line of output.trim().split("\n")) {
    const { type, response } = JSON.parse(line);
    if (type === "control_response" && response?.subtype === "success") {
      responses.set(response.request_id, response.response);
    }
  }
  const applied = responses.get("get_settings")?.applied;
  const models = responses.get("initialize")?.models;
  if (!applied?.model || !Array.isArray(models)) {
    throw new Error(`Claude Code did not return its Bedrock models and resolved ${tier} alias`);
  }
  if (applied.apiProvider && applied.apiProvider !== "bedrock") {
    throw new Error(`expected Bedrock, but Claude Code selected ${applied.apiProvider}`);
  }
  const choices = models.map((row) => bedrockModel(row?.resolvedModel)).filter(Boolean);
  if (!choices.length) throw new Error("Claude Code did not return its Bedrock models");
  return { target: applied.model, choices };
}

function bedrockModel(profile) {
  // Keep the full ID for membership checks. Only the model's release number
  // counts for ordering: the date and Bedrock revision in haiku-4-5-20251001-v1:0
  // are not part of Claude's version. Region selects a profile of the same model.
  const id = /^(?:[a-z]{2,6}\.)?(anthropic\.claude-[\w:-]+)$/.exec(profile)?.[1];
  if (!id) return null;
  const release = id.slice("anthropic.claude-".length)
    .replace(/-v\d+(?::\d+)?$/, "")
    .replace(/-\d{8}$/, "");
  const parts = release.split("-");
  const tier = parts.find((part) => TIERS.includes(part));
  const numbers = parts.filter((part) => part !== tier);
  if (!tier || !numbers.length || !numbers.every((part) => /^\d+$/.test(part))) return null;
  const name = `${tier[0].toUpperCase()}${tier.slice(1)} ${numbers.join(".")}`;
  return { id, tier, name, version: numbers.map(Number) };
}

function compare(a, b) {
  for (let i = 0; i < Math.max(a.version.length, b.version.length); i++) {
    const difference = (a.version[i] ?? 0) - (b.version[i] ?? 0);
    if (difference) return difference;
  }
  return 0;
}

function checkTier(tier, catalog) {
  const name = `ANTHROPIC_DEFAULT_${tier.toUpperCase()}_MODEL`;
  const pin = process.env[name];
  const target = bedrockModel(catalog.target);
  if (target?.tier !== tier) throw new Error(`unrecognized Bedrock target for ${tier}: ${catalog.target}`);
  // An alias target need not have its own picker row.
  const known = [target, ...catalog.choices];
  if (!pin) return { ok: false, message: `${name} is not set` };
  const model = bedrockModel(pin);
  if (!model || !known.some((entry) => entry.id === model.id)) {
    return { ok: false, message: `${name}=${pin} is not a known Bedrock model in this Claude Code release` };
  }
  if (model.tier !== tier) return { ok: false, message: `${name}=${pin} belongs to ${model.tier}, not ${tier}` };
  if (compare(model, target) < 0) {
    return {
      ok: false,
      message: `${name}=${pin} is older than the Bedrock alias target ${target.name}; pin ${target.name} or newer`,
    };
  }
  const latest = known.filter((entry) => entry.tier === tier).sort(compare).at(-1);
  const note = compare(latest, model) > 0 ? `; note: newer ${latest.name} is known` : "";
  return { ok: true, message: `${name}=${pin} (${model.name}) >= Bedrock alias target ${target.name}${note}` };
}

function main(args) {
  if (args.length && (args.length !== 2 || args[0] !== "--binary")) {
    throw new Error("usage: check-claude-model-pins.mjs [--binary PATH]");
  }
  const binary = args.length ? resolve(args[1]) : defaultBinary();
  const home = mkdtempSync(join(tmpdir(), "sch-claude-pins-"));
  try {
    for (const tier of TIERS) {
      const { ok, message } = checkTier(tier, queryModels(binary, home, tier));
      console.log(`${ok ? "ok" : "FAIL"} ${tier}: ${message}`);
      if (!ok) process.exitCode = 1;
    }
  } finally {
    rmSync(home, { recursive: true, force: true });
  }
}

try {
  main(process.argv.slice(2));
} catch (err) {
  console.error(`check-claude-model-pins: ${err.message}`);
  process.exitCode = 2;
}
