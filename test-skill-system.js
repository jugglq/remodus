import { SkillLoader } from './backend/skill-loader.js'

/**
 * 测试 Skill 加载系统
 */
async function testSkillSystem() {
  console.log('=== Testing Skill Loading System ===\n')

  // 1. 加载所有 Skill
  console.log('1. Loading all skills...')
  const loader = new SkillLoader('./data/skills')
  await loader.loadAll()
  console.log()

  // 2. 列出所有 Skill
  console.log('2. List all skills:')
  const skills = loader.listSkills()
  skills.forEach(skill => {
    console.log(`  - ${skill.id}: ${skill.description}`)
  })
  console.log()

  // 3. 获取特定 Skill
  console.log('3. Get beijing-attractions skill:')
  const beijingSkill = loader.getSkill('beijing-attractions')
  if (beijingSkill) {
    console.log('  ✓ Skill loaded successfully')

    // 4. 搜索实体
    console.log('\n4. Search for "赏花":')
    const results = await beijingSkill.search('赏花')
    console.log(`  Found ${results.length} entities:`)
    results.forEach(entity => {
      console.log(`    - ${entity.name} (${entity.location})`)
      console.log(`      Tags: ${entity.tags?.join(', ')}`)
    })
    console.log()

    // 5. 按标签过滤
    console.log('5. Filter by tags ["樱花"]:')
    const filtered = await beijingSkill.search('', { tags: ['樱花'] })
    console.log(`  Found ${filtered.length} entities:`)
    filtered.forEach(entity => {
      console.log(`    - ${entity.name}`)
    })
    console.log()

    // 6. 获取统计信息
    console.log('6. Get statistics:')
    const stats = await beijingSkill.getStats()
    console.log(`  Total entities: ${stats.totalEntities}`)
    console.log('  Tags:')
    Object.entries(stats.tags).forEach(([tag, count]) => {
      console.log(`    - ${tag}: ${count}`)
    })
    console.log()

    // 7. 获取单个实体
    console.log('7. Get entity by ID:')
    const entity = await beijingSkill.getById('yuyuantan-park')
    if (entity) {
      console.log(`  Name: ${entity.name}`)
      console.log(`  Location: ${entity.location}`)
      console.log(`  Coordinates: ${entity.lat}, ${entity.lng}`)
      console.log('  Attributes:')
      Object.entries(entity.attributes || {}).forEach(([key, value]) => {
        console.log(`    - ${key}: ${value}`)
      })
    }
    console.log()

    // 8. 获取相关实体
    console.log('8. Get related entities:')
    const related = await beijingSkill.getRelated('yuyuantan-park')
    console.log(`  Found ${related.length} related entities:`)
    related.forEach(e => {
      console.log(`    - ${e.name}`)
    })
  } else {
    console.log('  ✗ Skill not found')
  }

  console.log('\n=== Test Complete ===')
}

// 运行测试
testSkillSystem().catch(console.error)
