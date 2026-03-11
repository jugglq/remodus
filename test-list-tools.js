import { spawn } from 'child_process'

async function listTools() {
  return new Promise((resolve, reject) => {
    console.log('启动 xiaohongshu-mcp 并查询可用工具...\n')

    const process = spawn('npx', ['-y', 'xiaohongshu-mcp', '--headless'], {
      stdio: ['pipe', 'pipe', 'pipe']
    })

    let buffer = ''

    process.stdout.on('data', (data) => {
      buffer += data.toString()
      const lines = buffer.split('\n')
      buffer = lines.pop() || ''

      for (const line of lines) {
        if (line.trim()) {
          try {
            const msg = JSON.parse(line)
            if (msg.id === 1 && msg.result) {
              console.log('可用工具:')
              console.log(JSON.stringify(msg.result, null, 2))
              process.kill()
              resolve(msg.result)
            }
          } catch (e) {
            // 忽略
          }
        }
      }
    })

    setTimeout(() => {
      // 发送 tools/list 请求
      const request = {
        jsonrpc: '2.0',
        id: 1,
        method: 'tools/list',
        params: {}
      }
      process.stdin.write(JSON.stringify(request) + '\n')
    }, 5000)

    setTimeout(() => {
      process.kill()
      reject(new Error('超时'))
    }, 15000)
  })
}

listTools().catch(console.error)
