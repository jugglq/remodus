# Remodus - 设计文档

## 1. 产品定位

### 愿景

程序员用代码改变世界。但全世界 99% 的人不会写代码。

他们的脑中同样有复杂的意图——一场完美的婚礼、一次无遗憾的旅行、一套理想的房子。这些意图涉及数百个决策、数千条信息，需要在时间、空间、预算、偏好之间反复权衡。今天，他们只能用 Excel 表格、微信收藏夹和脑子里的模糊记忆来管理这一切。

AI 对话产品给了他们一个新选项——和 AI 聊。但聊完之后呢？一堆 Markdown 文本，用户仍需自己复制粘贴、整理分类、手动排序。AI 回答了问题，但没有帮用户**把想法变成现实**。

**Remodus 是面向普通人的意图编程工具。**

编程的本质是把人的意图变成机器能执行的指令。Remodus 做的事情一样，只是：写代码变成了说人话，编译器变成了 LLM，IDE 变成了一张会生长的画布，构建产物不是软件，而是一份可以带走执行的方案。

**每个人都有值得被认真对待的意图。Remodus 让这些意图变得可见、可触、可执行。**

### 核心定义

**一句话描述**：面向普通人的意图编程工具——用自然语言把模糊想法变成结构化、可视化、可执行的方案。

**核心问题**：人的意图天然是模糊的、非结构化的。从"我想去泰国玩"到一份可执行的 5 天行程，中间有巨大的鸿沟——信息收集、多维度对比、个性化决策、反复迭代。当前没有工具能完整承接这个过程。

**解决方案**：Remodus 是一个"意图编译器"——用户用自然语言表达意图，LLM Agent 将其编译为结构化数据，多视图画布将数据渲染为可交互的可视化方案。用户通过对话和直接操作不断迭代，直到意图变得足够清晰、可执行。最终导出为精排版文档。

**类比**：

| 编程 | 意图编程（Remodus） |
|------|---------------------|
| 写代码 | 说自然语言 |
| 编译器 | LLM Agent |
| 代码文件 | 结构化 Entity 数据 |
| IDE | 多视图画布 |
| debug / 重构 | 追问修改 / 拖拽调整 |
| 运行结果 | 可视化方案 |
| 构建产物 | 导出的 PDF / 文档 |
| git diff | 增量更新动效 |

**细分定位**：意图编程 AI Agent —— 任何需要"把模糊意图变成清晰可执行方案"的场景。规划类（旅行、婚礼、装修）是最先验证的垂类，但不是唯一方向。

**产品名称**：Remodus（莫德斯） — "Re-define the Modus"，重新定义交互模式

**域名**：remodus.chat（优先）/ remodus.ai（远期）

## 1.1 体验愿景：完整用户旅程

以下描述理想状态下（非 MVP）的用户体验全流程，作为产品开发的北极星。

### 第一幕：空白画布

���户打开 Remodus，看到的不是一个聊天界面，而是一张**安静的世界地图**，柔和的暗色调，地图上有微弱的呼吸光效。底部一行输入框，上方一句引导词：

> "告诉我你想去哪"

没有注册、没有引导教程、没有功能介绍。一张地图，一个问题。

### 第二幕：地图苏醒

用户输入"帮我规划曼谷 5 天行程"，回车。

地图**缓缓飞向**东南亚，镜头推进到曼谷上空。城市轮廓亮起，像是灯光逐渐点亮。与此同时，页面上方**展开**出时间轴区域——从无到有，像卷轴被拉开。

时间轴上出现 Day1 ... Day5 的空白占位，等待被填充。

### 第三幕：数据生长

Agent 开始工作。第一个 Entity——大皇宫——从地图上的坐标位置**浮现**，标记点亮起，伴随一圈淡淡的涟漪。几乎同时，时间轴 Day1 的位置滑入一张卡片："大皇宫 · 500泰铢 · 3h"。

紧接着第二个、第三个... Entity 像是从地图中"生长"出来。不是一次性蹦出，而是有节奏的，每个间隔 300-500ms，让用户能跟上节奏，有一种"AI 正在为我一个一个挑选"的感觉。

