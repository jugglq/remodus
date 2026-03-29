# 手动数据采集工具使用指南

## 快速开始

### 1. 设置环境变量

```bash
# 使用阿里云 DashScope (推荐)
export DASHSCOPE_API_KEY="your-api-key"

# 或使用 OpenAI
export OPENAI_API_KEY="your-api-key"
```

### 2. 采集数据

**步骤 1: 浏览小红书**

打开小红书,搜索"玉渊潭公园 团建",复制有价值的笔记内容。

**步骤 2: 保存到文本文件**

创建 `data/raw/yuyuantan-park-reviews.txt`,粘贴内容:

```
笔记1: 15人团建攻略
作者: 小红书用户A
内容: 15人团建来玉渊潭超合适!草坪够大...
点赞: 1234

笔记2: 樱花节避坑指南
作者: 小红书用户B
内容: 樱花节人太多了!建议早上8点前去...
点赞: 890
```

**步骤 3: 运行处理脚本**

```bash
node scripts/process-raw-data.js \
  data/raw/yuyuantan-park-reviews.txt \
  '{"id":"yuyuantan-park","name":"玉渊潭公园","location":"北京市海淀区西三环中路10号","lat":39.9204,"lng":116.3127,"tags":["公园","赏花","樱花","团建"]}'
```

**步骤 4: 查看生成的 Entity**

```bash
cat data/skills/beijing-attractions/entities/attractions/beijing/yuyuantan-park.md
```

## 批量处理

创建 `scripts/batch-process.sh`:

```bash
#!/bin/bash

# 处理多个景点
node scripts/process-raw-data.js data/raw/yuyuantan-park-reviews.txt \
  '{"id":"yuyuantan-park","name":"玉渊潭公园","location":"北京市海淀区西三环中路10号","lat":39.9204,"lng":116.3127,"tags":["公园","赏花","樱花","团建"]}'

node scripts/process-raw-data.js data/raw/beijing-botanical-garden-reviews.txt \
  '{"id":"beijing-botanical-garden","name":"北京植物园","location":"北京市海淀区香山路","lat":40.0012,"lng":116.2074,"tags":["植物园","赏花","桃花"]}'

# ... 更多景点
```

## 数据采集技巧

### 选择高质量笔记

✅ **好的笔记:**
- 有具体数字 ("15人团建")
- 有实用建议 ("工作日早上8点前")
- 有决策信息 ("可以带食物")

❌ **不好的笔记:**
- 只有照片,没有文字
- 只说"很美",没有具体信息
- 历史背景介绍

### 每个景点采集多少?

- **最少**: 3-5 篇笔记
- **推荐**: 5-10 篇笔记
- **最多**: 不超过 20 篇 (LLM token 限制)

### 采集哪些信息?

重点关注:
- 人流量 (周末 vs 工作日)
- 最佳时间 (几点去)
- 门票价格
- 是否可以带食物
- 停车信息
- 团建适合度
- 实用建议

## 成本估算

- 每个景点: ~0.01元 (使用 qwen-plus)
- 10 个景点: ~0.1元
- 100 个景点: ~1元

## 示例输出

输入 `data/raw/yuyuantan-park-reviews.txt` 后,生成:

```markdown
---
id: yuyuantan-park
name: 玉渊潭公园
type: attraction
location: 北京市海淀区西三环中路10号
lat: 39.9204
lng: 116.3127
tags: ["公园","赏花","樱花","团建"]
---

# 玉渊潭公园

## 基本信息

- **门票**: 20元(樱花节) / 10元(平时)
- **人流量**: 周末拥挤⭐⭐⭐⭐, 工作日适中⭐⭐
- **最佳时间**: 工作日早上8点前

## 团建适配度

- **草坪面积**: 大
- **可带食物**: ✅ 允许
- **停车**: 有停车场,10元/次
- **团建适合度**: ✅ 适合

## 用户评价 (来自小红书)

- "15人团建来这里超合适!草坪够大,可以玩飞盘"
- "樱花节人太多了,建议工作日来"
- "可以带食物,省钱又自由"

## 实用建议

- 建议工作日去,周末人太多
- 可以带野餐垫和食物
- 树荫较少,夏天会晒
```

## 下一步

1. 采集 10 个北京景点
2. 测试 Skill 系统
3. 验证数据质量
4. 扩展到更多城市

## 总结

**手动采集 + LLM 整理是 MVP 阶段最实用的方案:**

- ✅ 简单快速 (10分钟/景点)
- ✅ 成本低 (0.01元/景点)
- ✅ 质量高 (人工筛选)
- ✅ 可控 (不依赖爬虫)

不要在数据采集上过度投入,先验证产品价值!
