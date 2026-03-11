import fs from 'fs/promises'
import path from 'path'
import OpenAI from 'openai'

const client = new OpenAI({
  apiKey: process.env.DASHSCOPE_API_KEY ?? process.env.OPENAI_API_KEY,
  baseURL: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
})

/**
 * 从原始文本中提取决策信息并生成 Entity Markdown
 *
 * 使用方法:
 * 1. 创建 data/raw/景点名-reviews.txt
 * 2. 复制小红书评价到文件中
 * 3. 运行: node scripts/process-raw-data.js data/raw/景点名-reviews.txt
 */

async function processRawData(filepath, metadata = {}) {
  console.log(`处理文件: ${filepath}\n`)

  // 读取原始数据
  const content = await fs.readFile(filepath, 'utf-8')

  console.log('原始内容:')
  console.log(content.slice(0, 200) + '...\n')

  // 用 LLM 提取决策信息
  console.log('正在用 LLM 提取决策信息...')

  const prompt = `
你是一个数据分析助手。请从以下小红书笔记中提取决策信息。

小红书笔记:
${content}

请提取以下信息并返回 JSON 格式:
{
  "crowd_level": "人流量描述 (如: 周末拥挤⭐⭐⭐⭐, 工作日适中⭐⭐)",
  "best_time": "最佳游玩时间 (如: 工作日早上8点前)",
  "ticket_price": "门票价格信息",
  "food_allowed": "是否可以带食物 (true/false)",
  "parking": "停车信息",
  "team_building_suitable": "是否适合团建 (true/false)",
  "lawn_size": "草坪面积 (大/中/小)",
  "user_reviews": ["用户评价摘要1", "用户评价摘要2", "用户评价摘要3"],
  "tips": ["实用建议1", "实用建议2", "实用建议3"]
}

只返回 JSON,不要其他内容。
`

  const response = await client.chat.completions.create({
    model: 'qwen-plus',
    messages: [{ role: 'user', content: prompt }],
  })

  const content_text = response.choices[0].message.content

  // 提取 JSON
  const jsonMatch = content_text.match(/\{[\s\S]*\}/)
  if (!jsonMatch) {
    throw new Error('无法从 LLM 响应中提取 JSON')
  }

  const insights = JSON.parse(jsonMatch[0])

  console.log('\n提取的决策信息:')
  console.log(JSON.stringify(insights, null, 2))

  // 生成 Entity Markdown
  const {
    id = path.basename(filepath, '-reviews.txt'),
    name = '景点名称',
    type = 'attraction',
    location = '',
    lat,
    lng,
    tags = [],
  } = metadata

  const markdown = `---
id: ${id}
name: ${name}
type: ${type}
location: ${location}
${lat ? `lat: ${lat}` : ''}
${lng ? `lng: ${lng}` : ''}
tags: ${JSON.stringify(tags)}
created_at: ${new Date().toISOString().split('T')[0]}
updated_at: ${new Date().toISOString().split('T')[0]}
---

# ${name}

## 基本信息

- **门票**: ${insights.ticket_price || '待补充'}
- **人流量**: ${insights.crowd_level || '待补充'}
- **最佳时间**: ${insights.best_time || '待补充'}

## 团建适配度

- **草坪面积**: ${insights.lawn_size || '待补充'}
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

  // 保存 Markdown
  const outputDir = './data/skills/beijing-attractions/entities/attractions/beijing'
  await fs.mkdir(outputDir, { recursive: true })

  const outputPath = path.join(outputDir, `${id}.md`)
  await fs.writeFile(outputPath, markdown, 'utf-8')

  console.log(`\n✓ 已生成: ${outputPath}`)

  return {
    insights,
    markdown,
    outputPath,
  }
}

// 命令行使用
if (process.argv.length < 3) {
  console.log('使用方法:')
  console.log('  node scripts/process-raw-data.js <原始数据文件> [元数据JSON]')
  console.log('')
  console.log('示例:')
  console.log('  node scripts/process-raw-data.js data/raw/yuyuantan-park-reviews.txt')
  console.log('  node scripts/process-raw-data.js data/raw/yuyuantan-park-reviews.txt \'{"name":"玉渊潭公园","lat":39.9204,"lng":116.3127}\'')
  process.exit(1)
}

const filepath = process.argv[2]
const metadata = process.argv[3] ? JSON.parse(process.argv[3]) : {}

processRawData(filepath, metadata).catch(console.error)
