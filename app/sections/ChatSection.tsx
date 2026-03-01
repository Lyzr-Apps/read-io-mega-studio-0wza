'use client'

import React, { useState, useRef, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from '@/components/ui/sheet'
import { callAIAgent } from '@/lib/aiAgent'
import { FiSend, FiMessageSquare, FiChevronDown, FiChevronUp, FiLoader } from 'react-icons/fi'

const AGENT_ID = '69a3dd6697f8b8819ee0a9da'

export interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  sourcePassages?: string[]
  confidence?: string
  responseType?: string
  timestamp: Date
}

interface ChatSectionProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  bookTitle: string
  chapterTitle: string
  onQuestionAsked: () => void
}

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-1.5">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### ')) return <h4 key={i} className="font-semibold text-sm mt-2 mb-1 text-slate-200">{line.slice(4)}</h4>
        if (line.startsWith('## ')) return <h3 key={i} className="font-semibold text-base mt-2 mb-1 text-slate-200">{line.slice(3)}</h3>
        if (line.startsWith('# ')) return <h2 key={i} className="font-bold text-lg mt-3 mb-1 text-slate-100">{line.slice(2)}</h2>
        if (line.startsWith('- ') || line.startsWith('* ')) return <li key={i} className="ml-4 list-disc text-sm text-slate-300">{formatInline(line.slice(2))}</li>
        if (/^\d+\.\s/.test(line)) return <li key={i} className="ml-4 list-decimal text-sm text-slate-300">{formatInline(line.replace(/^\d+\.\s/, ''))}</li>
        if (!line.trim()) return <div key={i} className="h-1" />
        return <p key={i} className="text-sm text-slate-300">{formatInline(line)}</p>
      })}
    </div>
  )
}

function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) => i % 2 === 1 ? <strong key={i} className="font-semibold text-slate-100">{part}</strong> : part)
}

const SUGGESTIONS = [
  'Explain the main concept',
  'What are the key takeaways?',
  'Simplify this for me',
]

