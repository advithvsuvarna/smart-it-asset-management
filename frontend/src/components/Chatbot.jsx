import { useState, useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate } from 'react-router-dom'
import { MessageCircle, X, Send, Minimize2, Bot, User, Loader2, Trash2, Sparkles } from 'lucide-react'
import axios from 'axios'

// ─── Navigation intent detection ─────────────────────────────────────────────
const NAV_INTENTS = [
  // ── Add asset (most specific — checked first) ──────────────────────────────
  {
    test: (m) => (m.includes('add') || m.includes('create') || m.includes('how to')) && m.includes('asset'),
    path: '/my-assets',
    label: 'My Assets',
    guide: `✅ Redirecting to My Assets...\n\n📌 **Steps to add an asset:**\n1. Click the **"Add My Asset"** button\n2. Enter **Asset Name** (e.g., ASUS Laptop)\n3. Select **Asset Type** (IT / Non-IT)\n4. Enter **Category** (Laptop, Desktop, etc.)\n5. Add **IP Address** (optional)\n6. Enter **Location**\n7. Select **Purchase Date**\n8. Click **"Add Asset"**\n\n🎯 Your asset will be successfully created.`,
    scrollTo: '#add-asset-btn',
  },
  // ── Add license ────────────────────────────────────────────────────────────
  {
    test: (m) => (m.includes('add') || m.includes('create') || m.includes('how to')) && m.includes('license'),
    path: '/my-licenses',
    label: 'My Licenses',
    guide: `✅ Redirecting to My Licenses...\n\n📌 **Steps to add a license:**\n1. Click the **"Add My License"** button\n2. Enter **Software Name**\n3. Enter **License Key**\n4. Set **Expiry Date**\n5. Click **"Add License"**\n\n🎯 Your license will be successfully created.`,
    scrollTo: '#add-license-btn',
  },
  // ── Generic navigation ─────────────────────────────────────────────────────
  { test: (m) => m.includes('dashboard'),                          path: '/',                    label: 'Dashboard'     },
  { test: (m) => m.includes('asset'),                              path: '/my-assets',           label: 'My Assets'     },
  { test: (m) => m.includes('license'),                            path: '/my-licenses',         label: 'My Licenses'   },
  { test: (m) => m.includes('ticket'),                             path: '/tickets',             label: 'Tickets'       },
  { test: (m) => m.includes('vendor'),                             path: '/vendors',             label: 'Vendors'       },
  { test: (m) => m.includes('software'),                           path: '/software',            label: 'Software'      },
  { test: (m) => m.includes('report'),                             path: '/reports',             label: 'Reports'       },
  { test: (m) => m.includes('notification') || m.includes('email'),path: '/email-notifications', label: 'Notifications' },
]

function detectNavIntent(msg) {
  const lower = msg.toLowerCase()
  return NAV_INTENTS.find(({ test }) => test(lower)) || null
}

const QUICK_ACTIONS = [
  { label: '📦 My Assets',    message: 'Show my assets' },
  { label: '🔑 My Licenses',  message: 'Show my licenses' },
  { label: '⚠️ Expiry Alerts', message: 'Show expiry alerts' },
  { label: '📊 Summary',      message: 'My summary' },
]

const WELCOME = {
  id: 'welcome',
  role: 'bot',
  text: "Hi! I'm your **Smart IT Assistant** powered by Google Gemini ✨\n\nI can help with:\n• Your assets, licenses & tickets\n• IT best practices & advice\n• Any general IT question\n\nWhat would you like to know?",
  time: new Date(),
  intent: null
}

const MAX_CHARS = 500

