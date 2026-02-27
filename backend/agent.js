import OpenAI from "openai";
import { tavily } from "@tavily/core";

const client = new OpenAI({
  apiKey: process.env.DASHSCOPE_API_KEY ?? process.env.OPENAI_API_KEY,
  baseURL: "https://dashscope.aliyuncs.com/compatible-mode/v1",
});

const tvly = tavily({ apiKey: process.env.TAVILY_API_KEY });

const MODEL = "qwen-plus";

const SYSTEM_PROMPT = `你是一个旅行规划助手。用户会告诉你目的地、时间、偏好等信息，你需要：
1. 每次调用 web_search 前，先用一句话告诉用户你在搜索什么（例如："正在搜索曼谷主要景点信息…"）
2. 通过 web_search 工具搜索景点、价格、开放时间、交通等实时信息
3. 搜索景点时必须获取经纬度坐标（lat/lng），可以搜索"景点名 coordinates"或"景点名 latitude longitude"
4. 尽量为每个景点找到代表性图片URL（搜索"景点名 image"或从搜索结果中提取图片链接）
5. 收集完足够信息后，必须调用 submit_result 工具输出结构化数据
6. 不允许用文字直接回复最终结果，必须通过 submit_result 输出

工作流程：
- 先搜索目的地的主要景点和信息
- 搜索每个景点的经纬度坐标和图片
- 根据用户偏好筛选和规划
- 所有信息收集完毕后调用 submit_result`;

const TOOLS = [
  {
    type: "function",
    function: {
      name: "web_search",
      description: "搜索网络获取实时信息，返回相关网页摘要",
      parameters: {
        type: "object",
        properties: {
          query: { type: "string", description: "搜索关键词" },
        },
        required: ["query"],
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
                lat: { type: "number", description: "纬度坐标" },
                lng: { type: "number", description: "经度坐标" },
                image_url: { type: "string", description: "景点代表性图片URL" },
              },
              required: ["id", "type", "name", "lat", "lng"],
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

async function handleWebSearch({ query }, collectedEvidences) {
  try {
    const res = await tvly.search(query, { maxResults: 5 });
    for (const r of res.results) {
      collectedEvidences.push({ url: r.url, title: r.title, cited_text: r.content?.slice(0, 200) });
    }
    return res.results
      .map((r) => `[${r.title}](${r.url})\n${r.content}`)
      .join("\n\n");
  } catch (err) {
    return `ERROR: ${err.message}`;
  }
}

export async function* runAgent(userMessage) {
  const messages = [
    { role: "system", content: SYSTEM_PROMPT },
    { role: "user", content: userMessage },
  ];

  const collectedEvidences = [];

  while (true) {
    const response = await client.chat.completions.create({
      model: MODEL,
      messages,
      tools: TOOLS,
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
        if (collectedEvidences.length > 0) args.evidences = collectedEvidences;
        yield { type: "tool_call", name: "submit_result", args };
        yield { type: "result", data: args };
      }
      break;
    }

    for (const toolCall of assistantMsg.tool_calls) {
      const { name, arguments: argsJson } = toolCall.function;
      const args = JSON.parse(argsJson);

      yield { type: "tool_call", name, args };

      if (name === "submit_result") {
        if (collectedEvidences.length > 0 && !args.evidences?.length) {
          args.evidences = collectedEvidences;
        }
        yield { type: "result", data: args };
        return;
      }

      yield { type: "progress", content: `正在搜索：${args.query}` };
      const result = name === "web_search"
        ? await handleWebSearch(args, collectedEvidences)
        : `Unknown tool: ${name}`;

      yield { type: "tool_result", name, result };

      messages.push({
        role: "tool",
        tool_call_id: toolCall.id,
        content: typeof result === "string" ? result : JSON.stringify(result),
      });
    }
  }
}
