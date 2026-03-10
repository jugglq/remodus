/**
 * Skill: 搜索实体
 *
 * 从 Markdown 文档中搜索匹配的实体
 * 支持语义搜索、标签过滤、地理位置过滤
 */

import fs from 'fs/promises'
import path from 'path'
import matter from 'gray-matter'

const ENTITIES_DIR = path.join(process.cwd(), '../data/entities')

/**
 * 递归读取所有 Markdown 文件
 */
async function loadAllEntities() {
  const entities = []

  async function walk(dir) {
    const files = await fs.readdir(dir, { withFileTypes: true })

    for (const file of files) {
      const fullPath = path.join(dir, file.name)

      if (file.isDirectory()) {
        await walk(fullPath)
      } else if (file.name.endsWith('.md')) {
        const content = await fs.readFile(fullPath, 'utf-8')
        const { data: frontmatter, content: markdown } = matter(content)

        entities.push({
          ...frontmatter,
          content: markdown,
          filePath: fullPath,
        })
      }
    }
  }

  await walk(ENTITIES_DIR)
  return entities
}

/**
 * 搜索实体
 */
export async function searchEntities(query, options = {}) {
  const {
    type,        // 实体类型过滤
    location,    // 地理位置过滤
    tags,        // 标签过滤
    limit = 20,  // 返回数量
  } = options

  // 加载所有实体
  let entities = await loadAllEntities()

  // 类型过滤
  if (type) {
    entities = entities.filter(e => e.type === type)
  }

  // 地理位置过滤
  if (location) {
    entities = entities.filter(e =>
      e.location?.includes(location)
    )
  }

  // 标签过滤
  if (tags && tags.length > 0) {
    entities = entities.filter(e =>
      tags.some(tag => e.tags?.includes(tag))
    )
  }

  // 文本搜索 (简单的关键词匹配)
  if (query) {
    const queryLower = query.toLowerCase()
    entities = entities.filter(e => {
      const searchText = `
        ${e.name}
        ${e.location}
        ${e.tags?.join(' ')}
        ${e.content}
      `.toLowerCase()

      return searchText.includes(queryLower)
    })
  }

  // 限制返回数量
  return entities.slice(0, limit)
}

/**
 * 根据 ID 获取实体
 */
export async function getEntityById(id) {
  const entities = await loadAllEntities()
  return entities.find(e => e.id === id)
}

/**
 * 根据标签获取相关实体
 */
export async function getRelatedEntities(entityId, limit = 5) {
  const entity = await getEntityById(entityId)
  if (!entity) return []

  const entities = await loadAllEntities()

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
