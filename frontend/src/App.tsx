import { useState, useRef, useEffect } from 'react'
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet'
import 'leaflet/dist/leaflet.css'
import L from 'leaflet'

// Fix default marker icon issue in Leaflet
delete (L.Icon.Default.prototype as any)._getIconUrl
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
})

// Auto-fit map bounds to markers
function MapBounds({ entities }: { entities: Entity[] }) {
  const map = useMap()

  useEffect(() => {
    if (entities.length === 0) return
    const bounds = L.latLngBounds(entities.map(e => [e.lat!, e.lng!]))
    map.fitBounds(bounds, { padding: [50, 50], maxZoom: 15 })
  }, [entities, map])

  return null
}

type Evidence = { url: string; title: string; cited_text?: string }
type Entity = { id?: string; name: string; type: string; description?: string; date?: string; location?: string; lat?: number; lng?: number; image_url?: string }

type ItineraryItem = { time?: string; entity_id?: string; note?: string; title?: string; description?: string }
type ItineraryDay = { day?: number; date?: string; title?: string; description?: string; items?: ItineraryItem[] }

type ResultData = {
  summary?: string
  entities?: Entity[]
  evidences?: Evidence[]
  itinerary?: ItineraryDay[]
  [key: string]: unknown
}

type Event =
  | { type: 'text'; content: string }
  | { type: 'progress'; content: string }
  | { type: 'tool_call'; name: string; args: Record<string, unknown> }
  | { type: 'tool_result'; name: string; result: string }
  | { type: 'result'; data: ResultData }

type Message =
  | { role: 'user'; content: string }
  | { role: 'assistant'; events: Event[] }

// ── Timeline View ──────────────────────────────────────────────────────────────
function TimelineView({ data, entities }: { data: ResultData; entities?: Entity[] }) {
  const entityMap: Record<string, Entity> = {}
  for (const e of entities ?? []) entityMap[e.name] = e

  if (!data.itinerary?.length) {
    // fallback: entities with a date field
    const dated = (data.entities ?? []).filter(e => e.date)
    if (!dated.length) return <p className="text-zinc-500 text-sm">没有时间轴数据</p>
    return (
      <ol className="relative border-l border-zinc-700 ml-3 space-y-6">
        {dated.map((e, i) => (
          <li key={i} className="ml-6">
            <span className="absolute -left-2.5 w-5 h-5 rounded-full bg-zinc-700 border-2 border-zinc-500 flex items-center justify-center">
              <span className="w-1.5 h-1.5 rounded-full bg-zinc-300" />
            </span>
            <time className="text-xs text-zinc-500 font-mono">{e.date}</time>
            <p className="text-sm font-medium text-zinc-100 mt-0.5">{e.name}</p>
            {e.description && <p className="text-xs text-zinc-400 mt-1 leading-relaxed">{e.description}</p>}
          </li>
        ))}
      </ol>
    )
  }

  return (
    <div className="space-y-6">
      {data.itinerary.map((day, di) => (
        <div key={di}>
          {/* day header */}
          <div className="flex items-center gap-2 mb-3">
            <span className="bg-zinc-700 text-zinc-200 text-xs font-bold px-2 py-0.5 rounded">
              {day.date ?? `Day ${day.day ?? di + 1}`}
            </span>
            {day.title && <span className="text-sm text-zinc-300">{day.title}</span>}
          </div>

          {/* items */}
          {day.items?.length ? (
            <ol className="relative border-l border-zinc-700 ml-3 space-y-4">
              {day.items.map((item, ii) => {
                // resolve entity name from entities list if possible
                const entityName = item.entity_id
                  ? (data.entities ?? []).find(e =>
                      e.name.toLowerCase().replace(/\s+/g, '-') === item.entity_id ||
                      e.name === item.entity_id
                    )?.name ?? item.entity_id
                  : item.title

                return (
                  <li key={ii} className="ml-6">
                    <span className="absolute -left-1.5 w-3 h-3 rounded-full bg-zinc-600 border border-zinc-500" />
                    {item.time && (
                      <time className="text-xs text-zinc-500 font-mono">{item.time}</time>
                    )}
                    {entityName && (
                      <p className="text-sm font-medium text-zinc-100 mt-0.5">{entityName}</p>
                    )}
                    {item.note && (
                      <p className="text-xs text-zinc-400 mt-1 leading-relaxed">{item.note}</p>
                    )}
                    {item.description && (
                      <p className="text-xs text-zinc-400 mt-1 leading-relaxed">{item.description}</p>
                    )}
                  </li>
                )
              })}
            </ol>
          ) : day.description ? (
            <p className="text-xs text-zinc-400 ml-3">{day.description}</p>
          ) : null}
        </div>
      ))}
    </div>
  )
}