当同一天的景点出现后，它们之间的交通路线在地图上**流动绘制**出来——一条线从大皇宫延伸到郑王庙，像墨水在纸上渗开。

### 第四幕：活的画布

生成完毕。用户面前是一份"活的旅行计划"：

- 时间轴上，5 天的行程整齐排列，每天 3-4 张卡片，有景点、有餐厅、有酒店
- 地图上，所有标记点闪烁着柔和的光，交通路线清晰可见
- 时间轴和地图**呼应联动**——鼠标划过时间轴上的卡片，地图上对应的标记点脉动高亮

用户把"大皇宫"从 Day1 拖到 Day2。时间轴上卡片平滑滑动，地图上的路线**实时重绘**——旧路线淡出，新路线从起点流动绘制到终点。

### 第五幕：对话修改

用户在底部输入"Day1 太空了，加两个景点，最好离考山路近的"。

时间轴上 Day1 区域微微**展开**，留出空间。两个新的 Entity 从地图上考山路附近的位置浮现，同时滑入时间轴。已有的行程不变，只有 Day1 区域有变化——用户清晰地感知到"AI 只改了我让它改的部分"。

### 第六幕：导出带走

用户满意了。点击右上角的导出按钮，选择"PDF 旅行手册"。

几秒后，下载了一份精排版的 PDF——有时间轴总览、每日详细行程、地图截图、景点信息卡片。这不是一份 AI 聊天记录的复制粘贴，而是一份**可以直接打印带着出门的旅行手册**。

### 北极星指标

这个体验的核心衡量标准：**用户第一次看到数据在画布上"生长"出来时，是否会不自觉地 lean forward（向前倾身）。**

## 2. 竞品分析

| 产品 | 做了什么 | 没做什么 |
|------|----------|----------|
| Flowith | AI + 无限画布 | 输出仍偏 Markdown，缺乏结构化数据层 |
| Mixboard | 画布式 AI 交互 | 缺乏 Evidence 溯源机制 |
| Notion AI | AI 生成 + 数据库视图 | 画布体验弱，不支持自然语言直接生成多视图 |
| Tldraw AI | 画布 + AI 绘图 | 偏绘图工具，非数据结构化展示 |
| Manus | Agent 任务执行 | 输出仍为 Markdown/文件，无画布交互 |

**Remodus 的差异点**：面向普通人的意图编程工具。完整链路 —— 模糊意图（自然语言）→ 结构化事实数据（Evidence）→ 可交互的多维度画布 → 可执行的导出文档。目前没有产品完整实现这条链路。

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
  status: 'active' | 'superseded' | 'expired';  // 生命周期状态
}
```

#### Evidence 冲突解决

同一 Entity 的同一 field 可能存在多条 Evidence（不同来源、不同时间获取）。系统采用以下策略：

1. **去重检测**：新 Evidence 入库前，检查同 Entity 同 field 是否已有 Evidence。若内容实质相同（语义去重），不重复入库，仅更新 `retrievedAt`
2. **选举机制**：同 field 多条 Evidence 共存时，按 `confidence × 时效性权重` 计算综合得分，最高分者标记为 `active`，其余标记为 `superseded`
3. **时效性权重**：`时效性 = max(0, 1 - (now - retrievedAt) / ttl)`，越接近过期权重越低
4. **历史保留**：`superseded` 的 Evidence 不删除，前端可展示"其他来源"供用户参考验证
5. **过期处理**：超过 TTL 的 Evidence 标记为 `expired`，下次查询时触发增量更新

### 3.3 通用 Entity 数据结构

通用 Entity 由 Evidence 组装而成，全局缓存，跨用户共享。Evidence 本身就是通用 Entity 的属性，不需要额外的 Attribute 层。

```typescript
interface GenericEntity {
  id: string;
  type: string;              // 'attraction' | 'hotel' | 'restaurant' | 'city' | ...
  name: string;
  evidences: Record<string, Evidence[]>;  // 按 field 分组，每个 field 可有多条 Evidence
}
```

前端展示时，从 `evidences[field]` 取值，取 `status === 'active'` 的 Evidence 作为当前展示值。同一 field 的其他 Evidence 可展开查看。

#### Soft Schema（推荐字段 + 自由扩展）

Entity 的 field 不采用强制 schema 约束，而是使用 **Soft Schema** 机制：

- 每种 Entity type 有一组**推荐 field 列表**（recommended fields），作为 Agent 输出的优先参考
- Agent 可以自由添加推荐列表之外的 field，系统不拒绝
- 推荐 field 列表本质是一种"最佳实践"，由场景模板（Scene Schema Template）定义
- LLM 在输出时优先使用推荐 field 名称，避免同义词混乱（如统一用 `ticket_price` 而非 `price` / `admission_fee`）

```typescript
// Soft Schema 定义
interface FieldHint {
  field: string;             // 推荐字段名，如 'ticket_price'
  label: string;             // 展示名，如 '门票价格'
  type: 'string' | 'number' | 'date' | 'geo' | 'enum';
  required: boolean;         // 是否建议必填（非强制）
  description?: string;      // 字段说明，供 Agent prompt 参考
}

