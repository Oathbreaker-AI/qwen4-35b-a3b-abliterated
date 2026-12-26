# Qwen 4 Uncensored API: Qwen4-35B-A3B Abliterated

Tested setup files for using **Qwen4-35B-A3B Abliterated** in OpenCode, Codex, Claude Code, Hermes and OpenClaw, plus a curl request and Python and JavaScript examples.

Qwen4-35B-A3B is the Qwen team's open-weight mixture-of-experts model, released on 4 December 2026 under Apache 2.0, with about 3B parameters active per token. The abliterated version, the kind of model people usually call uncensored, is modified to reduce refusal behavior. [Oathbreaker](https://oathbreaker.ai/models/qwen4-35b-a3b-abliterated?utm_source=github&utm_medium=readme&utm_campaign=qwen4-35b-a3b-abliterated&utm_content=intro) serves it as a prepaid, OpenAI-compatible API at the lowest token prices on the service. You send ordinary requests: there is no jailbreak prompt to maintain and no GPU to run.

| | |
|---|---|
| Base URL | `https://oathbreaker.ai/v1` |
| Model | `oathbreaker-qwen4-35b-a3b` |
| Larger model for planning and hard problems | `oathbreaker-glm-5.3` |
| API formats | Chat Completions, Responses, Anthropic Messages |
| Key | read from the `OATHBREAKER_API_KEY` environment variable in every file here |

## Contents

