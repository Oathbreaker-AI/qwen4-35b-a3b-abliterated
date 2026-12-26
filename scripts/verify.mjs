// Checks that every setup file and the README's prices, limits and cost example
// still match Oathbreaker's live model list. Node.js 22 or later, no dependencies, no key:
//   node scripts/verify.mjs
// Exits 1 and names each difference when something has drifted.
import { readFileSync } from "node:fs";

const MAIN = "oathbreaker-qwen4-35b-a3b";
const root = new URL("..", import.meta.url);
const read = path => readFileSync(new URL(path, root), "utf8");
const problems = [];
const fail = message => problems.push(message);

const response = await fetch("https://oathbreaker.ai/v1/models", { signal: AbortSignal.timeout(20_000) });
if (!response.ok) throw new Error(`GET /v1/models answered HTTP ${response.status}`);
const live = new Map((await response.json()).data.map(model => [model.id, model]));
const model = id => live.get(id) ?? (fail(`${id} is not in the live model list`), null);
const readme = read("README.md");
const block = name => readme.split(`<!-- ${name}:start -->`)[1]?.split(`<!-- ${name}:end -->`)[0] ?? (fail(`README: ${name} block not found`), "");
const number = text => Number(text.replace(/,/g, ""));
const readsImages = entry => entry.architecture?.input_modalities?.includes("image") ?? false;

// A JSON setup file's models: name -> { context, output, input types }.
function checkLimits(file, models, inputs) {
  if (!models[MAIN]) fail(`${file}: ${MAIN} missing`);
  for (const [id, entry] of Object.entries(models)) {
    const current = model(id);
    if (!current) continue;
    if (entry.limit?.context !== current.context_length) fail(`${file}: ${id} context ${entry.limit?.context}, live ${current.context_length}`);
    if (entry.limit?.output !== current.max_output_tokens) fail(`${file}: ${id} output ${entry.limit?.output}, live ${current.max_output_tokens}`);
    if ((inputs(entry) ?? []).includes("image") !== readsImages(current)) fail(`${file}: ${id} image input differs from the live list`);
  }
}

const openCode1 = JSON.parse(read("configs/opencode/opencode.json"));
checkLimits("configs/opencode/opencode.json", openCode1.provider.oathbreaker.models, entry => entry.modalities?.input);
if (openCode1.provider.oathbreaker.options.baseURL !== "https://oathbreaker.ai/v1") fail("configs/opencode/opencode.json: wrong baseURL");

const openCode2 = JSON.parse(read("configs/opencode/opencode.v2.json"));
checkLimits("configs/opencode/opencode.v2.json", openCode2.providers.oathbreaker.models, entry => entry.capabilities?.input);
if (openCode2.providers.oathbreaker.settings.baseURL !== "https://oathbreaker.ai/v1") fail("configs/opencode/opencode.v2.json: wrong baseURL");

// Codex: the few keys this file sets, one per line.
const codex = Object.fromEntries(read("configs/codex/config.toml").split("\n")
  .map(line => /^(\w+)\s*=\s*"?([^"]*)"?$/.exec(line.trim())).filter(Boolean).map(([, key, value]) => [key, value]));
if (codex.model !== MAIN) fail(`codex: model is ${codex.model}, expected ${MAIN}`);
const codexModel = model(codex.model);
if (codexModel) {
  if (Number(codex.model_context_window) !== codexModel.context_length) fail(`codex: model_context_window ${codex.model_context_window}, live ${codexModel.context_length}`);
  if (Number(codex.model_auto_compact_token_limit) !== Math.floor(codexModel.context_length * 0.7)) fail("codex: model_auto_compact_token_limit is not 70% of the window");
}
if (codex.base_url !== "https://oathbreaker.ai/v1" || codex.env_key !== "OATHBREAKER_API_KEY" || codex.wire_api !== "responses") fail("codex: provider settings changed");

// The compaction setting Oathbreaker's own Claude Code guide gives today.
const guide = await fetch("https://oathbreaker.ai/connect.md", { signal: AbortSignal.timeout(20_000) });
if (!guide.ok) throw new Error(`GET /connect.md answered HTTP ${guide.status}`);
const compactWindow = /CLAUDE_CODE_AUTO_COMPACT_WINDOW=(\d+)/.exec(await guide.text())?.[1];
if (!compactWindow) fail("https://oathbreaker.ai/connect.md no longer gives CLAUDE_CODE_AUTO_COMPACT_WINDOW");

