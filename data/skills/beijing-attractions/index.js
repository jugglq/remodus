import fs from 'fs/promises'
import path from 'path'
import matter from 'gray-matter'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

/**
 * Beijing Attractions Data Skill
 *
 * 提供北京市主要旅游景点的决策数据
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

    try {
      const files = await fs.readdir(this.entitiesDir)

      for (const file of files) {
        if (!file.endsWith('.md')) continue

        const filePath = path.join(this.entitiesDir, file)
        const content = await fs.readFile(filePath, 'utf-8')
        const { data: frontmatter, content: markdown } = matter(content)

        // 从 Markdown 内容中提取属性
        const attributes = this.extractAttributes(markdown)

        this.entities.push({
          ...frontmatter,
          attributes,
          content: markdown,
          filePath,
        })
      }
    } catch (error) {
      console.error('Failed to load entities:', error)
      this.entities = []
    }

    return this.entities
  }

  /**
   * 从 Markdown 内容中提取属性
   */
  extractAttributes(markdown) {
    const attributes = {}

    // 提取列表项 (如 "- **门票价格**: 20元")
    const listItemRegex = /^-\s+\*\*(.+?)\*\*:\s*(.+)$/gm
    let match

    while ((match = listItemRegex.exec(markdown)) !== null) {
      const key = match[1].trim()
      const value = match[2].trim()

      // 转换为英文 key
      const keyMap = {
        '门票': 'ticket_price',
        '门票价格': 'ticket_price',
        '开放时间': 'opening_hours',
        '最佳季节': 'best_season',
        '建议时长': 'suggested_duration',
        '建议游玩时间': 'suggested_duration',
        '花卉类型': 'flower_type',
        '人流量': 'crowd_level',
        '草坪面积': 'lawn_size',
        '可带食物': 'food_allowed',
        '地铁': 'subway',
        '停车': 'parking',
      }

      const englishKey = keyMap[key] || key.toLowerCase().replace(/\s+/g, '_')
      attributes[englishKey] = value
    }

    return attributes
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

  /**
   * 获取相关实体 (基于标签相似度)
   */
  async getRelated(entityId, limit = 5) {
    const entity = await this.getById(entityId)
    if (!entity) return []

    const entities = await this.loadEntities()

    // 计算相关度 (共同标签数量)
    const scored = entities
      .filter(e => e.id !== entityId)
      .map(e => {
        const commonTags = entity.tags?.filter(tag =>
          e.tags?.includes(tag)
        ).length || 0

        return { entity: e, score: commonTags }
      })
      .filter(item => item.score > 0)
      .sort((a, b) => b.score - a.score)

    return scored.slice(0, limit).map(item => item.entity)
  }
}