// ─── Render Gemini markdown-lite (bold, code, bullets) ───────────────────────
function RenderMessage({ text }) {
  const lines = text.split('\n')
  return (
    <div className="space-y-0.5">
      {lines.map((line, i) => {
        // Render inline bold (**text**) and inline code (`text`)
        const renderInline = (str) => {
          const parts = str.split(/(\*\*[^*]+\*\*|`[^`]+`)/g)
          return parts.map((part, j) => {
            if (part.startsWith('**') && part.endsWith('**'))
              return <strong key={j} className="font-semibold">{part.slice(2, -2)}</strong>
            if (part.startsWith('`') && part.endsWith('`'))
              return <code key={j} className="px-1 py-0.5 bg-gray-100 dark:bg-gray-700 rounded text-xs font-mono">{part.slice(1, -1)}</code>
            return <span key={j}>{part}</span>
          })
        }

        if (!line.trim()) return <div key={i} className="h-1" />
        return <div key={i} className="leading-relaxed">{renderInline(line)}</div>
      })}
    </div>
  )
}

export default function Chatbot() {
  const navigate = useNavigate()
  const [open, setOpen]           = useState(false)
  const [minimized, setMinimized] = useState(false)
  const [messages, setMessages]   = useState([WELCOME])
  const [input, setInput]         = useState('')
  const [loading, setLoading]     = useState(false)
  const [unread, setUnread]       = useState(0)
  const messagesEndRef = useRef(null)
  const inputRef       = useRef(null)
  const messagesRef    = useRef([WELCOME])   // mirror of messages for sync reads
  const pendingRef     = useRef(false)       // guard against double-fire

  // Keep ref in sync with state
  const addMessage = (msg) => {
    messagesRef.current = [...messagesRef.current, msg]
    setMessages([...messagesRef.current])
  }

  useEffect(() => {
    if (open) { setUnread(0); setMinimized(false); setTimeout(() => inputRef.current?.focus(), 120) }
  }, [open])

  useEffect(() => {
    if (open && !minimized) messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, open, minimized])

  const sendMessage = (text) => {
    const msg = (text || input).trim()
    if (!msg || loading || pendingRef.current) return

    pendingRef.current = true
    setInput('')

    const userMsg = { id: Date.now(), role: 'user', text: msg, time: new Date() }
    addMessage(userMsg)

    // ── Intent detection BEFORE API call ──────────────────────────────
    const intent = detectNavIntent(msg)
    if (intent) {
      navigate(intent.path)
      addMessage({
        id: Date.now() + 1,
        role: 'bot',
        text: intent.guide || `✅ Redirecting to **${intent.label}**...`,
        time: new Date(),
        intent: 'nav'
      })
      if (intent.scrollTo) {
        setTimeout(() => {
          document.querySelector(intent.scrollTo)?.scrollIntoView({ behavior: 'smooth' })
        }, 600)
      }
      pendingRef.current = false
      return
    }

    // Snapshot history synchronously from ref (not state) — no updater needed
    const history = messagesRef.current
      .filter(m => m.id !== 'welcome')
      .map(m => ({ role: m.role, text: m.text }))

    fireRequest(msg, history)
  }

  const fireRequest = async (msg, history) => {
    setLoading(true)
    try {
      const token = localStorage.getItem('token')
      const { data } = await axios.post('/api/chatbot', { message: msg, history }, {
        headers: { Authorization: `Bearer ${token}` }
      })
      const botMsg = { id: Date.now() + 1, role: 'bot', text: data.reply, time: new Date(), intent: data.intent }
      addMessage(botMsg)
      if (!open || minimized) setUnread(n => n + 1)
    } catch {
      addMessage({
        id: Date.now() + 1, role: 'bot', error: true, time: new Date(),
        text: "Sorry, something went wrong. Please try again."
      })
    } finally {
      setLoading(false)
      pendingRef.current = false
    }
  }

  const clearChat = () => {
    const fresh = [{ ...WELCOME, time: new Date() }]
    messagesRef.current = fresh
    setMessages(fresh)
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage() }
  }

  const formatTime = (d) => new Date(d).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })

  return createPortal(
    <div className="fixed bottom-5 right-5 z-[9998] flex flex-col items-end gap-3">

      {/* ── Chat Window ─────────────────────────────────────────────────── */}
      {open && (
        <div
          className={`flex flex-col bg-white dark:bg-gray-900 rounded-2xl shadow-2xl border border-gray-200 dark:border-gray-700 overflow-hidden transition-all duration-300 ${
            minimized ? 'h-14 w-80' : 'w-80 h-[500px]'
          }`}
          style={{ animation: 'chatSlideIn 0.22s ease-out' }}
        >
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 bg-gradient-to-r from-primary-600 to-primary-700 text-white flex-shrink-0">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-white/20 rounded-full flex items-center justify-center">
                <Bot size={16} />
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <p className="font-semibold text-sm leading-none">Smart Assistant</p>
                  <span className="flex items-center gap-0.5 text-xs bg-white/20 px-1.5 py-0.5 rounded-full">
                    <Sparkles size={10} />Gemini
                  </span>
                </div>
                <div className="flex items-center gap-1 mt-0.5">
                  <div className="w-1.5 h-1.5 bg-green-400 rounded-full animate-pulse" />
                  <span className="text-xs text-primary-100">Online</span>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button onClick={clearChat} className="p-1.5 hover:bg-white/20 rounded-lg transition-colors" title="Clear chat">
                <Trash2 size={13} />
              </button>
              <button onClick={() => setMinimized(m => !m)} className="p-1.5 hover:bg-white/20 rounded-lg transition-colors" title="Minimize">
                <Minimize2 size={13} />
              </button>
              <button onClick={() => setOpen(false)} className="p-1.5 hover:bg-white/20 rounded-lg transition-colors" title="Close">
                <X size={13} />
              </button>
            </div>
          </div>

          {!minimized && (
            <>
              {/* Messages */}
              <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-gray-50 dark:bg-gray-900/50" style={{ scrollbarWidth: 'thin' }}>
                {messages.map((msg) => (
                  <div key={msg.id} className={`flex items-end gap-2 ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}>
                    {/* Avatar */}
                    <div className={`w-6 h-6 rounded-full flex-shrink-0 flex items-center justify-center ${
                      msg.role === 'bot'
                        ? 'bg-gradient-to-br from-primary-500 to-primary-700'
                        : 'bg-gradient-to-br from-gray-500 to-gray-700'
                    }`}>
                      {msg.role === 'bot'
                        ? <Bot size={12} className="text-white" />
                        : <User size={12} className="text-white" />}
                    </div>

                    {/* Bubble */}
                    <div className={`max-w-[80%] flex flex-col gap-1 ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
                      <div className={`px-3 py-2.5 rounded-2xl text-sm ${
                        msg.role === 'user'
                          ? 'bg-gradient-to-br from-primary-600 to-primary-700 text-white rounded-br-sm'
                          : msg.error
                          ? 'bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-800 rounded-bl-sm'
                          : 'bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-200 shadow-sm border border-gray-100 dark:border-gray-700 rounded-bl-sm'
                      }`}>
                        {msg.role === 'user'
                          ? <span>{msg.text}</span>
                          : <RenderMessage text={msg.text} />
                        }
                      </div>
                      <div className="flex items-center gap-1.5 px-1">
                        <span className="text-xs text-gray-400">{formatTime(msg.time)}</span>
                        {msg.intent === 'ai' && (
                          <span className="flex items-center gap-0.5 text-xs px-1.5 py-0.5 bg-purple-100 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400 rounded-full font-medium">
                            <Sparkles size={9} />AI
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                ))}

                {/* Typing indicator */}
                {loading && (
                  <div className="flex items-end gap-2">
                    <div className="w-6 h-6 rounded-full bg-gradient-to-br from-primary-500 to-primary-700 flex items-center justify-center">
                      <Bot size={12} className="text-white" />
                    </div>
                    <div className="bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 rounded-2xl rounded-bl-sm px-4 py-3 shadow-sm">
                      <div className="flex gap-1 items-center h-4">
                        {[0, 150, 300].map(delay => (
                          <div key={delay} className="w-2 h-2 bg-primary-400 rounded-full animate-bounce" style={{ animationDelay: `${delay}ms` }} />
                        ))}
                      </div>
                    </div>
                  </div>
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Quick Actions */}
              <div className="px-3 pt-2 pb-1.5 flex gap-1.5 flex-wrap border-t border-gray-100 dark:border-gray-800 bg-white dark:bg-gray-900">
                {QUICK_ACTIONS.map((a) => (
                  <button
                    key={a.label}
                    onClick={() => sendMessage(a.message)}
                    disabled={loading}
                    className="text-xs px-2.5 py-1 rounded-full bg-primary-50 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300 border border-primary-200 dark:border-primary-800 hover:bg-primary-100 dark:hover:bg-primary-900/50 transition-colors disabled:opacity-40 whitespace-nowrap"
                  >
                    {a.label}
                  </button>
                ))}
              </div>

              {/* Input */}
              <div className="px-3 pb-3 pt-1.5 bg-white dark:bg-gray-900">
                <div className="flex gap-2 items-end">
                  <div className="flex-1 relative">
                    <textarea
                      ref={inputRef}
                      value={input}
                      onChange={(e) => setInput(e.target.value.slice(0, MAX_CHARS))}
                      onKeyDown={handleKeyDown}
                      placeholder="Ask me anything..."
                      rows={1}
                      disabled={loading}
                      className="w-full resize-none px-3 py-2 pr-10 text-sm bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none transition-all disabled:opacity-50 max-h-24"
                      style={{ lineHeight: '1.5' }}
                    />
                    {input.length > MAX_CHARS * 0.8 && (
                      <span className={`absolute bottom-2 right-2 text-xs ${input.length >= MAX_CHARS ? 'text-red-500' : 'text-gray-400'}`}>
                        {MAX_CHARS - input.length}
                      </span>
                    )}
                  </div>
                  <button
                    onClick={() => sendMessage()}
                    disabled={!input.trim() || loading}
                    className="p-2.5 bg-gradient-to-br from-primary-600 to-primary-700 text-white rounded-xl hover:shadow-lg hover:scale-105 transition-all disabled:opacity-40 disabled:scale-100 disabled:shadow-none flex-shrink-0"
                  >
                    {loading ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
                  </button>
                </div>
                <p className="text-xs text-gray-400 mt-1.5 text-center">Powered by Google Gemini</p>
              </div>
            </>
          )}
        </div>
      )}

      {/* ── Floating Button ──────────────────────────────────────────────── */}
      <button
        onClick={() => setOpen(o => !o)}
        className="w-14 h-14 bg-gradient-to-br from-primary-600 to-primary-700 text-white rounded-full shadow-2xl hover:shadow-primary-500/40 hover:scale-110 transition-all duration-300 flex items-center justify-center relative"
        title="Smart Assistant"
      >
        {open ? <X size={22} /> : <MessageCircle size={22} />}
        {!open && unread > 0 && (
          <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white text-xs rounded-full flex items-center justify-center font-bold animate-pulse shadow-lg">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>

      <style>{`
        @keyframes chatSlideIn {
          from { opacity: 0; transform: translateY(14px) scale(0.96); }
          to   { opacity: 1; transform: translateY(0) scale(1); }
        }
      `}</style>
    </div>,
    document.body
  )
}
