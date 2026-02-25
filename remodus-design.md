# Remodus - 设计文档

## 1. 产品定位

**一句话描述**：用多视图画布替代 Markdown，将 AI 的文本输出渲染为可交互的结构化 UI 组件。

**核心问题**：当前 AI 对话产品（ChatGPT、Claude 等）的输出以 Markdown 为主，在结构化任务（旅行规划、任务拆分、文档整理、数据分析）面前，信息传达效率低下。

**解决方案**：LLM 输出结构化数据，前端用多视图方式展示，用户获得的是"数据 + 最适合的展示方式"。

**产品名称**：Remodus（莫德斯） — "Re-define the Modus"，重新定义交互模式

**域名**：remodus.chat（优先）/ remodus.ai（远期）

## 2. 竞品分析

| 产品 | 做了什么 | 没做什么 |
|------|----------|----------|
| Flowith | AI + 无限画布 | 输出仍偏 Markdown，缺乏结构化数据层 |
| Mixboard | 画布式 AI 交互 | 缺乏 Evidence 溯源机制 |
| Notion AI | AI 生成 + 数据库视图 | 画布体验弱，不支持自然语言直接生成多视图 |
| Tldraw AI | 画布 + AI 绘图 | 偏绘图工具，非数据结构化展示 |
| Manus | Agent 任务执行 | 输出仍为 Markdown/文件，无画布交互 |

**Remodus 的差异点**：完整链路 —— 自然语言 → 结构化事实数据（Evidence） → 多维度画布视图。目前没有产品完整实现这条链路。

## 3. 核心架构

### 3.1 三层数据模型

数据分为三层：Evidence（事实）→ 通用 Entity（全局共享）→ 实例 Entity（用户私有）。

```
用户自然语言输入
       │
       ▼
┌─────────────┐
│  Data Agent  │ ── 调用搜索引擎/知识库
└─────────────┘
       │
       ▼
┌─────────────────────────────────────────────┐
│            Evidence Layer（全局缓存）          │
│  带来源的事实数据，可验证、可溯源，有 TTL        │
│  例：大皇宫门票 500泰铢 (来源: 官网)            │
│  例：2月曼谷平均气温 32°C (来源: weather.com)   │
└─────────────────────────────────────────────┘
       │ 组装
       ▼
┌─────────────────────────────────────────────┐
│       通用 Entity Layer（全局缓存，跨用户共享）   │
│  由 Evidence 组装而成的结构化实体                │
│  例：景点「大皇宫」                            │
│     ├── 名称: 大皇宫          ← Evidence 驱动  │
│     ├── 门票: 500泰铢         ← Evidence 驱动  │
│     ├── 开放时间: 8:30-15:30  ← Evidence 驱动  │
│     └── 经纬度: 13.75,100.49  ← Evidence 驱动  │
│  所有用户查询「大皇宫」时共享同一份通用 Entity     │
└─────────────────────────────────────────────┘
       │ 引用
       ▼
┌─────────────────────────────────────────────┐
│      实例 Entity Layer（用户私有，per task）     │
│  引用通用 Entity + 叠加用户决策属性              │
│  例：用户A 的旅行计划中的「大皇宫」              │
│     ├── (继承通用 Entity 全部属性)              │
│     ├── 计划日期: Day2 上午    ← 用户决策       │
│     ├── 停留时长: 3h          ← AI建议，可改    │
│     ├── 优先级: 必去           ← 用户决策       │
│     └── 备注: 记得穿长裤       ← 用户决策       │
└─────────────────────────────────────────────┘
       │
       ▼
┌─────────────────────────────────────────────┐
│          Multi-View Layer                    │
│  对实例 Entity 进行多维度投影/排列：             │
│  - 时间轴视图（按日程顺序）                     │
│  - 地图视图（按地理位置）                       │
│  - 看板视图（按分类分组）                       │
│  - 表格视图（全量数据，多维表格）                 │
│  视图之间可自由切换，数据不变，排列方式变          │
└─────────────────────────────────────────────┘
```

### 3.2 Evidence 数据结构

```typescript
interface Evidence {
  id: string;
  content: string;          // 事实内容，如"门票 500泰铢"
  field: string;            // 对应 Entity 的哪个属性，如 'ticket_price'
  source: {
    type: 'search' | 'llm' | 'ugc' | 'official';
    url?: string;            // 来源链接
    platform?: string;       // 来源平台（Google、小红书等）
    retrievedAt: Date;       // 获取时间
  };
  confidence: number;        // 可信度 0-1
  ttl: number;               // 过期时间（秒），价格类短，地理类长
}
```

### 3.3 通用 Entity 数据结构

