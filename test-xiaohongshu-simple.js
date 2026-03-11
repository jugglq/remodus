import { spawn } from 'child_process'

/**
 * 简化测试: 只测试小红书搜索,不调用 LLM
 */
class SimpleXiaohongshuClient {
  constructor() {
    this.process = null
    this.requestId = 0
    this.pendingRequests = new Map()
  }

  async start() {
    return new Promise((resolve, reject) => {
      console.log('启动 xiaohongshu-mcp 服务器 (headless 模式)...')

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

              // 处理响应
              if (msg.id && this.pendingRequests.has(msg.id)) {
                const { resolve, reject } = this.pendingRequests.get(msg.id)
                this.pendingRequests.delete(msg.id)

                if (msg.error) {
                  reject(new Error(msg.error.message || JSON.stringify(msg.error)))
                } else {
                  resolve(msg.result)
                }
              }
            } catch (e) {
              // 非 JSON 输出,可能是日志
              if (line.includes('Server running')) {
                console.log('✓ 服务器已启动')
              }
            }
          }
        }
      })

      this.process.stderr.on('data', (data) => {
        const msg = data.toString()
        if (!msg.includes('Debugger')) {  // 忽略调试信息
          console.error('stderr:', msg)
        }
      })

      this.process.on('error', reject)

      // 等待服务器启动
      setTimeout(resolve, 5000)
    })
  }

  async sendRequest(method, params) {
    return new Promise((resolve, reject) => {
      const id = ++this.requestId
      const request = {
        jsonrpc: '2.0',
        id,
        method,
        params
      }

      console.log(`\n发送请求 #${id}:`, method)
      console.log('参数:', JSON.stringify(params, null, 2))

      this.pendingRequests.set(id, { resolve, reject })

      this.process.stdin.write(JSON.stringify(request) + '\n')

      // 超时处理
      setTimeout(() => {
        if (this.pendingRequests.has(id)) {
          this.pendingRequests.delete(id)
          reject(new Error('请求超时 (30秒)'))
        }
      }, 30000)
    })
  }

  async searchNotes(keyword) {
    console.log(`\n========================================`)
    console.log(`搜索关键词: "${keyword}"`)
    console.log(`========================================`)

    try {
      const result = await this.sendRequest('tools/call', {
        name: 'search_notes',
        arguments: {
          keyword,
          page: 1,
          page_size: 10
        }
      })

      console.log('\n✓ 搜索成功!')
      return result
    } catch (error) {
      console.error('\n✗ 搜索失败:', error.message)
      return null
    }
  }

  stop() {
    if (this.process) {
      this.process.kill()
      console.log('\n✓ 服务器已关闭')
    }
  }
}

async function test() {
  const client = new SimpleXiaohongshuClient()

  try {
    await client.start()

    const keyword = '北京3月底团建'
    const result = await client.searchNotes(keyword)

    if (!result) {
      console.log('\n可能的原因:')
      console.log('1. 需要登录小红书账号')
      console.log('2. 网络问题')
      console.log('3. 关键词没有结果')
      return
    }

    console.log('\n搜索结果:')
    console.log(JSON.stringify(result, null, 2))

    // 尝试解析笔记
    if (result.content && result.content[0]) {
      const text = result.content[0].text
      try {
        const data = JSON.parse(text)
        const notes = data.items || []

        console.log(`\n找到 ${notes.length} 篇笔记:\n`)

        notes.slice(0, 5).forEach((note, i) => {
          console.log(`${i + 1}. ${note.title || '无标题'}`)
          console.log(`   内容: ${(note.content || note.desc || '').slice(0, 80)}...`)
          console.log(`   点赞: ${note.liked_count || 0}`)
          console.log()
        })
      } catch (e) {
        console.log('无法解析笔记内容')
      }
    }

  } catch (error) {
    console.error('\n测试失败:', error)
  } finally {
    client.stop()
  }
}

console.log('开始测试 xiaohongshu-mcp...\n')
test().catch(console.error)
