# 两阶段工作流实现

## 概述

实现了基于客户反馈的两阶段旅行规划工作流：

### 第一阶段：收集实体（collect_entity）
- Agent 搜索所有可能的景点、酒店、餐厅等
- **不做任何规划决策**，只展示所有选项
- 用户可以在实体卡片上勾选感兴趣的项目

### 第二阶段：生成行程（create_itinerary）
- 用户选择完实体后，点击"生成行程"按钮
- Agent 根据选中的实体生成合理的时间安排
- 考虑地理位置、开放时间等因素

## 主要改动

### Backend (`agent.js`)
1. 修改 `SYSTEM_PROMPT`：明确两阶段流程
2. 重命名工具：`submit_result` → `collect_entity`
3. 新增工具：`create_itinerary`
4. 新增函数：`runItineraryAgent()` 处理第二阶段

### Backend (`index.js`)
- 根据 `selected_entity_ids` 参数判断调用哪个 agent

### Frontend (`App.tsx`)
1. 实体卡片添加复选框
2. 添加 `selectedIds` 状态管理
3. 添加"生成行程"按钮（显示已选数量）
4. 实现 `createItinerary()` 函数调用后端

## 测试步骤

1. 启动后端：
```bash
cd backend
node --env-file=.env index.js
```

2. 启动前端：
```bash
cd frontend
pnpm run dev
```

3. 测试流程：
   - 输入："帮我规划曼谷3天旅行"
   - Agent 会收集景点并显示在实体图中
   - 勾选感兴趣的景点（如大皇宫、卧佛寺等）
   - 点击"生成行程"按钮
   - Agent 会根据选中的景点生成时间安排

## 技术细节

- 实体 ID 使用 `e.id || e.name` 作为唯一标识
- 选中状态用蓝色边框高亮显示
- 按钮在没有选中任何实体时禁用
- 第二阶段不再调用 web_search，只基于已有实体规划
