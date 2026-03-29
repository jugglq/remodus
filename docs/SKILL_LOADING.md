# Skill 加载机制实现

## 参考 Claude Code 的 Skill 系统

根据 Claude Code 的设计,Skill 系统包含以下核心组件:

1. **Skill 定义** - 描述 Skill 的元数据和功能
2. **Skill 加载器** - 扫描和加载 Skill
3. **Skill 注册** - 将 Skill 注册到 Agent
4. **Skill 调用** - Agent 运行时调用 Skill

## 数据 Skill 的特殊性

传统 Skill (功能型):
```javascript
// 执行某个操作
async function commitSkill(message) {
  await git.commit(message)
}
```

数据 Skill (知识型):
```javascript
// 提供数据查询能力
async function beijingAttractionsSkill(query) {
  const entities = await loadEntities('beijing/attractions')
  return searchEntities(entities, query)
}
```

## 实现方案

### 1. Skill 元数据定义

每个数据 Skill 需要一个 `skill.json` 文件:

```json
{
  "id": "beijing-attractions",
  "name": "北京景点数据",
  "type": "data",
  "version": "1.0.0",
  "description": "北京市主要旅游景点的决策数据",
  "author": "Remodus Team",
  "tags": ["北京", "景点", "旅游"],
  "dataPath": "./entities/attractions/beijing",
  "entityCount": 50,
  "lastUpdated": "2026-03-10",
  "schema": {
    "entityType": "attraction",
    "requiredFields": ["id", "name", "location", "lat", "lng"],
    "optionalFields": ["tags", "attributes"]
  }
}
```

### 2. 目录结构

```
data/
├── skills/
│   ├── beijing-attractions/
│   │   ├── skill.json              # Skill 元数据
│   │   ├── index.js                # Skill 入口
│   │   └── entities/               # 实体数据
│   │       └── attractions/
│   │           └── beijing/
│   │               ├── yuyuantan-park.md
│   │               ├── beijing-botanical-garden.md
│   │               └── ...
│   ├── shanghai-restaurants/
│   │   ├── skill.json
│   │   ├── index.js
│   │   └── entities/
│   └── bangkok-attractions/
│       ├── skill.json
│       ├── index.js
│       └── entities/
```

### 3. Skill 入口实现

**data/skills/beijing-attractions/index.js**

```javascript
import fs from 'fs/promises'
import path from 'path'
import matter from 'gray-matter'

/**
 * Beijing Attractions Data Skill
 */
export default class BeijingAttractionsSkill {
  constructor(skillDir) {
    this.skillDir = skillDir
    this.entitiesDir = path.join(skillDir, 'entities/attractions/beijing')
    this.entities = null
  }

  /**
   * 加载所有实体 (懒加载)
   */
  async loadEntities() {
    if (this.entities) return this.entities

    this.entities = []
    const files = await fs.readdir(this.entitiesDir)

    for (const file of files) {
      if (!file.endsWith('.md')) continue

      const filePath = path.join(this.entitiesDir, file)
      const content = await fs.readFile(filePath, 'utf-8')
      const { data: frontmatter, content: markdown } = matter(content)

      this.entities.push({
        ...frontmatter,
        content: markdown,
        filePath,
      })
    }

    return this.entities
  }

  /**
   * 搜索实体
   */
  async search(query, options = {}) {
    const entities = await this.loadEntities()
    const { tags, attributes, limit = 20 } = options

    let results = entities

    // 标签过滤
    if (tags && tags.length > 0) {
      results = results.filter(e =>
        tags.some(tag => e.tags?.includes(tag))
      )
    }

    // 属性过滤
    if (attributes) {
      results = results.filter(e => {
        for (const [key, value] of Object.entries(attributes)) {
          if (e.attributes?.[key] !== value) return false
        }
        return true
      })
    }

    // 文本搜索
    if (query) {
      const queryLower = query.toLowerCase()
      results = results.filter(e => {
        const searchText = `
          ${e.name}
          ${e.location}
          ${e.tags?.join(' ')}
          ${e.content}
        `.toLowerCase()
        return searchText.includes(queryLower)
      })
    }

    return results.slice(0, limit)
  }

  /**
   * 根据 ID 获取实体
   */
  async getById(id) {
    const entities = await this.loadEntities()
    return entities.find(e => e.id === id)
  }

  /**
   * 获取统计信息
   */
  async getStats() {
    const entities = await this.loadEntities()

    const tagCounts = {}
    for (const entity of entities) {
      for (const tag of entity.tags || []) {
        tagCounts[tag] = (tagCounts[tag] || 0) + 1
      }
    }

    return {
      totalEntities: entities.length,
      tags: tagCounts,
    }
  }
}
```