通用 Entity 由 Evidence 组装而成，全局缓存，跨用户共享。

```typescript
interface GenericEntity {
  id: string;
  type: string;              // 'attraction' | 'hotel' | 'restaurant' | 'city' | ...
  name: string;
  attributes: Attribute[];   // 由 Evidence 驱动的属性列表
}

interface Attribute {
  key: string;               // 'ticket_price' | 'open_hours' | 'location' | ...
  value: any;
  source: 'evidence' | 'ai_suggestion';
  evidenceId?: string;       // 如果 source 是 evidence，关联到哪条
  editable: false;           // 通用 Entity 的属性不可编辑
}
```

### 3.4 实例 Entity 数据结构

实例 Entity 引用一个通用 Entity，叠加用户决策属性，属于某个具体 Task。

```typescript
interface InstanceEntity {
  id: string;
  genericEntityId: string;   // 引用的通用 Entity
  taskId: string;            // 属于哪个任务（如"泰国旅行计划"）
  userAttributes: UserAttribute[];  // 用户决策属性
}

interface UserAttribute {
  key: string;               // 'planned_date' | 'duration' | 'priority' | 'notes' | ...
  value: any;
  source: 'ai_suggestion' | 'user';  // AI 建议或用户自己设定
  editable: true;            // 用户决策属性始终可编辑
}
```

### 3.5 Relation 数据结构

Relation 存在于实例 Entity 之间（属于同一个 Task）。

```typescript
interface Relation {
  id: string;
  fromInstanceId: string;
  toInstanceId: string;
  type: string;              // 'next_stop' | 'stay_at' | 'travel_by' | ...
  properties?: Record<string, any>;
}
```

### 3.6 场景 Schema 示例（旅行规划）

```typescript
// 旅行场景的 Entity 类型
type TravelEntityType =
  | 'trip'          // 旅行整体
  | 'day'           // 某一天
  | 'attraction'    // 景点
  | 'hotel'         // 酒店
  | 'restaurant'    // 餐厅
  | 'transport'     // 交通方式
  | 'city'          // 城市

// 旅行场景的 Relation 类型
type TravelRelationType =
  | 'contains'      // trip → day, day → attraction
  | 'stay_at'       // day → hotel
  | 'travel_by'     // attraction → transport → attraction
  | 'located_in'    // attraction → city
  | 'nearby'        // attraction → attraction
```

## 4. Agent 设计

### 4.1 Data Agent（数据生成）

**职责**：接收用户自然语言，输出结构化的 Evidence + 通用 Entity + 实例 Entity。

**实现方式**：自己写，不用 LangChain/LangGraph 等框架。原因：
- Agent 流程固定，不需要动态 tool calling 链
- 框架抽象层会让结构化 JSON 输出的调试变难
- 代码量小，完全掌控 prompt 和输出格式

**两阶段 LLM 调用**：

```
用户输入
  → [LLM Call 1] 意图解析 + 生成搜索词
      输出：场景类型、需要哪些 Entity、每个 Entity 对应的搜索 query 列表
  → [缓存查询] 哪些 Entity/Evidence 已有且未过期
  → [Tavily 搜索] 只搜缺失的，用 LLM 生成的 query
  → [LLM Call 2] 结构化组装
      输入：用户原始意图 + 搜索结果
      输出：完整的 Evidence + GenericEntity + InstanceEntity + Relation JSON
  → 写缓存 + 返回前端
```

**搜索词生成**：由 LLM Call 1 生成，而非直接用用户原始输入。更稳妥，可以拆分复合查询、补充关键词。

**流程**：
1. LLM Call 1：理解用户意图，确定场景类型，生成搜索 query 列表
2. 查询缓存：所需的通用 Entity 是否已存在？Evidence 是否过期？
3. 缓存命中且未过期 → 直接复用通用 Entity，跳到步骤 5
4. 缓存未命中或过期 → 用生成的 query 调用 Tavily 搜索
5. LLM Call 2：基于搜索结果组装完整结构化数据，创建实例 Entity + Relation
6. 写缓存 + 输出完整结构化数据

**多轮对话（追问/修改）**：
- 不把全量 InstanceEntity JSON 塞进 prompt
- 而是重新组装 prompt：提取当前状态的关键摘要（已有哪些 Entity、用户已做哪些决策），作为上下文传入
- LLM 输出增量变更（新增/修改的 Entity），前端合并到当前状态

**约束**：
- 输出必须符合场景 Schema
- 通用 Entity 的每个属性必须关联至少一条 Evidence
- Evidence 必须标注来源
- 实例 Entity 的用户决策属性初始由 AI 建议填充，用户可覆盖

