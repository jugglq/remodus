import { spawn } from 'child_process'
import OpenAI from 'openai'

const client = new OpenAI({
  apiKey: process.env.DASHSCOPE_API_KEY ?? process.env.OPENAI_API_KEY,
  baseURL: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
})

/**
 * 简化版小红书 MCP 客户端
 * 直接通过 stdio 调用 xiaohongshu-mcp
 */
class SimpleXiaohongshuClient {
  constructor() {
    this.process = null
    this.requestId = 0
  }

  /**
   * 启动 MCP 服务器
   */
  async start() {
    return new Promise((resolve, reject) => {
      console.log('启动 xiaohongshu-mcp 服务器...')

      this.process = spawn('npx', ['-y', 'xiaohongshu-mcp', '--headless'], {
        stdio: ['pipe', 'pipe', 'pipe']
      })

      let buffer = ''

      this.process.stdout.on('data', (data) => {
        buffer += data.toString()
        const lines = buffer.split('\n')
        buffer = lines.pop() || ''

        for (const line of lines) {
          if (line.trim()) {
            try {
              const msg = JSON.parse(line)
              console.log('收到消息:', JSON.stringify(msg, null, 2))
            } catch (e) {
              console.log('输出:', line)
            }
          }
        }
      })

      this.process.stderr.on('data', (data) => {
        console.error('错误:', data.toString())
      })

      this.process.on('error', reject)

      // 等待服务器启动
      setTimeout(() => {
        console.log('✓ 服务器已启动')
        resolve()
      }, 3000)
    })
  }

  /**
   * 发送 MCP 请求
   */
  async sendRequest(method, params) {
    return new Promise((resolve, reject) => {
      const id = ++this.requestId
      const request = {
        jsonrpc: '2.0',
        id,
        method,
        params
      }

      console.log('\n发送请求:', JSON.stringify(request, null, 2))

      let responseBuffer = ''
      const responseHandler = (data) => {
        responseBuffer += data.toString()
        const lines = responseBuffer.split('\n')
        responseBuffer = lines.pop() || ''

        for (const line of lines) {
          if (line.trim()) {
            try {
              const msg = JSON.parse(line)
              if (msg.id === id) {
                this.process.stdout.off('data', responseHandler)
                resolve(msg.result)
              }
            } catch (e) {
              // 忽略非 JSON 行
            }
          }
        }
      }

      this.process.stdout.on('data', responseHandler)
      this.process.stdin.write(JSON.stringify(request) + '\n')

      // 超时处理
      setTimeout(() => {
        this.process.stdout.off('data', responseHandler)
        reject(new Error('请求超时'))
      }, 30000)
    })
  }

  /**
   * 搜索小红书笔记
   */
  async searchNotes(keyword) {
    console.log(`\n搜索小红书: "${keyword}"`)

    try {
      const result = await this.sendRequest('tools/call', {
        name: 'search_notes',
        arguments: {
          keyword,
          page: 1,
          page_size: 10
        }
      })

      return result
    } catch (error) {
      console.error('搜索失败:', error.message)
      return null
    }
  }

  /**
   * 关闭服务器
   */
  stop() {
    if (this.process) {
      this.process.kill()
      console.log('\n✓ 服务器已关闭')
    }
  }
}

/**
 * 用 LLM 从笔记中提取决策信息
 */
async function extractInsights(notes) {
  const notesText = notes.map((note, i) => `
笔记 ${i + 1}:
标题: ${note.title || '无标题'}
内容: ${note.content || note.desc || '无内容'}
点赞: ${note.liked_count || 0}
---
  `).join('\n')

  const prompt = `
你是一个数据分析助手。请从以下小红书笔记中提取决策信息。

小红书笔记:
${notesText}

请提取以下信息并返回 JSON 格式:
{
  "crowd_level": "人流量描述 (如: 周末拥挤⭐⭐⭐⭐, 工作日适中⭐⭐)",
  "best_time": "最佳游玩时间 (如: 工作日早上8点前)",
  "ticket_price": "门票价格信息",
  "food_allowed": "是否可以带食物 (true/false)",
  "parking": "停车信息",
  "team_building_suitable": "是否适合团建 (true/false)",
  "user_reviews": ["用户评价摘要1", "用户评价摘要2", "用户评价摘要3"],
  "tips": ["实用建议1", "实用建议2", "实用建议3"]
}

只返回 JSON,不要其他内容。
`

  console.log('\n正在用 LLM 提取决策信息...')

  const response = await client.chat.completions.create({
    model: 'qwen-plus',
    messages: [{ role: 'user', content: prompt }],
  })

  const content = response.choices[0].message.content

  try {
    // 提取 JSON (可能被包裹在 ```json ``` 中)
    const jsonMatch = content.match(/\{[\s\S]*\}/)
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0])
    }
    return JSON.parse(content)
  } catch (error) {
    console.error('解析 LLM 响应失败:', error)
    console.log('原始响应:', content)
    return null
  }
}

/**
 * 测试流程
 */
async function test() {
  const client = new SimpleXiaohongshuClient()

  try {
    // 1. 启动服务器
    await client.start()

    // 2. 搜索笔记
    const keyword = '北京3月底团建'
    const result = await client.searchNotes(keyword)

    if (!result) {
      console.log('\n搜索失败,可能需要登录小红书账号')
      return
    }

    console.log('\n搜索结果:')
    console.log(JSON.stringify(result, null, 2))

    // 3. 提取笔记内容
    const notes = result.content?.[0]?.text
      ? JSON.parse(result.content[0].text).items || []
      : []

    console.log(`\n找到 ${notes.length} 篇笔记`)

    if (notes.length === 0) {
      console.log('没有找到笔记')
      return
    }

    // 显示前3篇笔记
    notes.slice(0, 3).forEach((note, i) => {
      console.log(`\n笔记 ${i + 1}:`)
      console.log(`  标题: ${note.title || '无标题'}`)
      console.log(`  内容: ${(note.content || note.desc || '').slice(0, 100)}...`)
      console.log(`  点赞: ${note.liked_count || 0}`)
    })

    // 4. 用 LLM 提取决策信息
    const insights = await extractInsights(notes.slice(0, 10))

    if (insights) {
      console.log('\n提取的决策信息:')
      console.log(JSON.stringify(insights, null, 2))
    }

  } catch (error) {
    console.error('\n测试失败:', error)
  } finally {
    // 5. 关闭服务器
    client.stop()
  }
}

// 运行测试
test().catch(console.error)