### 4. Skill 加载器

**backend/skill-loader.js**

```javascript
import fs from 'fs/promises'
import path from 'path'

/**
 * Skill 加载器
 */
export class SkillLoader {
  constructor(skillsDir) {
    this.skillsDir = skillsDir
    this.skills = new Map()
  }

  /**
   * 扫描并加载所有 Skill
   */
  async loadAll() {
    const dirs = await fs.readdir(this.skillsDir, { withFileTypes: true })

    for (const dir of dirs) {
      if (!dir.isDirectory()) continue

      const skillDir = path.join(this.skillsDir, dir.name)
      await this.loadSkill(skillDir)
    }

    return this.skills
  }

  /**
   * 加载单个 Skill
   */
  async loadSkill(skillDir) {
    try {
      // 读取 skill.json
      const metadataPath = path.join(skillDir, 'skill.json')
      const metadata = JSON.parse(
        await fs.readFile(metadataPath, 'utf-8')
      )

      // 动态导入 Skill 类
      const indexPath = path.join(skillDir, 'index.js')
      const SkillClass = (await import(indexPath)).default

      // 实例化 Skill
      const skill = new SkillClass(skillDir)

      // 注册 Skill
      this.skills.set(metadata.id, {
        metadata,
        instance: skill,
      })

      console.log(`✓ Loaded skill: ${metadata.id}`)
    } catch (error) {
      console.error(`✗ Failed to load skill: ${skillDir}`, error)
    }
  }

  /**
   * 获取 Skill
   */
  getSkill(skillId) {
    return this.skills.get(skillId)
  }

  /**
   * 搜索 Skill (根据标签、地区等)
   */
  findSkills(criteria) {
    const results = []

    for (const [id, { metadata, instance }] of this.skills) {
      let match = true

      if (criteria.tags) {
        match = criteria.tags.some(tag =>
          metadata.tags?.includes(tag)
        )
      }

      if (match) {
        results.push({ id, metadata, instance })
      }
    }

    return results
  }
}
```

### 5. Agent 集成

**backend/agent-v3.js**

```javascript
import OpenAI from 'openai'
import { SkillLoader } from './skill-loader.js'

const client = new OpenAI({
  apiKey: process.env.DASHSCOPE_API_KEY,
  baseURL: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
})

// 初始化 Skill 加载器
const skillLoader = new SkillLoader('./data/skills')
await skillLoader.loadAll()

const SYSTEM_PROMPT = `你是一个旅行规划助手。

你可以使用以下数据 Skill:
${Array.from(skillLoader.skills.values())
  .map(({ metadata }) => `- ${metadata.id}: ${metadata.description}`)
  .join('\n')}

