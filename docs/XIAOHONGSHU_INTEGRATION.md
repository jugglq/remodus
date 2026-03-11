# 小红书数据采集集成方案

## 为什么选择 xiaohongshu-mcp?

xiaohongshu-mcp 是一个基于 MCP (Model Context Protocol) 的小红书数据采集工具,非常适合我们的场景:

### 优势

1. **MCP 协议** - 标准化的 AI 工具调用协议
2. **小红书数据** - 真实用户评价,正好是我们需要的"决策信息"
3. **结构化输出** - 返回 JSON 格式,易于处理
4. **开箱即用** - 不需要自己处理反爬虫

### 小红书 vs 其他数据源

| 数据源 | 优势 | 劣势 |
|--------|------|------|
| 百度百科 | 权威、全面 | 面向知识,不是决策 |
| 大众点评 | 商家信息完整 | 偏向餐饮,景点较少 |
| **小红书** | **真实体验、决策导向** | **需要处理反爬虫** |
| 官方网站 | 信息准确 | 缺少用户视角 |

## 集成架构

```
小红书 MCP Server
      ↓
XiaohongshuMCPClient (MCP 客户端)
      ↓
XiaohongshuCrawlerSkill (数据采集 Skill)
      ↓
LLM 提取决策信息
      ↓
生成 Entity Markdown
      ↓
保存到 data/skills/
```

## 使用流程

### 1. 安装 xiaohongshu-mcp

```bash
# 方式 1: 全局安装
npm install -g xiaohongshu-mcp

# 方式 2: 使用 npx (推荐)
npx xiaohongshu-mcp
```

### 2. 配置 MCP 客户端

```javascript
// backend/mcp-client.js
import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js'

export class XiaohongshuMCPClient {
  async connect() {
    const transport = new StdioClientTransport({
      command: 'npx',
      args: ['-y', 'xiaohongshu-mcp'],
    })

    this.client = new Client({
      name: 'remodus-xiaohongshu-client',
      version: '1.0.0',
    }, {
      capabilities: {}
    })

    await this.client.connect(transport)
  }

  async searchNotes(keyword, options) {
    return await this.client.callTool({
      name: 'search_notes',
      arguments: { keyword, ...options }
    })
  }
}
```

### 3. 采集数据

```javascript
import XiaohongshuCrawlerSkill from './backend/skills/xiaohongshu-crawler.js'

const crawler = new XiaohongshuCrawlerSkill()
await crawler.init()

// 采集单个景点
await crawler.crawlAndGenerate(
  '玉渊潭公园 团建',
  './data/skills/beijing-attractions/entities/attractions/beijing',
  {
    id: 'yuyuantan-park',
    name: '玉渊潭公园',
    location: '北京市海淀区西三环中路10号',
    lat: 39.9204,
    lng: 116.3127,
  }
)
```

### 4. 批量采集

```bash
# 运行批量采集脚本
node examples/crawl-xiaohongshu.js
```

## 数据提取策略

### 从小红书笔记中提取什么?

**不是提取:**
- ❌ 历史背景 (百度百科有)
- ❌ 官方信息 (官网有)

**而是提取:**
- ✅ 真实体验 ("15人团建超合适")
- ✅ 实用建议 ("工作日早上8点前去")
- ✅ 避坑指南 ("樱花节人太多")
- ✅ 决策信息 ("可以带食物")

### LLM 提取 Prompt

```
你是一个数据分析助手。请从以下小红书笔记中提取决策信息。

需要提取的字段:
- crowd_level: 人流量 (1-5星)
- best_time: 最佳游玩时间
- ticket_price: 门票价格
- food_allowed: 是否可以带食物
- parking: 停车信息
- team_building_suitable: 是否适合团建
- user_reviews: 用户评价摘要 (3-5条)
- tips: 实用建议 (3-5条)

小红书笔记:
[笔记内容]

返回 JSON 格式。
```

## 生成的 Entity 示例

