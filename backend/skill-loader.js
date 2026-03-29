import fs from 'fs/promises'
import path from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

/**
 * Skill 加载器
 *
 * 负责扫描、加载和管理所有数据 Skill
 */
export class SkillLoader {
  constructor(skillsDir) {
    this.skillsDir = skillsDir || path.join(__dirname, '../data/skills')
    this.skills = new Map()
  }

  /**
   * 扫描并加载所有 Skill
   */
  async loadAll() {
    try {
      const dirs = await fs.readdir(this.skillsDir, { withFileTypes: true })

      for (const dir of dirs) {
        if (!dir.isDirectory()) continue

        const skillDir = path.join(this.skillsDir, dir.name)
        await this.loadSkill(skillDir)
      }

      console.log(`✓ Loaded ${this.skills.size} skills`)
    } catch (error) {
      console.error('Failed to load skills:', error)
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
      const metadataContent = await fs.readFile(metadataPath, 'utf-8')
      const metadata = JSON.parse(metadataContent)

      // 动态导入 Skill 类
      const indexPath = path.resolve(skillDir, 'index.js')
      const fileUrl = new URL(`file:///${indexPath.replace(/\\/g, '/')}`)
      const module = await import(fileUrl.href)
      const SkillClass = module.default

      // 实例化 Skill
      const skill = new SkillClass(skillDir)

      // 注册 Skill
      this.skills.set(metadata.id, {
        metadata,
        instance: skill,
      })

      console.log(`  ✓ ${metadata.id} (${metadata.name})`)
    } catch (error) {
      console.error(`  ✗ Failed to load skill: ${path.basename(skillDir)}`, error.message)
    }
  }

  /**
   * 获取 Skill
   */
  getSkill(skillId) {
    const skill = this.skills.get(skillId)
    return skill ? skill.instance : null
  }

  /**
   * 获取 Skill 元数据
   */
  getMetadata(skillId) {
    const skill = this.skills.get(skillId)
    return skill ? skill.metadata : null
  }

  /**
   * 列出所有 Skill
   */
  listSkills() {
    return Array.from(this.skills.values()).map(({ metadata }) => metadata)
  }

  /**
   * 搜索 Skill (根据标签、地区等)
   */
  findSkills(criteria) {
    const results = []

    for (const [id, { metadata, instance }] of this.skills) {
      let match = true

      // 按标签搜索
      if (criteria.tags) {
        match = criteria.tags.some(tag =>
          metadata.tags?.includes(tag)
        )
      }

      // 按地区搜索
      if (criteria.region && match) {
        match = metadata.region === criteria.region
      }

      // 按类别搜索
      if (criteria.category && match) {
        match = metadata.category === criteria.category
      }

      if (match) {
        results.push({ id, metadata, instance })
      }
    }

    return results
  }

  /**
   * 根据用户查询自动选择 Skill
   */
  async autoSelectSkill(userQuery) {
    // 简单的关键词匹配 (V1 可以用 LLM 改进)
    const queryLower = userQuery.toLowerCase()

    // 地区关键词
    const regionMap = {
      '北京': 'beijing',
      '上海': 'shanghai',
      '广州': 'guangzhou',
      '曼谷': 'bangkok',
    }

    // 类别关键词
    const categoryMap = {
      '景点': 'attractions',
      '餐厅': 'restaurants',
      '酒店': 'hotels',
    }

    // 提取地区和类别
    let region = null
    let category = null

    for (const [keyword, value] of Object.entries(regionMap)) {
      if (queryLower.includes(keyword)) {
        region = value
        break
      }
    }

    for (const [keyword, value] of Object.entries(categoryMap)) {
      if (queryLower.includes(keyword)) {
        category = value
        break
      }
    }

    // 默认类别
    if (!category) {
      category = 'attractions'
    }

    // 搜索匹配的 Skill
    const skills = this.findSkills({ region, category })

    return skills.length > 0 ? skills[0] : null
  }
}

// 导出单例
export const skillLoader = new SkillLoader()
