import { execSync } from "child_process";
import fs from "fs";
import path from "path";
import OpenAI from "openai";

const client = new OpenAI({
  apiKey: process.env.DASHSCOPE_API_KEY ?? process.env.OPENAI_API_KEY,
  baseURL: "https://dashscope.aliyuncs.com/compatible-mode/v1",
});

const MODEL = "qwen-plus";
const WORKDIR = process.cwd();

const SYSTEM_PROMPT = `你是一个旅行规划助手。用户会告诉你目的地、时间、偏好等信息，你需要：
1. 通过网络搜索获取景点、价格、开放时间、交通等实时信息
2. 收集完足够信息后，必须调用 submit_result 工具输出结构化数据
3. 不允许用文字直接回复最终结果，必须通过 submit_result 输出

工作流程：
- 先搜索目的地的主要景点和信息
- 根据用户偏好筛选和规划
- 所有信息收集完毕后调用 submit_result`;

// Tool schemas
const TOOLS = [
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
  {
    type: "function",
    function: {
      name: "read_file",
      description: "Read a file and return its contents",
      parameters: {
        type: "object",
        properties: {
          path: { type: "string", description: "File path relative to workspace" },
          limit: { type: "number", description: "Max number of lines to return" },
        },
        required: ["path"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "write_file",
      description: "Write content to a file",
      parameters: {
        type: "object",
        properties: {
          path: { type: "string", description: "File path relative to workspace" },
          content: { type: "string", description: "Content to write" },
        },
        required: ["path", "content"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "edit_file",
      description: "Replace a string in a file",
      parameters: {
        type: "object",
        properties: {
          path: { type: "string", description: "File path relative to workspace" },
          old_text: { type: "string", description: "Text to replace" },
          new_text: { type: "string", description: "Replacement text" },
        },
        required: ["path", "old_text", "new_text"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "submit_result",
      description: "当所有信息收集完毕后，调用此工具输出最终结构化结果。这是你的最后一步，必须调用。",
      parameters: {
        type: "object",
        properties: {
          entities: {
            type: "array",
            description: "景点、酒店、餐厅等实体列表",
            items: {
              type: "object",
              properties: {
                id: { type: "string" },
                type: { type: "string", enum: ["attraction", "hotel", "restaurant", "transport"] },
                name: { type: "string" },
                description: { type: "string" },
                price: { type: "string" },
                open_hours: { type: "string" },
                location: { type: "string" },
              },
              required: ["id", "type", "name"],
            },
          },
          itinerary: {
            type: "array",
            description: "按天组织的行程安排",
            items: {
              type: "object",
              properties: {
                day: { type: "number" },
                date: { type: "string" },
                items: {
                  type: "array",
                  items: {
                    type: "object",
                    properties: {
                      time: { type: "string" },
                      entity_id: { type: "string" },
                      note: { type: "string" },
                    },
                    required: ["entity_id"],
                  },
                },
              },
              required: ["day", "items"],
            },
          },
          evidences: {
            type: "array",
            description: "信息来源列表",
            items: {
              type: "object",
              properties: {
                url: { type: "string" },
                title: { type: "string" },
                cited_text: { type: "string" },
              },
              required: ["url"],
            },
          },
          summary: { type: "string", description: "行程总结" },
        },
        required: ["entities", "itinerary", "summary"],
      },
    },
  },
];

// Path sandboxing
function safePath(p) {
  const resolved = path.resolve(WORKDIR, p);
  if (!resolved.startsWith(WORKDIR)) {
    throw new Error(`Path escapes workspace: ${p}`);
  }
  return resolved;
}

// Tool handlers dispatch map
const TOOL_HANDLERS = {
  bash: ({ command }) => {
    try {
      return execSync(command, { timeout: 10000, encoding: "utf8" }) || "(no output)";
    } catch (err) {
      return `ERROR: ${err.message}`;
    }
  },
  read_file: ({ path: p, limit }) => {
    try {
      const text = fs.readFileSync(safePath(p), "utf8");
      const lines = text.split("\n");
      const sliced = limit ? lines.slice(0, limit) : lines;
      return sliced.join("\n").slice(0, 5000);
    } catch (err) {
      return `ERROR: ${err.message}`;
    }
  },
  write_file: ({ path: p, content }) => {
    try {
      const resolved = safePath(p);
      fs.mkdirSync(path.dirname(resolved), { recursive: true });
      fs.writeFileSync(resolved, content, "utf8");
      return `Written to ${p}`;
    } catch (err) {
      return `ERROR: ${err.message}`;
    }
  },
  edit_file: ({ path: p, old_text, new_text }) => {
    try {
      const resolved = safePath(p);
      const content = fs.readFileSync(resolved, "utf8");
      if (!content.includes(old_text)) {
        return `ERROR: old_text not found in ${p}`;
      }
      fs.writeFileSync(resolved, content.replace(old_text, new_text), "utf8");
      return `Edited ${p}`;
    } catch (err) {
      return `ERROR: ${err.message}`;
    }
  },
};

export async function* runAgent(userMessage) {
  const messages = [
    { role: "system", content: SYSTEM_PROMPT },
    { role: "user", content: userMessage },
  ];

  while (true) {
    const response = await client.chat.completions.create({
      model: MODEL,
      messages,
      tools: TOOLS,
      extra_body: { enable_search: true },
    });

    const choice = response.choices[0];
    const assistantMsg = choice.message;
    messages.push(assistantMsg);

    if (assistantMsg.content) {
      yield { type: "text", content: assistantMsg.content };
    }

    if (choice.finish_reason !== "tool_calls") {
      // Model stopped without calling submit_result — force it
      messages.push({
        role: "user",
        content: "信息已收集完毕，请立即调用 submit_result 工具输出结构化结果，不要再用文字回复。",
      });
      const forced = await client.chat.completions.create({
        model: MODEL,
        messages,
        tools: TOOLS,
        tool_choice: { type: "function", function: { name: "submit_result" } },
      });
      const forcedMsg = forced.choices[0].message;
      messages.push(forcedMsg);
      if (forcedMsg.tool_calls?.length) {
        const tc = forcedMsg.tool_calls[0];
        const args = JSON.parse(tc.function.arguments);
        yield { type: "tool_call", name: "submit_result", args };
        yield { type: "result", data: args };
      }
      break;
    }

    for (const toolCall of assistantMsg.tool_calls) {
      const { name, arguments: argsJson } = toolCall.function;
      const args = JSON.parse(argsJson);

      yield { type: "tool_call", name, args };

      // submit_result is terminal — yield the structured data and stop
      if (name === "submit_result") {
        yield { type: "result", data: args };
        return;
      }

      const handler = TOOL_HANDLERS[name];
      const result = handler ? handler(args) : `Unknown tool: ${name}`;

      yield { type: "tool_result", name, result };

      messages.push({
        role: "tool",
        tool_call_id: toolCall.id,
        content: typeof result === "string" ? result : JSON.stringify(result),
      });
    }
  }
}
