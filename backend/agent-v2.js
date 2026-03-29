/**
 * 新版 Agent: 使用 Markdown Entity 数据库
 *
 * 工作流程:
 * 1. 用户查询 → 搜索本地 Markdown 实体
 * 2. 如果找到足够的实体 → 直接返回
 * 3. 如果不够 → 调用爬虫/搜索引擎补充 → 生成新的 Markdown
 */

import OpenAI from 'openai'
import { searchEntities, getEntityById } from './skills/search-entities.js'
import matter from 'gray-matter'

const client = new OpenAI({
  apiKey: process.env.DASHSCOPE_API_KEY ?? process.env.OPENAI_API_KEY,
  baseURL: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
})

const MODEL = 'qwen-plus'

const SYSTEM_PROMPT = `你是一个旅行规划助手。用户会告诉你目的地、时间、偏好等信息，你需要：

**第一阶段：收集实体（collect_entity）**
1. 使用 search_local_entities 工具搜索本地实体数据库
2. 如果找到足够的实体（5个以上），直接使用
3. 如果实体不够，可以提示用户"本地数据不足，需要补充数据"
4. 收集完所有实体后，调用 collect_entity 工具输出实体列表
5. **重要：在第一阶段不要做任何规划决策，只收集所有可能的选项**

**第二阶段：生成行程（create_itinerary）**
- 用户会选择他们感兴趣的实体
- 你需要根据选中的实体生成合理的时间安排

当前阶段：第一阶段（收集实体）`

const TOOLS = [
  {
    type: 'function',
    function: {
      name: 'search_local_entities',
      description: '搜索本地 Markdown 实体数据库',
      parameters: {
        type: 'object',
        properties: {
          query: { type: 'string', description: '搜索关键词' },
          type: { type: 'string', description: '实体类型: attraction/restaurant/hotel' },
          location: { type: 'string', description: '地理位置过滤,如"北京"' },
          tags: {
            type: 'array',
            items: { type: 'string' },
            description: '标签过滤,如["赏花","樱花"]'
          },
        },
        required: ['query'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'collect_entity',
      description: '第一阶段工具：收集完所有实体后，调用此工具输出实体列表',
      parameters: {
        type: 'object',
        properties: {
          entities: {
            type: 'array',
            description: '景点、酒店、餐厅等实体列表',
            items: {
              type: 'object',
              properties: {
                id: { type: 'string' },
                type: { type: 'string' },
                name: { type: 'string' },
                description: { type: 'string' },
                location: { type: 'string' },
                lat: { type: 'number' },
                lng: { type: 'number' },
                image_url: { type: 'string' },
                attributes: {
                  type: 'object',
                  description: '灵活属性,如 ticket_price, opening_hours 等'
                },
              },
              required: ['id', 'type', 'name'],
            },
          },
          summary: { type: 'string', description: '实体收集总结' },
        },
        required: ['entities', 'summary'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'create_itinerary',
      description: '第二阶段工具：根据用户选择的实体ID列表，生成行程安排',
      parameters: {
        type: 'object',
        properties: {
          selected_entity_ids: {
            type: 'array',
            items: { type: 'string' },
          },
          itinerary: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                day: { type: 'number' },
                date: { type: 'string' },
                items: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      time: { type: 'string' },
                      entity_id: { type: 'string' },
                      note: { type: 'string' },
                    },
                  },
                },
              },
            },
          },
          summary: { type: 'string' },
        },
        required: ['selected_entity_ids', 'itinerary', 'summary'],
      },
    },
  },
]

/**
 * 处理 search_local_entities 工具调用
 */
async function handleSearchLocalEntities(args) {
  const { query, type, location, tags } = args

  // 搜索本地实体
  const entities = await searchEntities(query, {
    type,
    location,
    tags,
    limit: 20,
  })

  if (entities.length === 0) {
    return '未找到匹配的实体。建议补充数据或调整搜索条件。'
  }

  // 格式化返回结果
  const formatted = entities.map(e => {
    // 从 Markdown 内容中提取属性
    const attributes = extractAttributesFromMarkdown(e.content)

    return {
      id: e.id,
      name: e.name,
      type: e.type,
      location: e.location,
      lat: e.lat,
      lng: e.lng,
      tags: e.tags,
      attributes,
    }
  })

  return JSON.stringify(formatted, null, 2)
}

/**
 * 从 Markdown 内容中提取属性
 */
function extractAttributesFromMarkdown(markdown) {
  const attributes = {}

  // 提取列表项 (如 "- **门票价格**: 20元")
  const listItemRegex = /^-\s+\*\*(.+?)\*\*:\s*(.+)$/gm
  let match

  while ((match = listItemRegex.exec(markdown)) !== null) {
    const key = match[1].trim()
    const value = match[2].trim()

    // 转换为英文 key
    const keyMap = {
      '门票价格': 'ticket_price',
      '开放时间': 'opening_hours',
      '最佳季节': 'best_season',
      '建议游玩时间': 'suggested_duration',
      '花卉类型': 'flower_type',
      '地铁': 'subway',
      '停车': 'parking',
    }

    const englishKey = keyMap[key] || key.toLowerCase().replace(/\s+/g, '_')
    attributes[englishKey] = value
  }

  return attributes
}

