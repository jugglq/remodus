# 数据 Skill 设计文档

## 核心理念

**Remodus 不是传统的 AI 对话产品,而是"面向决策的可执行知识库"**

### 与现有产品的对比

| 产品 | 定位 | 数据特点 | 用途 |
|------|------|---------|------|
| 百度百科/维基百科 | 历史知识 | 非结构化文本 | 了解"是什么" |
| 小红书/大众点评 | 真实体验 | 用户评价 | 决策参考 (需人工阅读) |
| Google Maps | 地理数据 | POI 信息 | 导航和基础信息 |
| **Remodus** | **可执行知识库** | **结构化决策数据** | **AI 自动匹配和推荐** |

### 为什么需要"数据 Skill"?

传统 Skill 是功能型的:
```
/commit  → 执行 git 操作
/review  → 代码审查
```

数据 Skill 是知识型的:
```
beijing-attractions.md  → 提供北京景点的决策数据
shanghai-restaurants.md → 提供上海餐厅的决策数据
```

## 数据组织结构

### 目录结构

```
data/
├── entities/                    # 实体数据库
│   ├── attractions/             # 景点
│   │   ├── beijing/
│   │   │   ├── yuyuantan-park.md
│   │   │   ├── beijing-botanical-garden.md
│   │   │   ├── summer-palace.md
│   │   │   └── ... (100+ 个文件)
│   │   ├── shanghai/
│   │   │   ├── the-bund.md
│   │   │   └── ...
│   │   └── bangkok/
│   │       └── ...
│   ├── restaurants/             # 餐厅
│   │   └── beijing/
│   │       └── ...
│   └── hotels/                  # 酒店
│       └── beijing/
│           └── ...
└── raw/                         # 爬虫原始数据
    └── crawler-results/
```

### 为什么选择单文件单实体?

1. **Git 友好** - 修改一个实体不影响其他
2. **并发编辑** - 多人可以同时编辑不同实体
3. **粒度细** - 每个实体独立维护和更新
4. **文件系统天然支持** - 100+ 文件完全没问题

## Entity Markdown 格式

### 面向决策 vs 面向知识

**百度百科的内容 (面向知识):**
```
玉渊潭公园位于北京市海淀区,始建于1960年,占地面积136.69公顷...
历史沿革: 1960年建园,1989年举办首届樱花节...
```

**Remodus 的内容 (面向决策):**
```yaml
适合场景:
  - 15-30人团建: ✅
  - 春季赏花: ✅
  - 夏季游玩: ⚠️ (树荫少)

团建适配度:
  - 草坪面积: 大 (可容纳50人)
  - 可带食物: ✅
  - 团队活动: 飞盘、野餐、拍照
```

### 完整示例

