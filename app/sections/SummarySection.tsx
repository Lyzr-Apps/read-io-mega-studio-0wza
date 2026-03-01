'use client'

import React, { useState, useEffect } from 'react'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Skeleton } from '@/components/ui/skeleton'
import { ScrollArea } from '@/components/ui/scroll-area'
import { callAIAgent } from '@/lib/aiAgent'
import { FiFileText, FiList, FiAlignLeft } from 'react-icons/fi'

const AGENT_ID = '69a3dd6697f8b8819ee0a9da'

interface SummarySectionProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  bookTitle: string
  chapterTitle: string
  chapterContent: string[]
}

type SummaryType = 'short' | 'detailed' | 'bullet'

interface SummaryCache {
  short?: string
  detailed?: string
  bullet?: string
}

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-1.5">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### ')) return <h4 key={i} className="font-semibold text-sm mt-2 mb-1 text-slate-200">{line.slice(4)}</h4>
        if (line.startsWith('## ')) return <h3 key={i} className="font-semibold text-base mt-2 mb-1 text-slate-200">{line.slice(3)}</h3>
        if (line.startsWith('# ')) return <h2 key={i} className="font-bold text-lg mt-3 mb-1 text-slate-100">{line.slice(2)}</h2>
        if (line.startsWith('- ') || line.startsWith('* ')) return <li key={i} className="ml-4 list-disc text-sm text-slate-300">{formatInlineSummary(line.slice(2))}</li>
        if (/^\d+\.\s/.test(line)) return <li key={i} className="ml-4 list-decimal text-sm text-slate-300">{formatInlineSummary(line.replace(/^\d+\.\s/, ''))}</li>
        if (!line.trim()) return <div key={i} className="h-1" />
        return <p key={i} className="text-sm text-slate-300 leading-relaxed">{formatInlineSummary(line)}</p>
      })}
    </div>
  )
}

function formatInlineSummary(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) => i % 2 === 1 ? <strong key={i} className="font-semibold text-slate-100">{part}</strong> : part)
}

export default function SummarySection({ open, onOpenChange, bookTitle, chapterTitle, chapterContent }: SummarySectionProps) {
  const [activeTab, setActiveTab] = useState<SummaryType>('short')
  const [cache, setCache] = useState<SummaryCache>({})
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const contentPreview = Array.isArray(chapterContent) ? chapterContent.slice(0, 3).join(' ') : ''

  const fetchSummary = async (type: SummaryType) => {
    if (cache[type]) return

    setLoading(true)
    setError('')

    const prompts: Record<SummaryType, string> = {
      short: `Generate a short 2-3 sentence summary of this chapter from "${bookTitle}": ${chapterTitle}. Content: ${contentPreview}`,
      detailed: `Generate a detailed comprehensive summary of this chapter from "${bookTitle}": ${chapterTitle}. Content: ${contentPreview}`,
      bullet: `Generate a bullet-point summary of the key concepts in this chapter from "${bookTitle}": ${chapterTitle}. Content: ${contentPreview}`,
    }

    try {
      const result = await callAIAgent(prompts[type], AGENT_ID)
      if (result.success) {
        const answer = result.response?.result?.answer ?? result.response?.message ?? 'Could not generate summary.'
        setCache(prev => ({ ...prev, [type]: answer }))
      } else {
        setError(result.error ?? 'Failed to generate summary.')
      }
    } catch {
      setError('Network error. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (open) {
      fetchSummary(activeTab)
    }
  }, [open, activeTab])

  const handleTabChange = (tab: string) => {
    setActiveTab(tab as SummaryType)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-slate-900 border-slate-800 text-slate-50 sm:max-w-2xl max-h-[80vh]">
        <DialogHeader>
          <DialogTitle className="text-slate-100 flex items-center gap-2">
            <FiFileText className="w-5 h-5 text-indigo-400" />
            Chapter Summary
          </DialogTitle>
          <p className="text-xs text-slate-500 mt-1 truncate">{chapterTitle}</p>
        </DialogHeader>

        <Tabs value={activeTab} onValueChange={handleTabChange} className="mt-2">
          <TabsList className="bg-slate-800 border border-slate-700">
            <TabsTrigger value="short" className="data-[state=active]:bg-indigo-600 data-[state=active]:text-white text-slate-400 gap-1.5 text-xs">
              <FiAlignLeft className="w-3.5 h-3.5" />
              Short
            </TabsTrigger>
            <TabsTrigger value="detailed" className="data-[state=active]:bg-indigo-600 data-[state=active]:text-white text-slate-400 gap-1.5 text-xs">
              <FiFileText className="w-3.5 h-3.5" />
              Detailed
            </TabsTrigger>
            <TabsTrigger value="bullet" className="data-[state=active]:bg-indigo-600 data-[state=active]:text-white text-slate-400 gap-1.5 text-xs">
              <FiList className="w-3.5 h-3.5" />
              Bullet Points
            </TabsTrigger>
          </TabsList>

          {(['short', 'detailed', 'bullet'] as SummaryType[]).map((type) => (
            <TabsContent key={type} value={type} className="mt-4">
              <ScrollArea className="max-h-[50vh]">
                <div className="pr-4">
                  {loading && !cache[type] ? (
                    <div className="space-y-3">
                      <Skeleton className="h-4 w-full bg-slate-800" />
                      <Skeleton className="h-4 w-5/6 bg-slate-800" />
                      <Skeleton className="h-4 w-4/6 bg-slate-800" />
                      <Skeleton className="h-4 w-full bg-slate-800" />
                      <Skeleton className="h-4 w-3/4 bg-slate-800" />
                    </div>
                  ) : error && !cache[type] ? (
                    <div className="text-center py-8">
                      <p className="text-red-400 text-sm">{error}</p>
                      <button onClick={() => fetchSummary(type)} className="mt-3 text-sm text-indigo-400 hover:text-indigo-300 underline">
                        Try again
                      </button>
                    </div>
                  ) : cache[type] ? (
                    <div className="bg-slate-800/50 rounded-xl p-4 border border-slate-700/50">
                      {renderMarkdown(cache[type] ?? '')}
                    </div>
                  ) : (
                    <div className="text-center py-8 text-slate-500 text-sm">
                      Select a tab to generate a summary.
                    </div>
                  )}
                </div>
              </ScrollArea>
            </TabsContent>
          ))}
        </Tabs>
      </DialogContent>
    </Dialog>
  )
}
