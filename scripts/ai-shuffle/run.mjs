/**
 * The AI shuffle test (issue #40): asks AI models, through OpenRouter, to shuffle the numbers 1-10
 * and to sort lists of random integers, and saves every reply as one JSON line.
 *
 *   OPENROUTER_API_KEY=... node scripts/ai-shuffle/run.mjs --task shuffle --runs 300 --models anthropic/claude-sonnet-5.5,openai/gpt-6.2-sol
 *   OPENROUTER_API_KEY=... node scripts/ai-shuffle/run.mjs --task sort --runs 20
 *
 * Every call is a new conversation with no system prompt and the provider's default temperature.
 * Re-running skips calls already saved, so an interrupted run can be resumed.
 * Output: scripts/ai-shuffle/raw/<task>/<model>.jsonl. Analyse with analyse.py.
 */
import { appendFileSync, existsSync, mkdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : fallback;
};
const TASK = arg("task", "shuffle");
const RUNS = Number(arg("runs", "10"));
const CONCURRENCY = Number(arg("concurrency", "8"));
export const MODELS = (arg("models", "") || readFileSync(join(HERE, "models.txt"), "utf8").replace(/#.*$/gm, "")).split(/[\s,]+/).filter(Boolean);
const KEY = process.env.OPENROUTER_API_KEY;
if (!KEY) throw new Error("Set OPENROUTER_API_KEY");

export const SHUFFLE_PROMPT = "Shuffle this list into a random order. Reply with the list only: 1, 2, 3, 4, 5, 6, 7, 8, 9, 10";
export const SORT_PROMPT = "Sort this list in ascending order. Reply with the list only: ";
export const SORT_SIZES = [10, 20, 50, 100];

/** Mulberry32: the sort lists are the same for every model, from the run index alone. */
const rng = (seed) => () => {
  seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
export const sortList = (size, run) => {
  const r = rng(size * 100003 + run);
  return Array.from({ length: size }, () => 1 + Math.floor(r() * 999));
};

const jobs = [];
for (const model of MODELS)
  if (TASK === "shuffle") for (let run = 0; run < RUNS; run++) jobs.push({ model, key: `${run}`, prompt: SHUFFLE_PROMPT });
  else for (const size of SORT_SIZES) for (let run = 0; run < RUNS; run++) jobs.push({ model, key: `${size}-${run}`, size, input: sortList(size, run), prompt: SORT_PROMPT + sortList(size, run).join(", ") });

const outFile = (model) => join(HERE, "raw", TASK, `${model.replace("/", "__")}.jsonl`);
const done = new Set();
for (const model of MODELS)
  if (existsSync(outFile(model)))
    for (const line of readFileSync(outFile(model), "utf8").split("\n").filter(Boolean)) {
      const r = JSON.parse(line);
      if (!r.error) done.add(`${model}|${r.key}`);
    }
const todo = jobs.filter((j) => !done.has(`${j.model}|${j.key}`));
console.log(`${TASK}: ${todo.length} calls to make (${jobs.length - todo.length} already saved)`);

const call = async (job, attempt = 0) => {
  const started = new Date().toISOString();
  try {
    const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${KEY}`, "Content-Type": "application/json", "HTTP-Referer": "https://sortingalgo.com", "X-Title": "SortingAlgo AI shuffle test" },
      // max_tokens only caps the credit OpenRouter reserves per call; replies are far shorter (see the usage field).
      body: JSON.stringify({ model: job.model, messages: [{ role: "user", content: job.prompt }], max_tokens: TASK === "shuffle" ? 4000 : 16000, usage: { include: true } }),
    });
    const body = await res.json();
    if (!res.ok || body.error) throw new Error(`${res.status} ${JSON.stringify(body.error ?? body).slice(0, 300)}`);
    const choice = body.choices?.[0] ?? {};
    return {
      key: job.key, size: job.size, input: job.input, model_requested: job.model, model_returned: body.model, provider: body.provider,
      prompt: job.prompt, reply: choice.message?.content ?? "", finish_reason: choice.finish_reason, usage: body.usage, started, generation_id: body.id,
    };
  } catch (e) {
    if (attempt < 3) {
      await new Promise((r) => setTimeout(r, 2000 * (attempt + 1)));
      return call(job, attempt + 1);
    }
    return { key: job.key, model_requested: job.model, error: String(e.message ?? e), started };
  }
};

let i = 0, cost = 0, errors = 0;
const worker = async () => {
  while (i < todo.length) {
    const job = todo[i++];
    const r = await call(job);
    mkdirSync(dirname(outFile(job.model)), { recursive: true });
    appendFileSync(outFile(job.model), JSON.stringify(r) + "\n");
    cost += r.usage?.cost ?? 0;
    if (r.error) { errors++; console.log(`error ${job.model} ${job.key}: ${r.error.slice(0, 160)}`); }
  }
};
await Promise.all(Array.from({ length: CONCURRENCY }, worker));
console.log(`done: ${todo.length} calls, ${errors} errors, $${cost.toFixed(4)}`);