export default function ChatSection({ open, onOpenChange, bookTitle, chapterTitle, onQuestionAsked }: ChatSectionProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [expandedSources, setExpandedSources] = useState<Record<string, boolean>>({})
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [messages, loading])

  const handleSend = async (text?: string) => {
    const msg = text || input.trim()
    if (!msg || loading) return

    const userMessage: ChatMessage = {
      id: `msg-${Date.now()}`,
      role: 'user',
      content: msg,
      timestamp: new Date(),
    }
    setMessages(prev => [...prev, userMessage])
    setInput('')
    setLoading(true)
    onQuestionAsked()

    try {
      const contextMsg = `Regarding the book "${bookTitle}", ${chapterTitle}: ${msg}`
      const result = await callAIAgent(contextMsg, AGENT_ID)

      if (result.success) {
        const answer = result.response?.result?.answer ?? result.response?.message ?? 'I could not generate a response.'
        const sourcePassages = Array.isArray(result.response?.result?.source_passages) ? result.response.result.source_passages : []
        const confidence = result.response?.result?.confidence ?? 'medium'
        const responseType = result.response?.result?.response_type ?? 'qa'

        const assistantMessage: ChatMessage = {
          id: `msg-${Date.now()}-resp`,
          role: 'assistant',
          content: answer,
          sourcePassages,
          confidence,
          responseType,
          timestamp: new Date(),
        }
        setMessages(prev => [...prev, assistantMessage])
      } else {
        const errorMessage: ChatMessage = {
          id: `msg-${Date.now()}-err`,
          role: 'assistant',
          content: result.error ?? 'Something went wrong. Please try again.',
          timestamp: new Date(),
        }
        setMessages(prev => [...prev, errorMessage])
      }
    } catch {
      const errorMessage: ChatMessage = {
        id: `msg-${Date.now()}-err`,
        role: 'assistant',
        content: 'Network error. Please check your connection.',
        timestamp: new Date(),
      }
      setMessages(prev => [...prev, errorMessage])
    } finally {
      setLoading(false)
    }
  }

  const toggleSources = (msgId: string) => {
    setExpandedSources(prev => ({ ...prev, [msgId]: !prev[msgId] }))
  }

  const confidenceColor = (c?: string) => {
    if (c === 'high') return 'bg-green-900/50 text-green-400 border-green-700'
    if (c === 'low') return 'bg-red-900/50 text-red-400 border-red-700'
    return 'bg-amber-900/50 text-amber-400 border-amber-700'
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="bg-slate-950 border-slate-800 w-full sm:max-w-md p-0 flex flex-col">
        <SheetHeader className="p-4 border-b border-slate-800">
          <SheetTitle className="text-slate-100 flex items-center gap-2">
            <FiMessageSquare className="w-4 h-4 text-indigo-400" />
            Chat with Book
          </SheetTitle>
          <SheetDescription className="text-slate-500 text-xs truncate">
            {bookTitle} - {chapterTitle}
          </SheetDescription>
        </SheetHeader>

        {/* Messages */}
        <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-4">
          {messages.length === 0 && (
            <div className="flex flex-col items-center justify-center h-full text-center">
              <div className="w-12 h-12 rounded-full bg-slate-800 flex items-center justify-center mb-3">
                <FiMessageSquare className="w-6 h-6 text-slate-600" />
              </div>
              <p className="text-slate-500 text-sm mb-4">Ask anything about this book. The AI will reference the uploaded content.</p>
              <div className="flex flex-wrap gap-2 justify-center">
                {SUGGESTIONS.map((s) => (
                  <button key={s} onClick={() => handleSend(s)} className="text-xs px-3 py-1.5 rounded-full bg-slate-800 text-indigo-400 hover:bg-slate-700 transition-colors border border-slate-700">
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((msg) => (
            <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[85%] rounded-xl px-3.5 py-2.5 ${msg.role === 'user' ? 'bg-indigo-600 text-white' : 'bg-slate-800 text-slate-300'}`}>
                {msg.role === 'assistant' ? renderMarkdown(msg.content) : <p className="text-sm">{msg.content}</p>}

                {msg.role === 'assistant' && msg.confidence && (
                  <div className="mt-2 flex items-center gap-2">
                    <Badge variant="outline" className={`text-[10px] ${confidenceColor(msg.confidence)}`}>
                      {msg.confidence} confidence
                    </Badge>
                  </div>
                )}

                {msg.role === 'assistant' && Array.isArray(msg.sourcePassages) && msg.sourcePassages.length > 0 && (
                  <div className="mt-2">
                    <button onClick={() => toggleSources(msg.id)} className="flex items-center gap-1 text-xs text-indigo-400 hover:text-indigo-300 transition-colors">
                      {expandedSources[msg.id] ? <FiChevronUp className="w-3 h-3" /> : <FiChevronDown className="w-3 h-3" />}
                      {msg.sourcePassages.length} source passage{msg.sourcePassages.length !== 1 ? 's' : ''}
                    </button>
                    {expandedSources[msg.id] && (
                      <div className="mt-2 space-y-2">
                        {msg.sourcePassages.map((passage, idx) => (
                          <div key={idx} className="text-xs text-slate-500 bg-slate-900 rounded-lg p-2 border-l-2 border-indigo-600/40 italic">
                            {passage}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          ))}

          {loading && (
            <div className="flex justify-start">
              <div className="bg-slate-800 rounded-xl px-4 py-3 flex items-center gap-2">
                <FiLoader className="w-4 h-4 text-indigo-400 animate-spin" />
                <span className="text-sm text-slate-400">Thinking...</span>
              </div>
            </div>
          )}
        </div>

        {/* Suggestion chips (when messages exist) */}
        {messages.length > 0 && !loading && (
          <div className="px-4 pb-2 flex gap-2 overflow-x-auto">
            {SUGGESTIONS.map((s) => (
              <button key={s} onClick={() => handleSend(s)} className="text-xs px-3 py-1 rounded-full bg-slate-800 text-slate-400 hover:text-indigo-400 hover:bg-slate-700 transition-colors whitespace-nowrap border border-slate-700 flex-shrink-0">
                {s}
              </button>
            ))}
          </div>
        )}

        {/* Input */}
        <div className="p-4 border-t border-slate-800">
          <div className="flex gap-2">
            <Input value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend() } }} placeholder="Ask about this book..." className="bg-slate-800 border-slate-700 text-slate-100 placeholder:text-slate-600 flex-1" disabled={loading} />
            <Button onClick={() => handleSend()} disabled={!input.trim() || loading} className="bg-indigo-600 hover:bg-indigo-700 text-white px-3">
              <FiSend className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  )
}
