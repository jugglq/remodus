# 数据采集实用方案

## xiaohongshu-mcp 的问题

测试发现 xiaohongshu-mcp 是一个**浏览器自动化工具**,不是直接的 API:

- 需要通过浏览器操作搜索
- 需要登录小红书账号
- 需要扫码验证
- 比较复杂,不适合批量采集

## 推荐方案

### 方案 1: 手动采集 + LLM 整理 (MVP 推荐)

**优势:**
- ✅ 简单可控
- ✅ 数据质量高
- ✅ 不需要处理反爬虫
- ✅ 可以筛选高质量内容

**流程:**

```bash
# 1. 人工浏览小红书
打开小红书 → 搜索"玉渊潭公园 团建" → 复制有价值的笔记

# 2. 保存到文本文件
data/raw/yuyuantan-park-reviews.txt

# 3. 用 LLM 整理
node scripts/process-raw-data.js data/raw/yuyuantan-park-reviews.txt
```

**示例:**

创建 `data/raw/yuyuantan-park-reviews.txt`:

```
笔记1: 15人团建攻略
作者: 用户A
内容: 15人团建来玉渊潭超合适!草坪够大,可以玩飞盘。建议带野餐垫和食物,可以省不少钱。周末人太多,建议工作日来。
点赞: 1234

笔记2: 樱花节避坑指南
作者: 用户B
内容: 樱花节人太多了!建议早上8点前去,人少光线好。门票20元,可以提前网上买。停车场10元一次,很方便。
点赞: 890

笔记3: 团建实用建议
作者: 用户C
内容: 公司20人团建,玉渊潭是个好选择。草坪大,可以带食物,有卫生间。就是树荫少,夏天会比较晒。
点赞: 567
```

然后运行脚本:

```javascript
// scripts/process-raw-data.js
import fs from 'fs/promises'
import OpenAI from 'openai'

const client = new OpenAI({
  apiKey: process.env.DASHSCOPE_API_KEY,
  baseURL: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
})

async function processRawData(filepath) {
  const content = await fs.readFile(filepath, 'utf-8')

  const prompt = `
从以下小红书笔记中提取决策信息:

${content}

返回 JSON 格式:
{
  "crowd_level": "人流量",
  "best_time": "最佳时间",
  "ticket_price": "门票",
  "food_allowed": true/false,
  "parking": "停车信息",
  "team_building_suitable": true/false,
  "user_reviews": ["评价1", "评价2"],
  "tips": ["建议1", "建议2"]
}
`

  const response = await client.chat.completions.create({
    model: 'qwen-plus',
    messages: [{ role: 'user', content: prompt }],
  })

  const result = JSON.parse(response.choices[0].message.content)
  console.log(JSON.stringify(result, null, 2))
}

processRawData(process.argv[2])
```

### 方案 2: 使用现有数据源

**大众点评 API:**
- 有官方 API (需要申请)
- 数据质量好
- 适合餐厅、景点

**高德地图 API:**
- 有 POI 数据
- 包含基础信息 (地址、电话、营业时间)
- 免费额度充足

**示例:**

```javascript
// 使用高德地图 API 获取基础信息
const response = await fetch(
  `https://restapi.amap.com/v3/place/text?keywords=玉渊潭公园&key=${AMAP_KEY}`
)

const data = await response.json()
// 返回: 地址、电话、坐标、营业时间等
```

### 方案 3: 众包 (V1 阶段)

**让用户贡献数据:**

```javascript
// 用户访问景点后,可以更新信息
用户: "我刚去了玉渊潭,现在人很少"
  ↓
系统: 更新 crowd_level 和 last_verified
  ↓
AI 审核: 检查是否合理
  ↓
保存到 Entity
```

## 实际操作建议

### MVP 阶段 (现在)

1. **手动采集 10 个北京景点**
   - 每个景点花 10 分钟浏览小红书
   - 复制 5-10 条有价值的评价
   - 保存到 `data/raw/` 目录

2. **用 LLM 批量处理**
   - 一次性处理所有原始数据
   - 生成 Entity Markdown
   - 成本: ~0.1元 (10个景点)

3. **验证数据质量**
   - 人工检查生成的 Entity
   - 修正错误信息
   - 补充缺失字段

### V1 阶段

1. **集成高德地图 API**
   - 获取基础信息 (地址、坐标、电话)
   - 自动填充 Entity 的基础字段

2. **用户贡献机制**
   - 用户可以更新实时信息 (人流量、开放状态)
   - AI 审核后更新 Entity

3. **定期更新**
   - 每月人工采集一次最新评价
   - 更新易变信息 (门票价格、人流量)

## 成本对比

| 方案 | 时间成本 | 金钱成本 | 数据质量 |
|------|---------|---------|---------|
| 手动采集 | 10分钟/景点 | LLM: 0.01元/景点 | ⭐⭐⭐⭐⭐ |
| xiaohongshu-mcp | 需要开发 | 免费 | ⭐⭐⭐ (不稳定) |
| 高德地图 API | 5分钟/景点 | 免费额度 | ⭐⭐⭐⭐ (基础信息) |
| 用户众包 | 0 (用户贡献) | 0 | ⭐⭐⭐⭐ (需审核) |

## 总结

**MVP 阶段推荐: 手动采集 + LLM 整理**

- 10 个景点只需要 100 分钟
- 成本不到 1 元
- 数据质量最高
- 可以快速验证产品

**不要在数据采集上过度投入**,先验证产品价值,再优化数据来源。
