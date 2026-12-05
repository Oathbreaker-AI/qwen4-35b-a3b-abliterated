// One request to Qwen4-35B-A3B Abliterated with the OpenAI JavaScript SDK.
// npm install openai, set OATHBREAKER_API_KEY (see the README), then run:
// node examples/chat.mjs
// Running it uses a little prepaid credit.
import OpenAI from "openai";

const client = new OpenAI({
  baseURL: "https://oathbreaker.ai/v1",
  apiKey: process.env.OATHBREAKER_API_KEY,
  timeout: 650_000, // long answers can take minutes
  maxRetries: 0, // look at a failed request before sending it again
});

const response = await client.chat.completions.create({
  model: "oathbreaker-qwen4-35b-a3b",
  messages: [
    { role: "user", content: "Write a one-line commit message for a change that adds retries to a CSV importer." },
  ],
  max_tokens: 2048, // includes reasoning tokens
  reasoning_effort: "low",
});

const [choice] = response.choices;
console.log(choice.message.content ?? "No final answer returned.");
console.log("Finish reason:", choice.finish_reason);
console.log("Usage:", response.usage);