interface SoftSchema {
  entityType: string;        // 如 'attraction'
  recommendedFields: FieldHint[];
  // Agent 可自由添加不在此列表中的 field
}
```

### 3.4 实例 Entity 数据结构

实例 Entity 引用一个通用 Entity，叠加用户决策属性，属于某个具体 Task。创建时记录 Evidence 快照版本，确保用户看到的数据与决策时一致。

```typescript
interface InstanceEntity {
  id: string;
  genericEntityId: string;   // 引用的通用 Entity
  taskId: string;            // 属于哪个任务（如"泰国旅行计划"）
  createdAt: Date;           // 创建时间
  evidenceSnapshot: Record<string, string>;  // field → evidenceId，记录创建时各字段引用的 Evidence 版本
  userAttributes: UserAttribute[];  // 用户决策属性
}

interface UserAttribute {
  key: string;               // 'planned_date' | 'duration' | 'priority' | 'notes' | ...
  value: any;
  source: 'ai_suggestion' | 'user';  // AI 建议或用户自己设定
  editable: true;            // 用户决策属性始终可编辑
}
```

#### Evidence 版本快照

当通用 Entity 的 Evidence 更新（如门票从 500 变为 600 泰铢）时：
- 实例 Entity 通过 `evidenceSnapshot` 仍可追溯创建时的数据版本
- 前端可提示用户"该信息已更新"，由用户决定是否刷新到最新值
- MVP 阶段可简化：实例 Entity 直接使用通用 Entity 的最新 Evidence，不做版本对比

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

### 4.1 Agent Loop 架构

Agent 采用标准的 **Tool Use Loop** 模式，参考 Claude Code 的 agent loop 实现。核心循环：

```typescript
async function agentLoop(userMessage: string, currentData: DataSnapshot) {
  const messages = [
    { role: 'system', content: buildSystemPrompt(sceneTemplate) },
    // 将当前数据快照作为上下文
    { role: 'user', content: buildContextMessage(currentData) },
    { role: 'user', content: userMessage },
  ]

  while (true) {
    const response = await llm.call(messages, tools)

    if (response.hasToolCalls) {
      for (const toolCall of response.toolCalls) {
        const result = await executeTool(toolCall)
        messages.push({ role: 'tool', content: result })
      }
    } else {
      // 无 tool call = agent 完成，最终输出应通过 render_plan tool 产出
      break
    }
  }
}
```

#### 分步实现路线

**Step 1：单次 LLM 调用，无 Tool（MVP 起步）**

LLM 直接输出结构化 JSON，不走 agent loop。验证"LLM → 结构化数据 → 前端渲染"核心链路。

```typescript
const response = await llm.call([
  { role: 'system', content: systemPrompt + softSchema },
  { role: 'user', content: userInput },
])
const data = parseStructuredOutput(response)
```

**Step 2：引入 Agent Loop + search Tool**

LLM 自身知识不够准确（价格、开放时间等），加入 `web_search` tool 让 Agent 自主决定何时搜索。此时开始需要 agent loop。

**Step 3：扩展 Tool 集**

| Tool | 作用 | 阶段 |
|------|------|------|
| `render_plan` | 输出最终结构化数据（通过 tool schema 约束输出格式） | Step 2 |
| `web_search` | 搜索实时信息（门票、开放时间等） | Step 2 |
| `get_coordinates` | 地名 → 经纬度（调地图 API） | Step 3 |
| `get_weather` | 查询目的地天气 | Step 3 |
| `update_entities` | 增量修改已有 Entity（多轮追问场景） | Step 3 |

**Step 4：结构化输出约束**

将最终数据输出定义为 `render_plan` tool，利用 tool call 的 JSON Schema 校验保证输出格式稳定：

```typescript
const renderPlanTool = {
  name: 'render_plan',
  description: '收集完所有信息后，调用此 tool 输出结构化旅行计划',
  parameters: {
    entities: { type: 'array', items: instanceEntitySchema },
    relations: { type: 'array', items: relationSchema },
  }
}
```

Agent 的输出通过 tool call schema 校验，比 parse free-form JSON 稳定。

### 4.2 Data Agent（数据生成）

**职责**：接收用户自然语言，输出结构化的 Evidence + 通用 Entity + 实例 Entity。

**流程**：
1. 理解用户意图，确定场景类型（旅行/装修/学习...）
2. 查询缓存：所需���通用 Entity 是否已存在？Evidence 是否过期？
3. 缓存命中且未过期 → 直接复用通用 Entity，跳到步骤 5
4. 缓存未命中或过期 → 调用搜索引擎获取信息，生成 Evidence，组装通用 Entity，写入缓存
5. 创建实例 Entity（引用通用 Entity + AI 建议的用户决策属性）
6. 建立实例 Entity 之间的 Relation
7. 通过 `render_plan` tool 输出完整的结构化数据

**约束**：
- 输出应优先使用场景 Soft Schema 的推荐字段
- 通用 Entity 的每条 Evidence 必须标注来源
- 实例 Entity 的用户决策属性初始由 AI 建议填充，用户可覆盖

### 4.2 View Agent（展示决策）

**职责**：根据数据特征和用户需求，决定使用哪种视图展示。

#### 预设视图类型

| 视图 | 适用条件 | Entity 要求 | 说明 |
|------|----------|-------------|------|
| 时间轴视图 | 数据含时间/日期字段 | 需要 `planned_date` 或等效时间字段 | 按时间顺序排列，支持拖拽调整顺序 |
| 地图视图 | 数据含地理坐标 | 需要 `latitude` + `longitude` 字段 | 标记点展示，点击弹出卡片详情 |
| 表格视图 | 任何数据均可 | 无特殊要求 | 全量数据多维表格，支持按任意属性排序/筛选 |
| 看板视图 | 数据含分类/状态字段 | 需要可分组的枚举字段 | 按分类分组展示，支持拖拽移动 |

#### 视图降级策略

当 Entity 缺少某视图所需字段时：
- **地图视图**：无坐标的 Entity 不在地图上标注，改为在地图下方用**表格区域**列出，展示"未定位项目"；若该 Entity 通过 Relation 关联到某个有坐标的 Entity，则在地图上用虚线关联展示
- **时间轴视图**：无时间字段的 Entity 放入"未安排"区域，用户可拖入时间轴
- **表格视图**作为兜底视图，始终可用，展示所有 Entity 的所有字段

#### MVP 阶段视图规则

MVP 不实现 View Agent，用硬编码规则替代：
- 默认展示分屏复合视图（上时间轴 + 下地图），不做 tab 切换
- 表格视图作为独立 tab 可切换进入
- 无时间字段的 Entity 在时间轴上放入"未安排"区域
- 无坐标的 Entity 不在地图上标注，可通过 Relation 关联到有坐标的 Entity

## 4.4 前端渲染设计

### 设计理念：活的数据

前端渲染的目标不是"展示数据表格"，而是让用户感受到**数据是活的**——像科幻电影的全息地图、像哈利波特的活点地图、像一份会自己生长的文档。核心体感：

- **生成感**：Entity 不是一次性出现，而是一个一个浮现在画布上
- **呼吸感**：数据有微动效，不是静态死图
- **流动感**：Entity 之间的 Relation 连线会动态绘制，路线在地图上流动
- **响应感**：用户修改后，数据变化自然过渡，没有硬切

### 流式渲染架构

Agent 每产出一个 Entity，前端立即渲染，不等全部完成。

```
Agent 输出流（SSE/WebSocket）
  │
  │  { type: 'entity', data: Entity1 }
  │  { type: 'entity', data: Entity2 }
  │  { type: 'relation', data: Relation1 }
  │  { type: 'entity', data: Entity3 }
  │  { type: 'done' }
  │
  ▼
