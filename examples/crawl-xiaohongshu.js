import XiaohongshuCrawlerSkill from './backend/skills/xiaohongshu-crawler.js'

/**
 * 示例: 使用小红书 MCP 采集景点数据
 */
async function example() {
  const crawler = new XiaohongshuCrawlerSkill()

  // 初始化 MCP 连接
  await crawler.init()

  // 采集玉渊潭公园的数据
  const result = await crawler.crawlAndGenerate(
    '玉渊潭公园 团建',
    './data/skills/beijing-attractions/entities/attractions/beijing',
    {
      id: 'yuyuantan-park',
      name: '玉渊潭公园',
      type: 'attraction',
      location: '北京市海淀区西三环中路10号',
      lat: 39.9204,
      lng: 116.3127,
    }
  )

  console.log('采集完成:', result.filepath)
}

// 批量采集
async function batchCrawl() {
  const crawler = new XiaohongshuCrawlerSkill()
  await crawler.init()

  const attractions = [
    {
      keyword: '玉渊潭公园 团建',
      id: 'yuyuantan-park',
      name: '玉渊潭公园',
      location: '北京市海淀区西三环中路10号',
      lat: 39.9204,
      lng: 116.3127,
    },
    {
      keyword: '北京植物园 赏花',
      id: 'beijing-botanical-garden',
      name: '北京植物园',
      location: '北京市海淀区香山路',
      lat: 40.0012,
      lng: 116.2074,
    },
    {
      keyword: '颐和园 游玩',
      id: 'summer-palace',
      name: '颐和园',
      location: '北京市海淀区新建宫门路19号',
      lat: 39.9999,
      lng: 116.2750,
    },
  ]

  for (const attr of attractions) {
    console.log(`\n正在采集: ${attr.name}`)
    try {
      await crawler.crawlAndGenerate(
        attr.keyword,
        './data/skills/beijing-attractions/entities/attractions/beijing',
        attr
      )
    } catch (error) {
      console.error(`采集失败: ${attr.name}`, error)
    }
  }

  console.log('\n✓ 批量采集完成')
}

// 运行示例
// example().catch(console.error)
batchCrawl().catch(console.error)
