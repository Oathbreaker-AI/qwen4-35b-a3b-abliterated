#!/bin/sh
# One request to Qwen4-35B-A3B Abliterated. Set OATHBREAKER_API_KEY first (see the README).
# Running it uses a little prepaid credit.
set -eu
: "${OATHBREAKER_API_KEY:?Set OATHBREAKER_API_KEY first (see the README)}"

curl --fail-with-body --silent --show-error --max-time 650 \
  https://oathbreaker.ai/v1/chat/completions \
  -H "Authorization: Bearer $OATHBREAKER_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "oathbreaker-qwen4-35b-a3b",
    "messages": [{"role": "user", "content": "Write a one-line commit message for a change that adds retries to a CSV importer."}],
    "max_tokens": 2048,
    "reasoning_effort": "low",
    "stream": false
  }'
echo