前端动画队列
  │
  │  Entity1 → 浮现到时间轴 Day1 位置 + 地图标记点亮起
  │  Entity2 → 浮现到时间轴 Day1 位置 + 地图标记点亮起
  │  Relation1 → 地图上绘制 Entity1 → Entity2 路线动画
  │  Entity3 → 浮现到时间轴 Day2 位置 + 地图标记点亮起
  │
  ▼
画布呈现"逐步生长"的视觉效果
```

#### 流式渲染的技术要点

- 后端通过 **SSE（Server-Sent Events）** 逐条推送 Entity/Relation
- 前端维护一个**动画队列**，每条数据到达后排入队列，按固定间隔（如 300ms）依次播放入场动画
- 入场动画：淡入 + 轻微缩放（从 0.9 到 1.0），带柔和的 ease-out 曲线
- 地图标记点：从中心扩散的涟漪动效
- 路线连线：从起点到终点的路径描绘动画（stroke-dashoffset）
- 增量更新场景：已有 Entity 的属性变更用"闪烁高亮"表示变化，不做全量重绘

### Entity 卡片设计

卡片是最基础的渲染单元，在不同视图中有不同的形态：

#### 时间轴上的卡片（紧凑模式）

```
┌─────────────────────────┐
│ 📍 大皇宫                │
│ 500泰铢 · 3h · 必去      │
│ ────────────────────     │
│ 8:30-15:30              │
└─────────────────────────┘
```

- 展示：名称 + 2-3 个关键属性（从 Soft Schema 的 required 字段取）
- 卡片可拖拽（调整日程顺序 / 移动到其他 Day）
- 点击展开为详情面板

#### 地图上的标记点

- 标记点 hover 弹出悬浮卡片（紧凑模式，同上）
- 标记点点击弹出详情面板
- 不同 Entity type 用不同图标/颜色区分（景点、餐厅、酒店）
- 地图上不可拖拽标记点位置（地理位置是 Evidence 属性，用户不可改）

#### 详情面板（展开模式）

```
┌──────────────────────────────┐
│ 大皇宫                  [✕]  │
│ ─────────────────────────── │
│ Evidence 属性（不可编辑）      │
│   门票价格  500泰铢  ⓘ       │  ← hover ⓘ 显示来源
│   开放时间  8:30-15:30  ⓘ   │
│   地址      Na Phra Lan..   │
│ ─────────────────────────── │
│ 用户决策（可编辑）             │
│   计划日期  [Day2 上午 ▾]     │  ← 下拉选择
│   停留时长  [3h        ]     │  ← inline 编辑
│   优先级    [必去 ▾]          │  ← 下拉选择
│   备注      [记得穿长裤 ]     │  ← inline 编辑
└──────────────────────────────┘
```

- Evidence 属性区域：只读，每个属性旁有 ⓘ 图标，hover 显示来源面板（来源类型、URL、获取时间、可信度）
- 用户决策属性区域：可直接 inline 编辑
- 两个区域视觉上明确区分（不同背景色或分隔线）

### 视图间联动

所有视图共享同一个数据源（React store），视图只是投影。

- 时间轴上 hover 某个 Entity → 地图上对应标记点高亮闪烁
- 地图上 hover 某个标记点 → 时间轴上对应卡片高亮
- 时间轴上拖拽 Entity 改变日程 → 地图上路线实时重绘
- 编辑详情面板的属性 → 所有视图同步更新

### 增量更新动效

用户追问后 Agent 增量更新数据时的视觉表现：

- **新增 Entity**：同流式渲染的入场动画（浮现 + 涟漪）
- **修改 Entity**：属性变化部分"闪烁高亮"2 秒后恢复
- **删除 Entity**：淡出动画 + 地图标记点收缩消失
- **Relation 变更**：旧路线淡出，新路线描绘动画

## 5. 知识图谱缓存

> **注意**：缓存机制为远期设计，MVP 阶段不实现服务端缓存。MVP 使用本地存储，每次查询直接调用 LLM/搜索。

### 5.1 缓存策略（V1+）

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

**只做一个场景：旅行规划。本地可运行，不依赖服务端。**

- [ ] 旅行场景 Soft Schema（推荐字段 + 自由扩展）
- [ ] 数据源：LLM 自身知识（MVP 不接搜索引擎，降低复杂度）
- [ ] 分屏复合视图：上时间轴 + 下地图（同时可见、联动高亮）
- [ ] 表格视图作为独立 tab 可切换
- [ ] Entity 卡片：时间轴紧凑模式 + 地图标记点 + 点击展开详情面板
- [ ] Evidence 来源溯源：hover ⓘ 显示来源信息
- [ ] 流式渲染：Agent 每产出一个 Entity 即时渲染到画布（SSE 推送 + 动画队列）
- [ ] 入场动效：Entity 浮现、地图涟漪、路线描绘
- [ ] 视图间联动：hover/选中状态跨视图同步
- [ ] 时间轴上可拖拽 Entity 调整日程
- [ ] 底部对话输入框 + 折叠式对话历史
- [ ] 用户可在详情面板 inline 编辑实例 Entity 属性
- [ ] 追问/修改：当前数据快照作为上下文传入 Agent
- [ ] 增量更新动效：新增浮现、修改闪烁高亮、删除淡出
- [ ] 本地持久化（IndexedDB），不做用户登录
- [ ] 文档导出：PDF 旅行手册 + Markdown

**不做**：
- 服务端缓存 / 跨用户共享
- View Agent（用硬编码规则替代）
- Evidence 冲突解决（MVP 阶段每个 field 只保留一条 Evidence）
- UGC / 官方 API 数据源

**验证核心假设**：结构化多视图展示是否比纯 Markdown 对话体验更好。

## 8. 技术选型

| 模块 | 选择 | 说明 |
|------|------|------|
| 前端框架 | Vite + React | 轻量，无 SSR 需求 |
| 多视图组件 | 自研 React 组件 | TimelineView + MapView 分屏复合（MVP），TableView（MVP），BoardView（V1） |
| 地图 | Mapbox / 高德地图 | 地图视图底图，标记点 + 路线绘制 |
| 动效 | Framer Motion / React Spring | Entity 入场动画、过渡动效、拖拽交互 |
| 拖拽 | dnd-kit / react-beautiful-dnd | 时间轴上 Entity 拖拽排序 |
| 流式通信 | SSE（Server-Sent Events） | Agent 逐条推送 Entity/Relation，前端实时渲染 |
| 状态管理 | Zustand / Jotai | 轻量 store，多视图共享数据源 |
| 后端 | Node.js + Hono/Express | 轻量 API 服务，Agent 逻辑独立于框架 |
| LLM | Claude / GPT-4o | 结构化 JSON 输出能力强，MVP 首选 |
| 搜索 | Tavily | V1 阶段接入，MVP 暂不使用 |
| 本地存储 | IndexedDB | MVP 阶段本地持久化，无服务端数据库 |
| 数据库 | PostgreSQL（JSONB） | V1 阶段，Entity/Evidence 用 JSONB 存储 |
| 部署 | 待定 | Vercel / Railway / 自建均可 |

## 9. 设计决策记录

### Q1: 用户交互模型 → 对话 + 直接编辑（混合模式）

属性的可编辑性由数据层级决定：
- **通用 Entity 的属性**（名称、门票、位置等）：由 Evidence 驱动，全局共享，用户不可编辑
- **实例 Entity 的用户决策属性**（游玩时间、停留时长、优先级等）：用户可在视图上直接拖拽/修改
- **AI 建议属性**：Agent 初始填充的用户决策属性（如"建议停留3h"），用户可覆盖，覆盖后 source 变为 'user'

#### 页面布局

默认为**分屏复合视图**——时间轴和地图同时可见，Entity 在两个区域同时有投影。

```
┌──────────────────────────────────────────┐
│         时间轴区域（上半部分）              │
│                                          │
│  Day1          Day2          Day3        │
│  ┌──────┐     ┌──────┐     ┌──────┐     │
│  │大皇宫 │     │卧佛寺 │     │水上..│     │
│  │郑王庙 │     │考山路 │     │      │     │
│  └──────┘     └──────┘     └──────┘     │
│                                          │
├─────────────────────────── [表格] ────────┤
│         地图区域（下半部分）                │
│                                          │
│     ┌─────────────────────────────┐      │
│     │  🔴大皇宫 ── 🔴郑王庙        │      │
│     │       \                     │      │
│     │        🔴卧佛寺 ── 🔴考山路   │      │
│     │                             │      │
│     └─────────────────────────────┘      │
│                                          │
├──────────────────────────────────────────┤
│  ▸ 对话历史（默认折叠，点击展开）           │
├──────────────────────────────────────────┤
│  [ 输入你的需求...                ] [发送] │
└──────────────────────────────────────────┘
```

- 上下分屏比例可拖拽调整（默认 4:6 或 5:5）
- 时间轴和地图同时可见，Entity 在两个区域同时投影、联动高亮
- 中间分隔栏有"表格"tab 入口，点击切换到全屏表格视图（可切回分屏）
- 对话输入框固定在页面底部
- 对话历史默认折叠，用户可点击展开查看完整历史
- AI 回复不以对话气泡形式展示，而是直接更新视图中的数据

### Q2: 多轮对话 → 增量更新（数据快照作为上下文）

用户与 AI 的多轮交互类似"结构化数据的协同编辑"：

- **每次 Agent 调用时**，将当前的完整数据状态（所有 InstanceEntity 及其 userAttributes）作为上下文传入
- **用户手动修改**（拖拽、编辑属性）等同于一次隐式编辑指令，修改结果体现在数据状态中，下次 Agent 调用时自然感知到
- **Agent 只增量更新**受影响的 Entity，保留用户未涉及的修改
- 不需要单独存储"用户编辑历史"，当前数据快照本身就是对话的"结论"

```
用户: "帮我规划曼谷3天行程"
  → Agent 生成完整计划（Day1/Day2/Day3 + 景点）