// Claude Code: every model alias must be a live model, and Qwen4 takes the background (Haiku) jobs.
for (const file of ["configs/claude-code/env.sh", "configs/claude-code/env.ps1"]) {
  const text = read(file);
  for (const [, id] of text.matchAll(/(oathbreaker-[a-z0-9.-]+)/g)) model(id);
  if (!new RegExp(`ANTHROPIC_DEFAULT_HAIKU_MODEL\\W+${MAIN}`).test(text)) fail(`${file}: the Haiku alias should be ${MAIN}`);
  if (/ANTHROPIC_BASE_URL\W+https:\/\/oathbreaker\.ai\/v1/.test(text)) fail(`${file}: Claude Code's base URL must not end in /v1`);
  const compact = /CLAUDE_CODE_AUTO_COMPACT_WINDOW\W+(\d+)/.exec(text)?.[1];
  if (compactWindow && compact !== compactWindow) fail(`${file}: CLAUDE_CODE_AUTO_COMPACT_WINDOW ${compact}, live guide ${compactWindow}`);
}

// README price table, USD per million tokens.
const rows = [...block("prices").matchAll(/\|\s*`(oathbreaker-[^`]+)`\s*\|\s*\$([\d.]+)\s*\|\s*\$([\d.]+)\s*\|\s*\$([\d.]+)\s*\|/g)];
if (rows.length === 0) fail("README: price table not found");
const perMillion = value => Math.round(Number(value) * 1e6 * 1000) / 1000;
for (const [, id, input, cached, output] of rows) {
  const current = model(id);
  if (!current) continue;
  const want = [current.pricing.prompt, current.pricing.input_cache_read, current.pricing.completion].map(perMillion);
  const have = [input, cached, output].map(Number);
  if (want.some((value, index) => value !== have[index])) fail(`README: ${id} shows $${have.join(" / $")}, live $${want.join(" / $")}`);
}

const main = model(MAIN);
if (main) {
  // README limits table: the window to plan with, the admission budget and the output cap.
  const limits = block("limits");
  const cell = label => number(new RegExp(`\\|\\s*${label}\\s*\\|\\s*([\\d,]+)`).exec(limits)?.[1] ?? "NaN");
  if (cell("Context window to plan with") !== main.context_length) fail(`README: context window ${cell("Context window to plan with")}, live ${main.context_length}`);
  if (cell("Admission budget") !== main.context_window) fail(`README: admission budget ${cell("Admission budget")}, live ${main.context_window}`);
  if (cell("Maximum output") !== main.max_output_tokens) fail(`README: maximum output ${cell("Maximum output")}, live ${main.max_output_tokens}`);
  if (/\|\s*Input \/ output\s*\|\s*Text and images\b/.test(limits) !== readsImages(main)) fail("README: the Input / output row differs from the live list on image input");

  // Hermes: the context length typed at Hermes's prompt.
  const hermes = block("hermes");
  if (!hermes.includes(`\`${MAIN}\``)) fail("README: Hermes model name changed");
  if (number(/Context length\s*\|\s*`([\d,]+)`/.exec(hermes)?.[1] ?? "NaN") !== main.context_length) fail(`README: Hermes context length is not ${main.context_length}`);

  // Cost example: 20,000 input tokens with 80% cached, 500 output tokens.
  const cost = 4_000 * Number(main.pricing.prompt) + 16_000 * Number(main.pricing.input_cache_read) + 500 * Number(main.pricing.completion);
  const perTurn = `$${cost.toFixed(4)}`;
  const perFive = `over ${(Math.floor(5 / cost / 1000) * 1000).toLocaleString("en-US")} such turns`;
  const example = block("cost");
  if (!example.includes(perTurn)) fail(`README: cost example should say ${perTurn}`);
  if (!example.includes(perFive)) fail(`README: cost example should say "${perFive}"`);
}

if (problems.length) {
  console.error(`${problems.length} difference(s) from https://oathbreaker.ai/v1/models:\n- ${problems.join("\n- ")}`);
  process.exit(1);
}
console.log(`OK: setup files, prices, limits and the cost example match the live list (${live.size} models).`);
