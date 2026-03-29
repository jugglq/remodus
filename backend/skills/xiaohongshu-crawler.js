import { XiaohongshuMCPClient } from '../../backend/mcp-client.js'
import fs from 'fs/promises'
import path from 'path'

/**
 * 小红书数据采集 Skill
 *
 * 从小红书采集用户评价,提取决策信息,生成 Entity Markdown
 */
export default class XiaohongshuCrawlerSkill {
  constructor() {
    this.mcpClient = new XiaohongshuMCPClient()
  }

  /**
   * 初始化 MCP 连接
   */
  async init() {
    await this.mcpClient.connect()
  }

  /**
   * 采集景点数据
   *
   * @param {string} keyword - 搜索关键词,如 "玉渊潭公园"
   * @param {object} options - 采集选项
   * @returns {object} 提取的决策信息
   */
  async crawlAttraction(keyword, options = {}) {
    const {
      maxNotes = 20,      // 最多采集多少篇笔记
      extractFields = [   // 需要提取的字段
        'crowd_level',
        'best_time',
        'ticket_price',
        'food_allowed',
        'parking',
        'team_building_suitable',
      ]
    } = options

    // 1. 搜索笔记
    console.log(`正在搜索小红书: ${keyword}`)
    const searchResult = await this.mcpClient.searchNotes(keyword, {
      pageSize: maxNotes,
      sortType: 'general',
    })

    const notes = searchResult.items || []
    console.log(`找到 ${notes.length} 篇笔记`)

    // 2. 获取笔记详情
    const noteDetails = []
    for (const note of notes.slice(0, maxNotes)) {
      try {
        const detail = await this.mcpClient.getNoteDetail(note.id)
        noteDetails.push(detail)
      } catch (error) {
        console.error(`获取笔记详情失败: ${note.id}`, error)
      }
    }

    // 3. 用 LLM 提取决策信息
    const insights = await this.extractInsights(noteDetails, extractFields)

    return {
      keyword,
      notesCount: noteDetails.length,
      insights,
      rawNotes: noteDetails,
    }
  }

  /**
   * 用 LLM 从笔记中提取决策信息
   */
  async extractInsights(notes, fields) {
    // 构建 prompt
    const notesText = notes.map(note => `
标题: ${note.title}
内容: ${note.content}
点赞: ${note.likes}
评论: ${note.comments?.slice(0, 5).map(c => c.content).join('\n')}
---
    `).join('\n\n')

    const prompt = `
你是一个数据分析助手。请从以下小红书笔记中提取决策信息。

需要提取的字段:
${fields.map(f => `- ${f}`).join('\n')}

小红书笔记:
${notesText}

请返回 JSON 格式,包含以下字段:
{
  "crowd_level": "人流量 (1-5星)",
  "best_time": "最佳游玩时间",
  "ticket_price": "门票价格",
  "food_allowed": "是否可以带食物 (true/false)",
  "parking": "停车信息",
  "team_building_suitable": "是否适合团建 (true/false)",
  "user_reviews": ["用户评价摘要1", "用户评价摘要2", ...],
  "tips": ["实用建议1", "实用建议2", ...]
}

只返回 JSON,不要其他内容。
`

    // 调用 LLM (这里需要集成你的 LLM)
    const response = await this.callLLM(prompt)

    try {
      return JSON.parse(response)
    } catch (error) {
      console.error('解析 LLM 响应失败:', error)
      return {}
    }
  }

  /**
   * 调用 LLM
   */
  async callLLM(prompt) {
    // TODO: 集成你的 LLM (qwen-plus)
    // 这里先返回模拟数据
    return JSON.stringify({
      crowd_level: "⭐⭐⭐⭐",
      best_time: "工作日早上8点前",
      ticket_price: "20元(樱花节)",
      food_allowed: true,
      parking: "有停车场,10元/次",
      team_building_suitable: true,
      user_reviews: [
        "15人团建来这里超合适!草坪够大",
        "樱花节人太多了,建议工作日来",
      ],
      tips: [
        "可以带食物,省钱又自由",
        "建议早上去,人少光线好",
      ]
    })
  }

  /**
   * 生成 Entity Markdown
   */
  async generateEntityMarkdown(keyword, insights, metadata = {}) {
    const {
      id = keyword.toLowerCase().replace(/\s+/g, '-'),
      name = keyword,
      type = 'attraction',
      location = '',
      lat,
      lng,
    } = metadata

    const markdown = `---
id: ${id}
name: ${name}
type: ${type}
location: ${location}
${lat ? `lat: ${lat}` : ''}
${lng ? `lng: ${lng}` : ''}
tags: []
created_at: ${new Date().toISOString().split('T')[0]}
updated_at: ${new Date().toISOString().split('T')[0]}
---

# ${name}

## 基本信息

- **门票**: ${insights.ticket_price || '待补充'}
- **人流量**: ${insights.crowd_level || '待补充'}
- **最佳时间**: ${insights.best_time || '待补充'}

## 团建适配度

- **可带食物**: ${insights.food_allowed ? '✅ 允许' : '❌ 不允许'}
- **停车**: ${insights.parking || '待补充'}
- **团建适合度**: ${insights.team_building_suitable ? '✅ 适合' : '⚠️ 一般'}

## 用户评价 (来自小红书)

${insights.user_reviews?.map(r => `- "${r}"`).join('\n') || '暂无评价'}

## 实用建议

${insights.tips?.map(t => `- ${t}`).join('\n') || '暂无建议'}

## 数据来源

- 小红书用户评价
- 最后更新: ${new Date().toISOString().split('T')[0]}
`

    return markdown
  }

  /**
   * 完整流程: 采集 → 提取 → 生成 Markdown
   */
  async crawlAndGenerate(keyword, outputDir, metadata = {}) {
    // 1. 采集数据
    const data = await this.crawlAttraction(keyword)

    // 2. 生成 Markdown
    const markdown = await this.generateEntityMarkdown(
      keyword,
      data.insights,
      metadata
    )

    // 3. 保存文件
    const filename = `${metadata.id || keyword.toLowerCase().replace(/\s+/g, '-')}.md`
    const filepath = path.join(outputDir, filename)
    await fs.writeFile(filepath, markdown, 'utf-8')

    console.log(`✓ 已生成: ${filepath}`)

    return {
      filepath,
      markdown,
      data,
    }
  }
}