```markdown
---
id: yuyuantan-park
name: 玉渊潭公园
type: attraction
location: 北京市海淀区西三环中路10号
lat: 39.9204
lng: 116.3127
tags: [公园, 赏花, 樱花, 团建, 野餐]
created_at: 2026-01-15
updated_at: 2026-03-10
---

# 玉渊潭公园

## 适合场景

- ✅ 15-30人团建 (有大草坪)
- ✅ 春季赏花 (3月底-4月初樱花节)
- ✅ 家庭野餐 (可以带食物)
- ⚠️ 不适合夏季 (树荫少,较晒)

## 基本信息

- **门票**: 20元(樱花节) / 10元(平时)
- **开放时间**: 6:00-21:00
- **建议时长**: 3-4小时
- **人流量**: 周末拥挤 ⭐⭐⭐⭐ / 工作日适中 ⭐⭐

## 团建适配度

- **草坪面积**: 大 (可容纳50人)
- **可带食物**: ✅ 允许
- **烧烤设施**: ❌ 不允许
- **团队活动**: 适合飞盘、野餐、拍照
- **停车位**: 充足 (10元/次)

## 赏花信息

- **花卉类型**: 樱花为主
- **最佳时间**: 3月25日-4月10日
- **观赏点**: 樱花园、西湖南岸
- **拍照机位**: 樱花树下、湖边栈道

## 设施配套

- **餐饮**: 园内有小卖部,周边有餐厅
- **卫生间**: 5处,分布均匀
- **遮阳**: 树荫较少,建议带伞
- **座椅**: 充足

## 交通信息

- **地铁**: 1号线军事博物馆站,步行15分钟
- **公交**: 320路、114路玉渊潭站
- **打车**: 从国贸约30分钟,50元
- **停车**: 有停车场,10元/次

## 对比同类景点

| 维度 | 玉渊潭 | 北海公园 | 颐和园 |
|------|--------|---------|--------|
| 团建适合度 | ⭐⭐⭐⭐⭐ | ⭐⭐⭐ | ⭐⭐ |
| 草坪面积 | 大 | 小 | 中 |
| 门票价格 | 20元 | 10元 | 30元 |
| 人流量 | 中 | 高 | 很高 |
| 赏花 | 樱花⭐⭐⭐⭐⭐ | 荷花⭐⭐⭐ | 多种⭐⭐⭐⭐ |

## 用户评价 (来自小红书/大众点评)

- "15人团建来这里超合适!草坪够大,可以玩飞盘"
- "樱花节人太多了,建议工作日来"
- "可以带食物,省钱又自由"

## 数据来源

- 官方信息: 北京市公园管理中心
- 用户评价: 小红书、大众点评
- 最后更新: 2026-03-10
```

## 属性设计原则

### 1. 面向决策场景

每个属性都应该回答一个决策问题:

| 决策问题 | 对应属性 |
|---------|---------|
| 适合多少人? | `capacity`, `lawn_size` |
| 什么时候去? | `best_season`, `crowd_level` |
| 能做什么? | `activities`, `facilities` |
| 怎么去? | `subway`, `parking` |
| 花多少钱? | `ticket_price`, `avg_cost` |

### 2. 可比较

同类实体应该有相同的属性,方便 AI 对比:

```yaml
# 所有公园都应该有这些属性
- lawn_size: 大/中/小
- food_allowed: ✅/❌
- crowd_level: 1-5星
- parking: ✅/❌
```

### 3. 可筛选

属性值应该是结构化的,方便过滤:

```yaml
# ✅ 好的设计
tags: [公园, 赏花, 团建]
crowd_level: 3  # 1-5

# ❌ 不好的设计
description: "这是一个适合赏花和团建的公园,人不太多"
```

## AI 使用场景

### 场景 1: 团建场地推荐

**用户查询:** "15人团建,想找个能玩飞盘的公园"

**Agent 工作流程:**
```javascript
1. 解析意图
   - 人数: 15人
   - 活动: 团建、飞盘
   - 类型: 公园

2. 搜索实体
   const parks = await searchEntities({
     type: "attraction",
     tags: ["公园"],
     location: "北京"
   })

3. 过滤和排序
   const suitable = parks.filter(p => {
     return p.attributes.lawn_size === "大" &&
            p.attributes.food_allowed === true &&
            p.tags.includes("团建")
   })

4. 返回推荐
   推荐: 玉渊潭公园
   理由:
   - ✅ 草坪面积大,可容纳50人
   - ✅ 允许带食物
   - ✅ 适合飞盘等团队活动
```

### 场景 2: 赏花地点对比

**用户查询:** "3月底赏花,哪个公园人少?"

**Agent 工作流程:**
```javascript
1. 搜索赏花景点
   const parks = await searchEntities({
     tags: ["赏花"],
     attributes: { best_season: "3月" }
   })

2. 按人流量排序
   const ranked = parks.sort((a, b) =>
     a.attributes.crowd_level - b.attributes.crowd_level
   )

3. 生成对比表
   | 景点 | 花卉 | 人流量 | 门票 |
   |------|------|--------|------|
   | 北京植物园 | 桃花 | ⭐⭐ | 5元 |
   | 玉渊潭公园 | 樱花 | ⭐⭐⭐⭐ | 20元 |
```

