import { execSync } from "child_process";
import OpenAI from "openai";

const client = new OpenAI({
  apiKey: process.env.DASHSCOPE_API_KEY,
  baseURL: "https://dashscope.aliyuncs.com/compatible-mode/v1",
});

const MODEL = "kimi-k2.5";

const tools = [
  {
    type: "function",
    function: {
      name: "bash",
      description: "Run a bash command and return stdout/stderr",
      parameters: {
        type: "object",
        properties: {
          command: { type: "string", description: "The bash command to run" },
        },
        required: ["command"],
      },
    },
  },
];

function runBash(command) {
  try {
    const output = execSync(command, { timeout: 10000, encoding: "utf8" });
    return output || "(no output)";
  } catch (err) {
    return `ERROR: ${err.message}`;
  }
}

export async function* runAgent(userMessage) {
  const messages = [{ role: "user", content: userMessage }];

  while (true) {
    const response = await client.chat.completions.create({
      model: MODEL,
      messages,
      tools,
    });

    const choice = response.choices[0];
    const assistantMsg = choice.message;
    messages.push(assistantMsg);

    // yield assistant text if any
    if (assistantMsg.content) {
      yield { type: "text", content: assistantMsg.content };
    }

    if (choice.finish_reason !== "tool_calls") {
      break;
    }

    // execute tool calls
    for (const toolCall of assistantMsg.tool_calls) {
      const { name, arguments: argsJson } = toolCall.function;
      const args = JSON.parse(argsJson);

      yield { type: "tool_call", name, args };

      let result;
      if (name === "bash") {
        result = runBash(args.command);
      } else {
        result = `Unknown tool: ${name}`;
      }

      yield { type: "tool_result", name, result };

      messages.push({
        role: "tool",
        tool_call_id: toolCall.id,
        content: result,
      });
    }
  }
}
