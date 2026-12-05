"""One request to Qwen4-35B-A3B Abliterated with the OpenAI Python SDK.

pip install openai, set OATHBREAKER_API_KEY (see the README), then run:
python examples/chat.py
Running it uses a little prepaid credit.
"""

import os

from openai import OpenAI

client = OpenAI(
    base_url="https://oathbreaker.ai/v1",
    api_key=os.environ["OATHBREAKER_API_KEY"],
    timeout=650.0,  # long answers can take minutes
    max_retries=0,  # look at a failed request before sending it again
)

response = client.chat.completions.create(
    model="oathbreaker-qwen4-35b-a3b",
    messages=[
        {
            "role": "user",
            "content": "Write a one-line commit message for a change that adds retries to a CSV importer.",
        }
    ],
    max_tokens=2048,  # includes reasoning tokens
    reasoning_effort="low",
)

choice = response.choices[0]
print(choice.message.content or "No final answer returned.")
print("Finish reason:", choice.finish_reason)
print("Usage:", response.usage)
