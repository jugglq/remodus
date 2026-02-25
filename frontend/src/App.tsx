import { useState, useRef, useEffect } from 'react'

type Event =
  | { type: 'text'; content: string }
  | { type: 'tool_call'; name: string; args: Record<string, unknown> }
  | { type: 'tool_result'; name: string; result: string }

type Message =
  | { role: 'user'; content: string }
  | { role: 'assistant'; events: Event[] }

export default function App() {
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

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
    <div className="flex flex-col h-screen bg-zinc-950 text-zinc-100">
      {/* messages */}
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
                        {ev.content}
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

      {/* input */}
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
  )
}
