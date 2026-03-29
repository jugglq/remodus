/**
 * Skill: 从爬虫数据生成 Entity Markdown
 *
 * 将爬虫获取的粗数据,通过 LLM 整理为规范的 Markdown 文档
 */

import fs from 'fs/promises'
import path from 'path'
import OpenAI from 'openai'

const client = new OpenAI({
  apiKey: process.env.DASHSCOPE_API_KEY ?? process.env.OPENAI_API_KEY,
  baseURL: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
})

const ENTITIES_DIR = path.join(process.cwd(), '../data/entities')

/**
 * 从粗数据生成 Entity Markdown
 */
export async function generateEntityMarkdown(rawData, options = {}) {
  const {
    type = 'attraction',  // 实体类型
    location,             // 地理位置
  } = options

  // 构建 prompt
  const prompt = `
你是一个数据整理助手。请将以下爬虫获取的粗数据,整理为规范的 Markdown 格式。

## 输出格式要求

1. **Frontmatter (YAML)**:
   - id: 使用英文短横线命名,如 "yuyuantan-park"
   - name: 中文名称
   - type: ${type}
   - location: 详细地址
   - lat, lng: 经纬度坐标 (如果有)
   - tags: 标签数组,用于搜索
   - created_at: 当前日期
   - updated_at: 当前日期

2. **正文内容**:
   - # 标题 (实体名称)
   - ## 基本信息 (门票、开放时间、最佳季节等,用列表格式)
   - ## 特色亮点 (用列表格式)
   - ## 交通信息 (地铁、公交、停车等)
   - ## 游玩建议 (实用建议)

3. **注意事项**:
   - 提取关键信息,去除冗余内容
   - 统一使用中文标点
   - 价格、时间等信息要准确
   - tags 要包含: 活动类型、特色、城市、区域等

## 粗数据

${JSON.stringify(rawData, null, 2)}

请输出完整的 Markdown 文档 (包含 frontmatter)。
`

  const response = await client.chat.completions.create({
    model: 'qwen-plus',
    messages: [{ role: 'user', content: prompt }],
  })

  const markdown = response.choices[0].message.content

  return markdown
}

/**
 * 保存 Entity Markdown 到文件
 */
export async function saveEntityMarkdown(markdown, type, location) {
  // 从 markdown 中提取 id
  const idMatch = markdown.match(/^id:\s*(.+)$/m)
  if (!idMatch) {
    throw new Error('Markdown 中缺少 id 字段')
  }

  const id = idMatch[1].trim()

  // 构建文件路径
  const dir = path.join(ENTITIES_DIR, `${type}s`, location)
  await fs.mkdir(dir, { recursive: true })

  const filePath = path.join(dir, `${id}.md`)

  // 写入文件
  await fs.writeFile(filePath, markdown, 'utf-8')

  return filePath
}

/**
 * 批量处理爬虫数据
 */
export async function batchProcessCrawlerData(crawlerResults, options = {}) {
  const results = []

  for (const rawData of crawlerResults) {
    try {
      // 生成 Markdown
      const markdown = await generateEntityMarkdown(rawData, options)

      // 保存文件
      const filePath = await saveEntityMarkdown(
        markdown,
        options.type || 'attraction',
        options.location || 'unknown'
      )

      results.push({ success: true, filePath, id: rawData.id })
    } catch (error) {
      results.push({ success: false, error: error.message, rawData })
    }
  }

  return results
}

/**
 * 示例:处理单个爬虫结果
 */
export async function processOne(rawData) {
  const markdown = await generateEntityMarkdown(rawData, {
    type: 'attraction',
    location: 'beijing',
  })

  console.log('Generated Markdown:')
  console.log(markdown)

  const filePath = await saveEntityMarkdown(markdown, 'attraction', 'beijing')
  console.log(`Saved to: ${filePath}`)

  return filePath
}
