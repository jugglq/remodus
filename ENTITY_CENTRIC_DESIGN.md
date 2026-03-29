# Entity-Centric 架构设计

## 核心理念

**不依赖搜索引擎,用 Markdown 文档作为实体数据库**

- 跳过 Evidence 概念,直接管理 Entity
- 用文件系统代替数据库
- 用 Markdown 实现半结构化存储
- 充分利用 LLM 的理解和提取能力

## 数据组织

```
data/
├── entities/
│   ├── attractions/          # 景点
│   │   ├── beijing/
│   │   │   ├── yuyuantan-park.md
│   │   │   └── beijing-botanical-garden.md
│   │   ├── shanghai/
│   │   └── bangkok/
│   ├── restaurants/          # 餐厅
│   └── hotels/               # 酒店
└── raw/                      # 爬虫原始数据
    └── crawler-results.json
```

## Markdown 格式

每个实体是一个 Markdown 文件,包含:

### 1. Frontmatter (结构化元数据)

```yaml
---
id: yuyuantan-park
name: 玉渊潭公园
type: attraction
location: 北京市海淀区西三环中路10号
lat: 39.9204
lng: 116.3127
tags: [赏花, 樱花, 公园, 北京, 海淀]
created_at: 2026-01-15
updated_at: 2026-03-10
---
```

### 2. 正文 (半结构化内容)

```markdown
# 玉渊潭公园

## 基本信息

- **门票价格**: 20元(樱花节期间) / 10元(平时)
- **开放时间**: 6:00-21:00
- **最佳季节**: 3月底-4月初

## 特色亮点

- 北京最著名的赏樱胜地
- 每年3月底至4月初举办樱花节

## 交通信息

- **地铁**: 1号线军事博物馆站
```

## 工作流程

### 阶段 1: 数据准备

```
爬虫获取粗数据 → LLM 整理为 Markdown → 保存到 data/entities/
```

```javascript
// 1. 爬虫获取数据
const rawData = await crawler.fetch('北京赏花景点')

// 2. LLM 整理为 Markdown
const markdown = await generateEntityMarkdown(rawData)

// 3. 保存文件
await saveEntityMarkdown(markdown, 'attraction', 'beijing')
```

### 阶段 2: 用户查询

```
用户查询 → 搜索本地 Markdown → 提取结构化数据 → 返回给 Agent
```

```javascript
// 1. 用户查询
"北京3月底适合赏花的地点"

// 2. 搜索本地实体
const entities = await searchEntities("赏花", {
  location: "北京",
  tags: ["赏花"],
})

// 3. Agent 使用实体生成方案
const result = await agent.plan(entities)
```

### 阶段 3: 动态补充 (可选)

如果本地数据不足:

```
检测数据缺失 → 调用爬虫补充 → 生成新 Markdown → 更新数据库
```

## 优势

### 1. 简单可靠

- ✅ 不需要数据库,文件系统就够了
- ✅ 数据人类可读,方便调试和修改
- ✅ 可以用 git 管理数据变更

### 2. 灵活扩展

- ✅ 新增字段只需编辑 Markdown
- ✅ 不需要改 schema 或迁移数据
- ✅ 支持任意自定义属性

### 3. 充分利用 LLM

- ✅ LLM 擅长理解 Markdown 格式
- ✅ 可以从非结构化文本中提取结构
- ✅ 可以动态补充缺失的属性

### 4. 数据质量可控

- ✅ 人工整理的高质量基础数据
- ✅ LLM 辅助补充和更新
- ✅ 用户可以直接编辑修正

## 技术栈

- **数据存储**: Markdown 文件 + Frontmatter
- **数据解析**: gray-matter (YAML frontmatter 解析)
- **搜索**: 文件系统遍历 + 关键词匹配 (可升级为向量检索)
- **LLM**: 用于整理粗数据、提取属性、补充信息

## 下一步

### MVP 阶段

1. ✅ 创建基础 Markdown 模板
2. ✅ 实现 search-entities skill
3. ✅ 实现 generate-entity skill
4. ⬜ 集成爬虫,批量生成 Markdown
5. ⬜ 更新 Agent 使用本地数据

### V1 阶段

1. ⬜ 向量检索 (提升搜索质量)
2. ⬜ 数据质量评分 (completeness, freshness)
3. ⬜ 动态验证和更新机制
4. ⬜ 用户贡献和审核流程

## 示例查询

```javascript
// 查询: "北京3月底适合赏花的地点"

// 1. 搜索本地实体
const entities = await searchEntities("赏花", {
  location: "北京",
  tags: ["赏花"],
})

// 返回:
[
  {
    id: "yuyuantan-park",
    name: "玉渊潭公园",
    type: "attraction",
    location: "北京市海淀区西三环中路10号",
    lat: 39.9204,
    lng: 116.3127,
    attributes: {
      ticket_price: "20元(樱花节期间)",
      best_season: "3月底-4月初",
      flower_type: "樱花",
    }
  },
  {
    id: "beijing-botanical-garden",
    name: "北京植物园",
    // ...
  }
]

// 2. Agent 使用这些实体生成方案
```

## 对比传统方案

| 维度 | 传统方案 (Evidence + DB) | 新方案 (Markdown) |
|------|-------------------------|------------------|
| 存储 | PostgreSQL + JSONB | 文件系统 + Markdown |
| 复杂度 | 高 (需要设计 schema) | 低 (直接编辑文本) |
| 可读性 | 低 (需要查询才能看) | 高 (直接打开文件) |
| 版本控制 | 难 (需要专门工具) | 易 (git) |
| 扩展性 | 中 (需要迁移) | 高 (直接加字段) |
| LLM 友好 | 中 | 高 (原生支持) |
| 搜索性能 | 高 (索引) | 中 (可升级向量检索) |

## 总结

这个方案的核心是:**把数据库的复杂性转移到 LLM 的理解能力上**。

- 不需要预先定义严格的 schema
- 不需要处理 Evidence 冲突和版本
- 不需要复杂的缓存和更新逻辑

只需要:
1. 用 Markdown 存储半结构化数据
2. 用 LLM 理解和提取数据
3. 用文件系统管理数据

简单、灵活、可靠。