/**
 * 主 Agent 函数
 */
export async function* runAgent(userMessage) {
  const messages = [
    { role: 'system', content: SYSTEM_PROMPT },
    { role: 'user', content: userMessage },
  ]

  while (true) {
    const response = await client.chat.completions.create({
      model: MODEL,
      messages,
      tools: TOOLS,
    })

    const choice = response.choices[0]
    const assistantMsg = choice.message
    messages.push(assistantMsg)

    if (assistantMsg.content) {
      yield { type: 'text', content: assistantMsg.content }
    }

    if (choice.finish_reason !== 'tool_calls') {
      // 强制调用 collect_entity
      messages.push({
        role: 'user',
        content: '请立即调用 collect_entity 工具输出实体列表。',
      })
      const forced = await client.chat.completions.create({
        model: MODEL,
        messages,
        tools: TOOLS,
        tool_choice: { type: 'function', function: { name: 'collect_entity' } },
      })
      const forcedMsg = forced.choices[0].message
      messages.push(forcedMsg)
      if (forcedMsg.tool_calls?.length) {
        const tc = forcedMsg.tool_calls[0]
        const args = JSON.parse(tc.function.arguments)
        yield { type: 'tool_call', name: 'collect_entity', args }
        yield { type: 'result', data: args }
      }
      break
    }

    for (const toolCall of assistantMsg.tool_calls) {
      const { name, arguments: argsJson } = toolCall.function
      const args = JSON.parse(argsJson)

      yield { type: 'tool_call', name, args }

      if (name === 'collect_entity') {
        yield { type: 'result', data: args }
        return
      }

      if (name === 'create_itinerary') {
        yield { type: 'result', data: args }
        return
      }

      if (name === 'search_local_entities') {
        yield { type: 'progress', content: `正在搜索本地数据: ${args.query}` }
        const result = await handleSearchLocalEntities(args)
        yield { type: 'tool_result', name, result }

        messages.push({
          role: 'tool',
          tool_call_id: toolCall.id,
          content: result,
        })
      }
    }
  }
}

/**
 * 第二阶段: 生成行程
 */
export async function* runItineraryAgent(userMessage, selectedEntityIds) {
  // 加载选中的实体详情
  const entities = await Promise.all(
    selectedEntityIds.map(id => getEntityById(id))
  )

  const entitiesInfo = entities
    .filter(e => e)
    .map(e => `${e.name} (${e.location})`)
    .join(', ')

  const ITINERARY_SYSTEM_PROMPT = `你是一个旅行规划助手。用户已经选择了以下实体：

${entitiesInfo}

请根据这些实体生成合理的行程安排，考虑：
1. 地理位置的合理性
2. 开放时间
3. 游览时长
4. 交通便利性

调用 create_itinerary 工具输出行程。`

  const messages = [
    { role: 'system', content: ITINERARY_SYSTEM_PROMPT },
    { role: 'user', content: userMessage },
  ]

  while (true) {
    const response = await client.chat.completions.create({
      model: MODEL,
      messages,
      tools: TOOLS,
    })

    const choice = response.choices[0]
    const assistantMsg = choice.message
    messages.push(assistantMsg)

    if (assistantMsg.content) {
      yield { type: 'text', content: assistantMsg.content }
    }

    if (choice.finish_reason !== 'tool_calls') {
      messages.push({
        role: 'user',
        content: '请立即调用 create_itinerary 工具输出行程安排。',
      })
      const forced = await client.chat.completions.create({
        model: MODEL,
        messages,
        tools: TOOLS,
        tool_choice: { type: 'function', function: { name: 'create_itinerary' } },
      })
      const forcedMsg = forced.choices[0].message
      messages.push(forcedMsg)
      if (forcedMsg.tool_calls?.length) {
        const tc = forcedMsg.tool_calls[0]
        const args = JSON.parse(tc.function.arguments)
        yield { type: 'tool_call', name: 'create_itinerary', args }
        yield { type: 'result', data: args }
      }
      break
    }

    for (const toolCall of assistantMsg.tool_calls) {
      const { name, arguments: argsJson } = toolCall.function
      const args = JSON.parse(argsJson)

      yield { type: 'tool_call', name, args }

      if (name === 'create_itinerary') {
        yield { type: 'result', data: args }
        return
      }

      messages.push({
        role: 'tool',
        tool_call_id: toolCall.id,
        content: '请使用 create_itinerary 工具生成行程',
      })
    }
  }
}