```markdown
---
id: yuyuantan-park
name: 玉渊潭公园
type: attraction
location: 北京市海淀区西三环中路10号
lat: 39.9204
lng: 116.3127
tags: [公园, 赏花, 樱花, 团建]
created_at: 2026-03-10
updated_at: 2026-03-10
---

# 玉渊潭公园

## 基本信息

- **门票**: 20元(樱花节期间) / 10元(平时)
- **人流量**: ⭐⭐⭐⭐ (周末拥挤)
- **最佳时间**: 工作日早上8点前

## 团建适配度

- **可带食物**: ✅ 允许
- **停车**: 有停车场,10元/次
- **团建适合度**: ✅ 适合 (草坪大,可容纳50人)

## 用户评价 (来自小红书)

- "15人团建来这里超合适!草坪够大,可以玩飞盘"
- "樱花节人太多了,建议工作日来"
- "可以带食物,省钱又自由"

## 实用建议

- 建议早上去,人少光线好
- 可以带野餐垫和食物
- 樱花节期间需提前购票

## 数据来源

- 小红书用户评价 (20篇笔记)
- 最后更新: 2026-03-10
```

## 数据质量保证

### 1. 多来源验证

```javascript
// 采集多个关键词,交叉验证
const keywords = [
  '玉渊潭公园 团建',
  '玉渊潭公园 赏花',
  '玉渊潭公园 攻略',
]

for (const keyword of keywords) {
  const data = await crawler.crawlAttraction(keyword)
  // 合并和验证数据
}
```

### 2. LLM 审核

```javascript
// 用 LLM 检测矛盾信息
const validated = await llm.validate({
  field: 'ticket_price',
  values: ['20元', '10元', '免费'],
  context: '小红书笔记内容'
})

// 返回: { value: '20元(樱花节)', confidence: 0.85 }
```

### 3. 时效性标记

```javascript
// 标记数据的时效性
{
  ticket_price: {
    value: '20元',
    volatility: 'volatile',  // 易变
    last_verified: '2026-03-10',
    ttl: 7  // 7天后需要重新验证
  }
}
```

## 定时更新

```javascript
// 定时任务: 每周更新一次
import cron from 'node-cron'

cron.schedule('0 0 * * 0', async () => {
  console.log('开始定时更新...')

  const skills = await skillLoader.loadAll()

  for (const [id, { instance }] of skills) {
    const entities = await instance.loadEntities()

    for (const entity of entities) {
      // 检查是否需要更新
      if (needsUpdate(entity)) {
        await crawler.crawlAndGenerate(
          entity.name,
          entity.filePath,
          entity
        )
      }
    }
  }

  console.log('✓ 定时更新完成')
})
```

## 成本估算

### 小红书 MCP

- **免费** (开源项目)
- 需要小红书账号 (可能需要手机号验证)

### LLM 调用

假设每个景点采集 20 篇笔记:
- 输入 token: ~10,000 (20篇笔记)
- 输出 token: ~500 (提取的 JSON)
- 成本: ~0.01元/景点 (使用 qwen-plus)

批量采集 100 个景点: ~1元

## 下一步

### MVP 阶段

1. ⬜ 实现真实的 MCP 客户端 (替换模拟数据)
2. ⬜ 集成 LLM 提取逻辑
3. ⬜ 测试采集 10 个北京景点
4. ⬜ 验证数据质量

### V1 阶段

1. ⬜ 添加多来源验证
2. ⬜ 实现定时更新机制
3. ⬜ 添加数据质量评分
4. ⬜ 扩展到更多城市

## 总结

使用 xiaohongshu-mcp 的优势:

1. **数据质量高** - 真实用户体验,面向决策
2. **开发成本低** - MCP 协议标准化,易于集成
3. **维护成本低** - 不需要自己处理反爬虫
4. **可扩展性强** - 可以轻松扩展到其他数据源

这个方案完美契合我们的需求:**从真实用户评价中提取决策信息,生成结构化的 Entity 数据**。