当用户查询时:
1. 识别需要哪个 Skill (根据地区、类型)
2. 调用 search_skill 工具搜索实体
3. 根据搜索结果生成推荐
`

const TOOLS = [
  {
    type: 'function',
    function: {
      name: 'search_skill',
      description: '在指定的数据 Skill 中搜索实体',
      parameters: {
        type: 'object',
        properties: {
          skill_id: {
            type: 'string',
            description: 'Skill ID,如 beijing-attractions',
          },
          query: {
            type: 'string',
            description: '搜索关键词',
          },
          tags: {
            type: 'array',
            items: { type: 'string' },
            description: '标签过滤',
          },
        },
        required: ['skill_id', 'query'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'collect_entity',
      description: '收集完实体后,调用此工具输出结果',
      parameters: {
        type: 'object',
        properties: {
          entities: { type: 'array' },
          summary: { type: 'string' },
        },
        required: ['entities', 'summary'],
      },
    },
  },
]

/**
 * 处理 search_skill 工具调用
 */
async function handleSearchSkill(args) {
  const { skill_id, query, tags } = args

  // 获取 Skill
  const skill = skillLoader.getSkill(skill_id)
  if (!skill) {
    return `错误: Skill "${skill_id}" 不存在`
  }

  // 搜索实体
  const results = await skill.instance.search(query, { tags })

  return JSON.stringify(results, null, 2)
}

/**
 * Agent 主函数
 */
export async function* runAgent(userMessage) {
  const messages = [
    { role: 'system', content: SYSTEM_PROMPT },
    { role: 'user', content: userMessage },
  ]

  while (true) {
    const response = await client.chat.completions.create({
      model: 'qwen-plus',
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
      break
    }

    for (const toolCall of assistantMsg.tool_calls) {
      const { name, arguments: argsJson } = toolCall.function
      const args = JSON.parse(argsJson)

      yield { type: 'tool_call', name, args }

      if (name === 'search_skill') {
        yield { type: 'progress', content: `正在搜索 ${args.skill_id}...` }
        const result = await handleSearchSkill(args)
        yield { type: 'tool_result', name, result }

        messages.push({
          role: 'tool',
          tool_call_id: toolCall.id,
          content: result,
        })
      } else if (name === 'collect_entity') {
        yield { type: 'result', data: args }
        return
      }
    }
  }
}
```

### 6. 使用示例

```javascript
// 用户查询
const userQuery = "北京3月底适合赏花的地点"

// Agent 工作流程
for await (const event of runAgent(userQuery)) {
  if (event.type === 'tool_call' && event.name === 'search_skill') {
    // Agent 调用: search_skill
    // skill_id: "beijing-attractions"
    // query: "赏花"
    // tags: ["赏花"]
  }

  if (event.type === 'tool_result') {
    // 返回结果:
    // [
    //   { id: "yuyuantan-park", name: "玉渊潭公园", ... },
    //   { id: "beijing-botanical-garden", name: "北京植物园", ... }
    // ]
  }

  if (event.type === 'result') {
    // 最终推荐
    console.log(event.data.entities)
  }
}
```

## 优势

### 1. 模块化

每个 Skill 是独立的模块,可以单独开发、测试、分发:

```bash
# 安装新 Skill
cp -r shanghai-restaurants data/skills/

# Skill 自动被加载
```

### 2. 懒加载

Skill 只在需要时加载数据,节省内存:

```javascript
// 只有调用 search() 时才加载实体数据
const results = await skill.search("赏花")
```

### 3. 可扩展

新增 Skill 只需:
1. 创建目录
2. 添加 skill.json
3. 实现 index.js
4. 添加实体数据

### 4. 版本控制

每个 Skill 可以独立版本管理:

```json
{
  "id": "beijing-attractions",
  "version": "1.0.0",
  "lastUpdated": "2026-03-10"
}
```

## 下一步

1. ⬜ 实现 SkillLoader
2. ⬜ 创建 beijing-attractions Skill
3. ⬜ 更新 Agent 集成 Skill 系统
4. ⬜ 测试完整流程
5. ⬜ 添加更多 Skill (shanghai-restaurants, bangkok-attractions)

## 总结

数据 Skill 系统让 Remodus 成为一个**可扩展的知识平台**:

- 每个地区/类别是一个独立的 Skill
- Skill 可以独立开发、测试、分发
- Agent 动态加载和调用 Skill
- 用户可以安装和分享 Skill

这就像 npm 包管理器,但管理的是**结构化的决策知识**。