// ── Map / Entity View ──────────────────────────────────────────────────────────
function EntityMapView({ data, selectedIds, onToggle }: {
  data: ResultData
  selectedIds: Set<string>
  onToggle: (id: string) => void
}) {
  const entities = data.entities ?? []
  if (!entities.length) {
    return <p className="text-zinc-500 text-sm">没有实体数据</p>
  }

  // group by type
  const groups: Record<string, Entity[]> = {}
  for (const e of entities) {
    const key = e.type ?? '其他'
    ;(groups[key] ??= []).push(e)
  }

  const typeColors: Record<string, string> = {
    person: 'bg-blue-900 border-blue-700 text-blue-200',
    organization: 'bg-purple-900 border-purple-700 text-purple-200',
    location: 'bg-emerald-900 border-emerald-700 text-emerald-200',
    event: 'bg-amber-900 border-amber-700 text-amber-200',
  }

  return (
    <div className="space-y-4">
      {Object.entries(groups).map(([type, items]) => (
        <div key={type}>
          <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-2">{type}</h4>
          <div className="grid grid-cols-2 gap-2">
            {items.map((e, i) => {
              const cls = typeColors[type.toLowerCase()] ?? 'bg-zinc-800 border-zinc-700 text-zinc-200'
              const entityId = e.id || e.name
              const isSelected = selectedIds.has(entityId)
              return (
                <div
                  key={i}
                  className={`border rounded-lg overflow-hidden ${cls} ${isSelected ? 'ring-2 ring-blue-400' : ''} cursor-pointer`}
                  onClick={() => onToggle(entityId)}
                >
                  {e.image_url && (
                    <img
                      src={e.image_url}
                      alt={e.name}
                      className="w-full h-32 object-cover"
                      onError={(ev) => { (ev.target as HTMLImageElement).style.display = 'none' }}
                    />
                  )}
                  <div className="px-3 py-2 text-xs">
                    <div className="flex items-start gap-2">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => onToggle(entityId)}
                        className="mt-0.5 cursor-pointer"
                        onClick={(e) => e.stopPropagation()}
                      />
                      <div className="flex-1">
                        <p className="font-semibold">{e.name}</p>
                        {e.location && <p className="opacity-70 mt-0.5">📍 {e.location}</p>}
                        {e.description && <p className="opacity-60 mt-1 leading-relaxed line-clamp-2">{e.description}</p>}
                      </div>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      ))}
    </div>
  )
}

// ── Leaflet Map View ──────────────────────────────────────────────────────────
function LeafletMapView({ data }: { data: ResultData }) {
  const entities = (data.entities ?? []).filter(e => e.lat != null && e.lng != null)

  if (!entities.length) {
    return <p className="text-zinc-500 text-sm">实体数据中没有坐标信息（lat/lng）</p>
  }

  const center: [number, number] = [entities[0].lat!, entities[0].lng!]

  return (
    <div className="w-full h-72 rounded-lg overflow-hidden">
      <MapContainer center={center} zoom={13} style={{ height: '100%', width: '100%' }}>
        <TileLayer
          attribution='&copy; 高德地图'
          url="https://webrd0{s}.is.autonavi.com/appmaptile?lang=zh_cn&size=1&scale=1&style=8&x={x}&y={y}&z={z}"
          subdomains={['1', '2', '3', '4']}
        />
        <MapBounds entities={entities} />
        {entities.map((e, i) => (
          <Marker key={i} position={[e.lat!, e.lng!]}>
            <Popup>
              <div className="text-xs">
                <div className="font-semibold">{e.name}</div>
                {e.description && <div className="text-zinc-600 mt-1">{e.description}</div>}
                {e.location && <div className="text-zinc-500 mt-1">📍 {e.location}</div>}
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  )
}

// ── Evidences Table ────────────────────────────────────────────────────────────
function EvidencesTable({ evidences }: { evidences: Evidence[] }) {
  if (!evidences.length) return null
  return (
    <div className="mt-4">
      <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-2">来源</h4>
      <div className="overflow-x-auto rounded-lg border border-zinc-700">
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-zinc-700 bg-zinc-900">
              <th className="text-left px-3 py-2 text-zinc-400 font-medium w-1/3">标题</th>
              <th className="text-left px-3 py-2 text-zinc-400 font-medium w-1/4">来源</th>
              <th className="text-left px-3 py-2 text-zinc-400 font-medium">摘要</th>
            </tr>
          </thead>
          <tbody>
            {evidences.map((ev, i) => (
              <tr key={i} className="border-b border-zinc-800 last:border-0 hover:bg-zinc-900/50">
                <td className="px-3 py-2 text-zinc-200 font-medium">{ev.title}</td>
                <td className="px-3 py-2">
                  <a
                    href={ev.url}
                    target="_blank"
                    rel="noreferrer"
                    className="text-blue-400 hover:underline truncate block max-w-[160px]"
                  >
                    {new URL(ev.url).hostname}
                  </a>
                </td>
                <td className="px-3 py-2 text-zinc-400 leading-relaxed">{ev.cited_text}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

// ── Result Card ────────────────────────────────────────────────────────────────
function ResultCard({ data, selectedIds, onToggle, onCreateItinerary }: {
  data: ResultData
  selectedIds: Set<string>
  onToggle: (id: string) => void
  onCreateItinerary: () => void
}) {
  const [tab, setTab] = useState<'timeline' | 'map' | 'amap'>('timeline')
  const hasItinerary = !!data.itinerary?.length

  return (
    <div className="bg-zinc-900 border border-zinc-700 rounded-xl overflow-hidden">
      {data.summary && (
        <div className="px-4 py-3 border-b border-zinc-800 text-sm text-zinc-200 leading-relaxed">
          {data.summary}
        </div>
      )}

      {/* tabs */}
      <div className="flex border-b border-zinc-800">
        {([['timeline', '⏱ 时间轴'], ['map', '🗺 实体图'], ['amap', '📍 地图']] as const).map(([t, label]) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-4 py-2 text-xs font-medium transition-colors ${
              tab === t
                ? 'text-zinc-100 border-b-2 border-zinc-100'
                : 'text-zinc-500 hover:text-zinc-300'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="px-4 py-4">
        {tab === 'timeline' && <TimelineView data={data} entities={data.entities} />}
        {tab === 'map' && <EntityMapView data={data} selectedIds={selectedIds} onToggle={onToggle} />}
        {tab === 'amap' && <LeafletMapView data={data} />}
        <EvidencesTable evidences={data.evidences ?? []} />
      </div>

      {/* Generate Itinerary Button */}
      {!hasItinerary && (data.entities?.length ?? 0) > 0 && (
        <div className="px-4 pb-4">
          <button
            onClick={onCreateItinerary}
            disabled={selectedIds.size === 0}
            className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-zinc-700 disabled:text-zinc-500 text-white rounded-lg px-4 py-2 text-sm font-medium transition-colors"
          >
            生成行程 ({selectedIds.size} 个已选)
          </button>
        </div>
      )}
    </div>
  )
}

// ── Main App ───────────────────────────────────────────────────────────────────
export default function App() {
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  // Extract latest result data
  const latestResult = messages
    .slice()
    .reverse()
    .find(m => m.role === 'assistant')
    ?.events.find(e => e.type === 'result')?.data

  function toggleEntity(id: string) {
    setSelectedIds(prev => {
      const next = new Set(prev)
      if (next.has(id)) {
        next.delete(id)
      } else {
        next.add(id)
      }
      return next
    })
  }

  async function createItinerary() {
    if (selectedIds.size === 0) return
    const entityIds = Array.from(selectedIds)
    setLoading(true)

    const userMsg = `请为以下实体生成行程：${entityIds.join(', ')}`
    setMessages(prev => [...prev, { role: 'user', content: userMsg }])

    const assistantIndex = messages.length + 1
    setMessages(prev => [...prev, { role: 'assistant', events: [] }])

    try {
      const res = await fetch('http://localhost:3000/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: userMsg, selected_entity_ids: entityIds }),
      })

      const reader = res.body!.getReader()
      const decoder = new TextDecoder()
      let buf = ''

      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        buf += decoder.decode(value, { stream: true })
        const lines = buf.split('\n')
        buf = lines.pop()!
        for (const line of lines) {
          if (!line.trim()) continue
          const event: Event = JSON.parse(line)
          setMessages(prev => {
            const next = [...prev]
            const msg = next[assistantIndex] as { role: 'assistant'; events: Event[] }
            next[assistantIndex] = { ...msg, events: [...msg.events, event] }
            return next
          })
        }
      }
    } catch (e) {
      setMessages(prev => {
        const next = [...prev]
        const msg = next[assistantIndex] as { role: 'assistant'; events: Event[] }
        next[assistantIndex] = {
          ...msg,
          events: [...msg.events, { type: 'text', content: `Error: ${(e as Error).message}` }],
        }
        return next
      })
    } finally {
      setLoading(false)
    }
  }

  async function send() {
    const text = input.trim()
    if (!text || loading) return
    setInput('')
    setLoading(true)

    setMessages(prev => [...prev, { role: 'user', content: text }])

    const assistantIndex = messages.length + 1
    setMessages(prev => [...prev, { role: 'assistant', events: [] }])

    try {
      const res = await fetch('http://localhost:3000/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: text }),
      })

      const reader = res.body!.getReader()
      const decoder = new TextDecoder()
      let buf = ''

      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        buf += decoder.decode(value, { stream: true })
        const lines = buf.split('\n')
        buf = lines.pop()!
        for (const line of lines) {
          if (!line.trim()) continue
          const event: Event = JSON.parse(line)
          setMessages(prev => {
            const next = [...prev]
            const msg = next[assistantIndex] as { role: 'assistant'; events: Event[] }
            next[assistantIndex] = { ...msg, events: [...msg.events, event] }
            return next
          })
        }
      }
    } catch (e) {
      setMessages(prev => {
        const next = [...prev]
        const msg = next[assistantIndex] as { role: 'assistant'; events: Event[] }
        next[assistantIndex] = {
          ...msg,
          events: [...msg.events, { type: 'text', content: `Error: ${(e as Error).message}` }],
        }
        return next
      })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex h-screen bg-zinc-950 text-zinc-100">
      {/* Left: Chat */}
      <div className="flex flex-col w-1/2 border-r border-zinc-800">
        <div className="flex-1 overflow-y-auto px-4 py-6 space-y-6">
          {messages.length === 0 && (
            <p className="text-center text-zinc-500 mt-20 text-sm">发条消息开始对话</p>
          )}
          {messages.map((msg, i) => (
            <div key={i}>
              {msg.role === 'user' ? (
                <div className="flex justify-end">
                  <div className="bg-zinc-800 rounded-2xl px-4 py-2 max-w-xl text-sm whitespace-pre-wrap">
                    {msg.content}
                  </div>
                </div>
              ) : (
                <div className="space-y-2 max-w-2xl">
                  {msg.events.map((ev, j) => {
                    if (ev.type === 'text') {
                      return (
                        <div key={j} className="text-sm whitespace-pre-wrap leading-relaxed">
                          {ev.content.trim()}
                        </div>
                      )
                    }
                    if (ev.type === 'progress') {
                      return (
                        <div key={j} className="flex items-center gap-2 text-xs text-zinc-500">
                          <span className="w-1 h-1 rounded-full bg-zinc-500 animate-pulse" />
                          {ev.content}
                        </div>
                      )
                    }
                    if (ev.type === 'result') {
                      return (
                        <div key={j} className="text-xs text-zinc-500">
                          ✓ 结果已生成，查看右侧面板
                        </div>
                      )
                    }
                    if (ev.type === 'tool_call') {
                      return (
                        <details key={j} className="bg-zinc-900 border border-zinc-700 rounded-lg text-xs">
                          <summary className="px-3 py-2 cursor-pointer text-zinc-400 select-none">
                            <span className="text-amber-400 font-mono">⚙ {ev.name}</span>
                            <span className="ml-2 text-zinc-500">
                              {JSON.stringify(ev.args).slice(0, 60)}…
                            </span>
                          </summary>
                          <pre className="px-3 pb-3 text-zinc-400 overflow-x-auto">
                            {JSON.stringify(ev.args, null, 2)}
                          </pre>
                        </details>
                      )
                    }
                    if (ev.type === 'tool_result') {
                      return (
                        <details key={j} className="bg-zinc-900 border border-zinc-700 rounded-lg text-xs">
                          <summary className="px-3 py-2 cursor-pointer text-zinc-400 select-none">
                            <span className="text-emerald-400 font-mono">✓ {ev.name} result</span>
                          </summary>
                          <pre className="px-3 pb-3 text-zinc-400 overflow-x-auto whitespace-pre-wrap">
                            {ev.result}
                          </pre>
                        </details>
                      )
                    }
                  })}
                  {loading && i === messages.length - 1 && msg.events.length === 0 && (
                    <span className="text-zinc-500 text-sm animate-pulse">thinking…</span>
                  )}
                </div>
              )}
            </div>
          ))}
          <div ref={bottomRef} />
        </div>

        <div className="border-t border-zinc-800 px-4 py-3 flex gap-2">
          <input
            className="flex-1 bg-zinc-900 border border-zinc-700 rounded-xl px-4 py-2 text-sm outline-none focus:border-zinc-500 placeholder:text-zinc-600"
            placeholder="输入消息…"
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && !e.shiftKey && send()}
            disabled={loading}
          />
          <button
            onClick={send}
            disabled={loading || !input.trim()}
            className="bg-zinc-100 text-zinc-900 rounded-xl px-4 py-2 text-sm font-medium disabled:opacity-40 hover:bg-white transition-colors"
          >
            发送
          </button>
        </div>
      </div>

      {/* Right: Result */}
      <div className="flex-1 overflow-y-auto p-6">
        {latestResult ? (
          <ResultCard
            data={latestResult}
            selectedIds={selectedIds}
            onToggle={toggleEntity}
            onCreateItinerary={createItinerary}
          />
        ) : (
          <div className="flex items-center justify-center h-full text-zinc-500 text-sm">
            结果将显示在这里
          </div>
        )}
      </div>
    </div>
  )
}