### 4.2 View Agent（展示决策）

**职责**：根据数据特征和用户需求，决定使用哪种视图展示。

**MVP 阶段可用规则替代**：
- 数据含时间字段 → 默认时间轴视图
- 数据含地理坐标 → 提供地图视图选项
- 数据为层级结构 → 默认看板/树状视图
- 用户可手动切换视图

## 5. 知识图谱缓存

### 5.1 缓存策略

缓存作用于 Evidence 层和通用 Entity 层，实例 Entity 不缓存（用户私有）。

- **Evidence 级 TTL**：
  - 价格、availability → TTL 短（几小时~1天）
  - 地理位置、历史信息 → TTL 长（几周~几月）
  - 天气 → TTL 极短（实时）
- **通用 Entity 缓存**：由 Evidence 组装而成，当所有关联 Evidence 均未过期时，通用 Entity 有效；任一 Evidence 过期则触发该属性的增量更新
- **增量更新**：新用户查询时，只补充缺失或过期的 Evidence，不重新生成已有数据

```
用户A 查询「大皇宫」
  → 缓存未命中 → 调搜索 → 生成 Evidence → 组装通用 Entity → 写入缓存

用户B 查询「大皇宫」（1小时后）
  → 缓存命中，Evidence 未过期 → 直接复用通用 Entity → 只创建实例 Entity
  → 节省搜索 API 调用，响应更快
```

### 5.2 长期价值

随着用户使用，逐步构建起一个众包的、AI 生成的知识图谱。数据积累本身成为壁垒。

## 6. 数据源规划

| 阶段 | 数据源 | 说明 |
|------|--------|------|
| MVP | 搜索引擎 + LLM 自身知识 | 先跑通链路 |
| V1 | + 官方 API（地图、天气、航班） | 提升数据准确性 |
| V2 | + UGC 平台（小红书、马蜂窝等） | 提升数据丰富度，法律和技术门槛需解决 |

## 7. MVP 范围

**只做一个场景：旅行规划**

- [ ] 固定 Schema（旅行场景的 Entity 类型及属性）
- [ ] 固定数据源（搜索引擎 + LLM）
- [ ] 两种视图：时间轴 + 地图
- [ ] Entity 卡片展示，点击展开 Evidence 详情
- [ ] 视图切换交互
- [ ] 对话输入框 + 追问/修改能力

**验证核心假设**：结构化多视图展示是否比纯 Markdown 对话体验更好。

## 8. 技术选型

| 模块 | 选择 | 说明 |
|------|------|------|
| 前端框架 | Vite + React | 轻量，无 SSR 需求 |
| 多视图组件 | 自研 React 组件 | TimelineView / MapView / BoardView / TableView |
| 地图 | Mapbox / 高德地图 | 地图视图底图 |
| 后端 | Node.js + Hono/Express | 轻量 API 服务，Agent 逻辑独立于框架 |
| LLM | Claude / GPT-4o | 结构化 JSON 输出能力强，MVP 首选 |
| 搜索 | Tavily | 专为 AI Agent 设计，返回半结构化结果 |
| 数据库 | PostgreSQL（JSONB） | MVP 阶段够用，Entity/Evidence 用 JSONB 存储 |
| 部署 | 待定 | Vercel / Railway / 自建均可 |

## 9. 设计决策记录

### Q1: 用户交互模型 → 对话 + 直接编辑（混合模式）

属性的可编辑性由数据层级决定：
- **通用 Entity 的属性**（名称、门票、位置等）：由 Evidence 驱动，全局共享，用户不可编辑
- **实例 Entity 的用户决策属性**（游玩时间、停留时长、优先级等）：用户可在视图上直接拖拽/修改
- **AI 建议属性**：Agent 初始填充的用户决策属性（如"建议停留3h"），用户可覆盖，覆盖后 source 变为 'user'

### Q2: 多轮对话 → 增量更新

用户追问时，Agent 只新增/修改受影响的 Entity，保留其他不变。需要将当前 Entity 状态（包括用户手动修改的部分）作为上下文传递给 Agent。

### Q3: 视图选择 → 自动推断 + 手动切换

Agent 根据数据特征自动推荐一个默认视图，用户可通过 tab 随时切换到其他视图。

### Q4: 第二场景 → 装修规划 / 学习规划

与旅行规划有一定结构相似性（都涉及时间、空间、项目分类），有助于验证 Entity 模型的通用性，但也有足够差异来检验扩展能力。

### Q5: 数据持久化 → MVP 阶段本地存储

使用浏览器 localStorage / IndexedDB 存储，不做用户登录。后续版本再加服务端持久化。