- [What it's for](#what-its-for)
- [Quick start](#quick-start)
- [Prices and limits](#prices-and-limits)
- [OpenCode](#opencode) · [Codex](#codex) · [Claude Code](#claude-code) · [Hermes](#hermes) · [OpenClaw](#openclaw) · [Any OpenAI-compatible client](#any-openai-compatible-client)
- [Before you give it a shell](#before-you-give-it-a-shell)
- [Questions](#questions)
- [How this repo is checked](#how-this-repo-is-checked)

## What it's for

Qwen4-35B-A3B Abliterated is a budget model for the cheap side of agent work: summaries and compaction, commit messages, small edits, file search and other subagent jobs, crons and bulk runs. A model with about 3B active parameters loses track of long multi-step tasks sooner than a large one, abliterated or not, so keep a bigger model such as GLM-5.3 for planning and hard coding. Both run on the same key and balance.

<!-- cost:start -->
A typical agent turn of 20,000 input tokens, 80% of them cached, and 500 output tokens costs about $0.0012 at the prices below, so $5 of credit covers over 4,000 such turns.
<!-- cost:end -->

Before it went public, Oathbreaker ran its agent qualification on it three times: a forced tool call inside a 98-message streamed conversation, continuing after the tool result, a long history followed by a summary and a resume, two requests at once, and a cancel mid-generation (released and not charged). Streamed responses report cached tokens, so the cached price applies to streamed agent turns too.

## Quick start

1. Create an account, add at least $5 of prepaid credit and create an API key in the [console](https://oathbreaker.ai/dashboard?utm_source=github&utm_medium=readme&utm_campaign=qwen4-35b-a3b-abliterated&utm_content=quickstart). A key is shown once.
2. Put the key in your environment at a hidden prompt, so it stays out of your shell history:

   ```sh
   printf 'Oathbreaker API key: '; read -rs OATHBREAKER_API_KEY; export OATHBREAKER_API_KEY; printf '\n'
   ```

   PowerShell 7.2 or later:

   ```powershell
   $env:OATHBREAKER_API_KEY = Read-Host -MaskInput "Oathbreaker API key"
   ```

3. Send one small request ([`examples/curl.sh`](examples/curl.sh)):

   ```sh
   curl https://oathbreaker.ai/v1/chat/completions \
     -H "Authorization: Bearer $OATHBREAKER_API_KEY" \
     -H "Content-Type: application/json" \
     -d '{"model":"oathbreaker-qwen4-35b-a3b","messages":[{"role":"user","content":"Write a one-line commit message for a change that adds retries to a CSV importer."}],"max_tokens":2048,"reasoning_effort":"low"}'
   ```

A request your balance can't cover is refused with HTTP 402 `insufficient_credit`, and nothing is charged. There is no subscription to cancel: a one-time purchase never refills on its own.

## Prices and limits

USD per one million tokens. Checked 5 December 2026; [`scripts/verify.mjs`](scripts/verify.mjs) compares these tables with the live model list every week and fails when they differ. The live list needs no key: `curl https://oathbreaker.ai/v1/models`.

<!-- prices:start -->
| Model | Input | Cached input | Output |
|---|---|---|---|
| `oathbreaker-qwen4-35b-a3b` | $0.16 | $0.02 | $0.48 |
| `oathbreaker-glm-5.3` | $3.00 | $0.30 | $4.00 |
<!-- prices:end -->

Output includes reasoning tokens. Cached input is billed at its rate only when a cache hit is reported. Monthly members pay 25% less.

<!-- limits:start -->
| Limit | `oathbreaker-qwen4-35b-a3b` |
|---|---|
| Context window to plan with | 524,288 tokens (`context_length` in the model list) |
| Admission budget | 1,048,576 tokens, shared by estimated input, a safety margin and the requested output |
| Maximum output | 24,576 tokens per request, including reasoning; 8,192 if you don't set `max_tokens` |
| Function calling | Up to 128 tool definitions |
| Reasoning effort | `low`, `high` or `max`. If you leave it out, Qwen 4 uses its own default; reasoning can't be switched off |
| Request size | 6,291,456 bytes (6 MiB), up to 2,048 messages |
| Input / output | Text and images / text |
| Images | PNG, JPEG, WebP and GIF, up to 64 per request |
<!-- limits:end -->

An image goes inside the request as a base64 data URL ([how to send one](https://oathbreaker.ai/docs?utm_source=github&utm_medium=readme&utm_campaign=qwen4-35b-a3b-abliterated&utm_content=images#images)). The same key reaches GLM-5.4, GLM-5.3, GLM-5.3 Flash, DeepSeek V4.1 Flash and Kimi K3.1 Pro. [Every model, price and limit](https://oathbreaker.ai/models?utm_source=github&utm_medium=readme&utm_campaign=qwen4-35b-a3b-abliterated&utm_content=models).

## OpenCode

Check your version with `opencode --version`, then merge the matching file into `~/.config/opencode/opencode.json` or a project's `opencode.json`:

- OpenCode 1.x and OpenWork: [`configs/opencode/opencode.json`](configs/opencode/opencode.json)
- OpenCode 2.x: [`configs/opencode/opencode.v2.json`](configs/opencode/opencode.v2.json) (2.x renamed the provider fields)

```sh
opencode run --model oathbreaker/oathbreaker-qwen4-35b-a3b "Reply with OK"
```

Both files offer Qwen4-35B-A3B and GLM-5.3 in OpenCode's model picker, with Qwen4's 524,288-token window so OpenCode compacts before a request gets too long. Image input is switched on for Qwen4, so you can attach a screenshot. Full guide, including the other models: [oathbreaker.ai/agents/opencode](https://oathbreaker.ai/agents/opencode?utm_source=github&utm_medium=readme&utm_campaign=qwen4-35b-a3b-abliterated&utm_content=opencode).

## Codex

Codex uses the Responses API and reads the key from `env_key`. Merge [`configs/codex/config.toml`](configs/codex/config.toml) into `~/.codex/config.toml` (don't replace an existing file), then:

```sh
codex exec "Reply with OK"
```

The file sets Qwen4's 524,288-token window, and Codex compacts the conversation at 70% of it (`model_auto_compact_token_limit`). Full guide: [oathbreaker.ai/agents/codex](https://oathbreaker.ai/agents/codex?utm_source=github&utm_medium=readme&utm_campaign=qwen4-35b-a3b-abliterated&utm_content=codex).

## Claude Code

Claude Code speaks Anthropic Messages and adds `/v1/messages` itself, so its base URL has no `/v1`. In this setup Qwen4 takes Claude Code's background jobs (everything sent to the Haiku alias), and GLM-5.3 does the main work.

In the terminal where `OATHBREAKER_API_KEY` is set:

```sh
source configs/claude-code/env.sh
claude -p "Reply with OK"
```

PowerShell: `. configs/claude-code/env.ps1`. The files: [`env.sh`](configs/claude-code/env.sh), [`env.ps1`](configs/claude-code/env.ps1). Full guide: [oathbreaker.ai/agents/claude-code](https://oathbreaker.ai/agents/claude-code?utm_source=github&utm_medium=readme&utm_campaign=qwen4-35b-a3b-abliterated&utm_content=claude-code).

## Hermes

Outside any Hermes conversation, run `hermes model` and choose **Custom endpoint**, then enter:

<!-- hermes:start -->
| Prompt | Value |
|---|---|
| API base URL | `https://oathbreaker.ai/v1` |
| API key | your key, at Hermes's masked prompt |
| API mode | Chat Completions |
| Model | `oathbreaker-qwen4-35b-a3b` |
| Context length | `524288` |
<!-- hermes:end -->

Start a new conversation and send `Reply with OK`. A cheap model suits an always-on Hermes, which spends most of its tokens on crons, bots, memory and compression. Oathbreaker is also in the Hermes plugin catalog: `hermes plugins install oathbreaker-provider` ([marketplace page](https://hermes-agent.nousresearch.com/marketplace/oathbreaker-provider)); if the plugin's model list doesn't show Qwen4 yet, use the custom endpoint above. Full guide: [oathbreaker.ai/agents#hermes](https://oathbreaker.ai/agents?utm_source=github&utm_medium=readme&utm_campaign=qwen4-35b-a3b-abliterated&utm_content=hermes#hermes).

## OpenClaw

OpenClaw connects through Oathbreaker's provider plugin. Qwen4 needs `openclaw-oathbreaker` 2026.12.5 or later:

```sh
openclaw plugins install clawhub:@jirwincline/openclaw-oathbreaker
openclaw onboard --auth-choice oathbreaker-api-key
openclaw models set oathbreaker/oathbreaker-qwen4-35b-a3b
openclaw infer model run --prompt "Reply with OK"
```

The plugin gives Qwen4 a 524,288-token context in OpenClaw (version 2026.12.17 or later; older versions give 65,536). Full guide: [oathbreaker.ai/agents/openclaw](https://oathbreaker.ai/agents/openclaw?utm_source=github&utm_medium=readme&utm_campaign=qwen4-35b-a3b-abliterated&utm_content=openclaw).

## Any OpenAI-compatible client

Set the base URL to `https://oathbreaker.ai/v1` and the model to `oathbreaker-qwen4-35b-a3b`.

- Python, with the `openai` package: [`examples/chat.py`](examples/chat.py)
- JavaScript, with the `openai` package: [`examples/chat.mjs`](examples/chat.mjs)
- curl: [`examples/curl.sh`](examples/curl.sh)

The examples send one request and don't retry on their own: a failed request should be looked at before it is sent again. Long answers can take minutes, so they wait up to 650 seconds.

## Before you give it a shell

An abliterated model is less likely to stop and ask before doing something destructive, or to balk at an instruction hidden in a file or web page. Your agent's settings have to do that job:

- Make shell commands ask, and allow only the few you're happy to run unattended. A deny list misses `find -delete` and a three-line script.
- Run anything unattended in a container with only the project folder mounted: no SSH keys, cloud credentials or `.env` files inside.
- Commit before long runs. Undo features restore project files, not side effects.
- Give the agent its own API key. The balance is prepaid, so a runaway loop stops when the credit does.

None of this is special to abliterated models; they just leave more of it to you. The service's [terms](https://oathbreaker.ai/terms?utm_source=github&utm_medium=readme&utm_campaign=qwen4-35b-a3b-abliterated&utm_content=terms) apply to every request.

## Questions

**Is there an uncensored Qwen 4 API?**
Yes. Oathbreaker serves Qwen4-35B-A3B Abliterated under the model identifier `oathbreaker-qwen4-35b-a3b`, at `https://oathbreaker.ai/v1`, with streaming and function calling.

**Is Qwen4-35B-A3B Abliterated uncensored?**
It is modified to reduce learned refusal behavior, so it refuses far fewer ordinary requests than the stock model. That doesn't guarantee an answer to every request or a correct one, and it doesn't make the model smarter.

**Do I need a jailbreak prompt for Qwen 4?**
No. A jailbreak is a prompt written to talk a model out of refusing. With an abliterated model the change is in the model, so you send an ordinary request with no special system prompt. This repo contains no jailbreak prompts.

**Can I run Qwen4-35B-A3B abliterated locally?**
Yes, the base weights are open and small enough: a 4-bit build fits a 24 GB graphics card or a Mac with enough unified memory. You then manage the runtime, the long-context memory and the refusal-removal step yourself. The checkpoint Oathbreaker serves is offered through the API only, not as a download. The [abliterated models guide](https://oathbreaker.ai/guides/abliterated-models?utm_source=github&utm_medium=readme&utm_campaign=qwen4-35b-a3b-abliterated&utm_content=faq#hosted-or-local) compares hosted and local.

**What does "abliterated" mean?**
A model modified to reduce learned refusal behavior, by editing the model rather than the prompt. [More in the guide](https://oathbreaker.ai/guides/abliterated-models?utm_source=github&utm_medium=readme&utm_campaign=qwen4-35b-a3b-abliterated&utm_content=faq#the-word).

**Which context window should my agent use?**
524,288 tokens (since December 17, 2026). `GET https://oathbreaker.ai/v1/models` reports it as `context_length` for every model. Requests are admitted by an estimate of input tokens plus a safety margin and the output you ask for, so a lower `max_tokens` leaves more room for input.

**Should I use Qwen4 or GLM-5.3?**
Qwen4 for background and bulk work, where its price matters most. GLM-5.3 for planning, long sessions and hard problems: it plans with 1,048,576 tokens and is the stronger model, at a higher price.

**Who runs this?**
Oathbreaker AI, operated by Formacha LLC. Oathbreaker runs the API gateway, accounts, keys and billing; it does not train the underlying model. Help: support@oathbreaker.ai (send the error message and request ID, never your key).

## How this repo is checked

- **The OpenCode files match the setup page** at oathbreaker.ai/agents/opencode for these two models. The Codex, Claude Code and Hermes values come from the live model list on 5 December 2026.
- **`node scripts/verify.mjs`** (Node.js 22 or later, no dependencies, no key) reads each file and compares the model names, context windows, output limits, image input, the price and limits tables, the Hermes values and the cost example above with the live `GET /v1/models`. The workflow in `.github/workflows/verify.yml` runs it on every push and every Monday.
- **Wiring, checked with a deliberately invalid key** on 5 December 2026: OpenCode 1.19.6 and Codex 0.174.0 loaded these files, reached `https://oathbreaker.ai/v1` and got the API's own 401 "Provide a valid Oathbreaker API key." OpenCode listed `oathbreaker-qwen4-35b-a3b` with the file in place. The Messages endpoint Claude Code uses answered the same way to curl for this model; Claude Code itself was not run.
- **Not checked here:** a paid request, OpenCode 2.x, Claude Code itself, Hermes, OpenClaw, Windows.

Found something that doesn't work? Open an issue with the tool, its version and the error message (never the key).

## License

MIT. See [LICENSE](LICENSE).