用户手动将大皇宫从 Day1 拖到 Day2

用户: "Day1 太空了，再加两个景点"
  → Agent 收到当前数据快照（大皇宫已在 Day2）
  → 只为 Day1 新增两个景点，其他不变
```

### Q3: 视图选择 → 自动推断 + 手动切换

Agent 根据数据特征自动推荐一个默认视图，用户可通过 tab 随时切换到其他视图。

### Q4: 场景扩展 → Scene Schema Template 系统

场景扩展采用**预定义模板 + LLM 自动推断**双轨机制：

#### 预定义模板（覆盖 80% 常见场景）

系统内置一批 Scene Schema Template，每个模板定义：
- 该场景的 Entity 类型及其 Soft Schema（推荐字段列表）
- 推荐的 Relation 类型
- 默认视图配置
- Agent prompt 中的场景提示词

模板本质是一种**最佳实践 / Skill**，保证常见场景的稳定输出质量。

```typescript
interface SceneTemplate {
  id: string;
  name: string;                    // 如 'travel_planning'
  label: string;                   // 如 '旅行规划'
  entitySchemas: SoftSchema[];     // 该场景下的所有 Entity Soft Schema
  relationTypes: string[];         // 推荐的 Relation 类型
  defaultView: 'timeline' | 'map' | 'table' | 'board';
  promptHints: string;             // 给 Agent 的场景提示词
}
```

#### LLM 自动推断（覆盖长尾场景）

当用户需求不匹配任何预定义模板时：
1. LLM 分析用户意图，自动推断所需的 Entity 类型和字段
2. 推断结果可以 fork 最接近的预定义模板并修改，也可以从零创建
3. 推断出的 schema 可被保存为新的自定义模板，供后续复用

#### 模板演进

- LLM 可以根据实际使用情况，**建议修改预定义模板**（如为旅行模板增加新的推荐字段）
- 预定义模板是可编辑的，不是硬编码
- 长期来看，高频使用的自动推断 schema 可以晋升为预定义模板

#### 初始预定义模板清单

| 场景 | Entity 类型 | 核心 Relation | 默认视图 | 说明 |
|------|-------------|---------------|----------|------|
| 旅行规划 | trip, day, attraction, hotel, restaurant, transport, city | contains, stay_at, travel_by, located_in | 时间轴 + 地图 | MVP 场景 |
| 婚礼规划 | wedding, phase, venue, vendor, task, guest_group, budget_item | contains, provided_by, scheduled_at, invited_to | 时间轴 + 看板 | 时间线（筹备阶段）+ 待办看板 |
| 装修规划 | project, room, item, vendor, budget_item, milestone | contains, supplied_by, installed_in, depends_on | 看板 + 时间轴 | 按房间分组 + 施工排期 |
| 学习规划 | course, topic, resource, milestone, task | contains, prerequisite, references | 时间轴 | 学习路径 + 进度追踪 |
| 活动策划 | event, session, speaker, venue, task, sponsor | contains, hosted_by, scheduled_at | 时间轴 + 地图 | 活动日程 + 场地地图 |
| 搬家规划 | move, task, item_group, service_provider, timeline_phase | contains, provided_by, packed_in | 时间轴 + 看板 | 打包清单 + 时间排期 |

#### 适用场景的共同特征

Remodus 最适合的场景是"意图编程"——用户有一个模糊意图，需要通过信息收集和决策将其变成清晰可执行的方案：

- **意图模糊**：用户有方向但缺少具体方案（"我想去泰国"、"我要办一场 200 人的婚礼"）
- **信息密集**：需要从多个来源获取事实数据来支撑决策
- **多维度**：信息有时间、空间、分类、预算等多个维度，线性文本无法有效组织
- **个性化**：同样的基础信息，不同用户的决策不同（预算、偏好、约束条件）
- **迭代式**：方案不是一次成型的，需要多次调整打磨
- **可执行**：最终需要一份可以带走执行的文档/方案

### Q5: 数据持久化 → MVP 阶段本地存储

使用浏览器 IndexedDB 存储，不做用户登录。后续版本再加服务端持久化。

### Q6: 文档导出

活的数据最终需要变成可带走的文档。导出不是简单的数据 dump，而是**精排版的专业文档**。

#### 导出格式

| 格式 | 用途 | 内容 | 阶段 |
|------|------|------|------|
| PDF | 打印/离线查看 | 精排版手册：封面 + 总览 + 每日/每阶段详情 + 地图截图 + 清单 | MVP |
| Markdown | 二次编辑 | 结构化文本，可导入 Notion/飞书等工具 | MVP |
| 日历文件(.ics) | 导入手机日历 | 每个有时间的 Entity 生成日历事件 | V1 |
| 分享链接 | 协作/展示 | 只读的在线视图，他人可查看但不可编辑 | V1 |

#### PDF 导出设计（旅行场景示例）

```
┌────────────────────────┐
│     曼谷 5 日旅行计划     │  ← 封面
│     2026.03.15 - 03.19  │
│                        │
│     由 Remodus 生成      │
├────────────────────────┤
│  📋 行程总览              │  ← 总览页
│  Day1: 大皇宫、郑王庙     │
│  Day2: 卧佛寺、考山路     │
│  ...                    │
│  [地图总览截图]           │
├────────────────────────┤
│  📅 Day 1 - 3月15日      │  ← 每日详情页
│  ┌──────────────────┐  │
│  │ 09:00 大皇宫      │  │
│  │ 门票 500泰铢      │  │
│  │ 建议停留 3h       │  │
│  │ 📍 Na Phra Lan   │  │
│  └──────────────────┘  │
│  ┌──────────────────┐  │
│  │ 14:00 郑王庙      │  │
│  │ ...              │  │
│  └──────────────────┘  │
│  [当日路线地图截图]       │
├────────────────────────┤
│  💰 预算汇总              │  ← 附录
│  📝 备忘清单              │
└────────────────────────┘
```

- 排版美观、可直接打印使用
- 地图截图自动从当前视图生成
- 不同场景模板对应不同的 PDF 模板（旅行手册 vs 装修方案书 vs 婚礼策划书）