## 数据来源和更新

### 1. 爬虫获取粗数据

```javascript
// 爬取小红书/大众点评
const reviews = await crawler.fetch('小红书', {
  keyword: '玉渊潭公园 团建'
})

// 爬取官方网站
const official = await crawler.fetch('北京市公园管理中心')
```

### 2. LLM 整理为结构化数据

```javascript
// 提取决策信息
const insights = await llm.extract(reviews, {
  fields: [
    'team_building_suitable',
    'lawn_size',
    'food_allowed',
    'crowd_level',
    'best_activities'
  ]
})
```

### 3. 生成 Markdown Entity

```javascript
// 生成 Markdown 文件
const markdown = await generateEntityMarkdown({
  ...official,
  ...insights
})

// 保存到文件系统
await fs.writeFile(
  'data/entities/attractions/beijing/yuyuantan-park.md',
  markdown
)
```

### 4. 定期更新

```javascript
// 定时任务 (每周)
cron.schedule('0 0 * * 0', async () => {
  // 1. 爬取最新数据
  const newData = await crawler.fetch('yuyuantan-park')

  // 2. 对比现有数据
  const currentData = await loadEntity('yuyuantan-park')
  const diff = compareData(currentData, newData)

  // 3. AI 审核变更
  if (diff.significant) {
    await notifyAdmin(diff)
  } else {
    await updateEntity('yuyuantan-park', diff)
  }
})
```

## Skill 加载机制

### 1. Skill 定义

每个地理区域的实体集合可以作为一个 Skill:

```
data/entities/attractions/beijing/  → beijing-attractions Skill
data/entities/restaurants/shanghai/ → shanghai-restaurants Skill
```

### 2. Skill 加载

```javascript
// Agent 启动时加载相关 Skill
const skills = await loadSkills([
  'beijing-attractions',
  'beijing-restaurants'
])

// 用户查询时搜索 Skill 中的实体
const results = await searchInSkills(skills, userQuery)
```

### 3. 动态加载

```javascript
// 根据用户查询动态加载 Skill
用户: "上海有什么好吃的?"
  ↓
Agent 识别: 需要 shanghai-restaurants Skill
  ↓
动态加载: await loadSkill('shanghai-restaurants')
  ↓
搜索返回: 上海餐厅列表
```

## 技术栈

- **数据存储**: Markdown 文件 + YAML Frontmatter
- **数据解析**: gray-matter (解析 frontmatter)
- **搜索**: 文件系统遍历 + 关键词匹配 (V1 可升级为向量检索)
- **LLM**: 用于整理粗数据、提取属性、补充信息
- **爬虫**: 获取小红书、大众点评、官方网站数据

## 下一步

### MVP 阶段

1. ✅ 设计 Entity Markdown 格式
2. ✅ 创建示例实体文件
3. ⬜ 实现 Skill 加载机制
4. ⬜ 实现实体搜索和过滤
5. ⬜ 集成爬虫,批量生成实体

### V1 阶段

1. ⬜ 向量检索 (提升搜索质量)
2. ⬜ 用户贡献机制
3. ⬜ 数据质量评分
4. ⬜ 自动更新流程

### V2 阶段

1. ⬜ 知识图谱 (实体关系)
2. ⬜ 实时更新通知
3. ⬜ Skill 市场
4. ⬜ 商业化 (认证实体)

## 总结

**Remodus = 面向决策的可执行知识库**

- 不是百科全书,而是决策助手
- 不是搜索引擎,而是智能推荐
- 不是聊天机器人,而是规划工具

**核心差异:**
- 数据是结构化的 (AI 可以直接使用)
- 数据是面向决策的 (回答"怎么做"而不是"是什么")
- 数据是可积累的 (持久化,不是每次重新搜索)
- 数据是可比较的 (自动生成对比表)
