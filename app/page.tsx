'use client'

import React, { useState, useEffect, useCallback } from 'react'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { Card, CardContent } from '@/components/ui/card'
import { FiBook, FiHeadphones, FiBarChart2, FiActivity } from 'react-icons/fi'

import LibrarySection from './sections/LibrarySection'
import ReaderSection from './sections/ReaderSection'
import ChatSection from './sections/ChatSection'
import SummarySection from './sections/SummarySection'
import StatsSection from './sections/StatsSection'

import type { Book } from './sections/LibrarySection'
import type { ReadingStats } from './sections/StatsSection'

const AGENT_ID = '69a3dd6697f8b8819ee0a9da'

const STORAGE_KEYS = {
  books: 'readio-books',
  stats: 'readio-stats',
}

const DEFAULT_STATS: ReadingStats = {
  currentStreak: 0,
  longestStreak: 0,
  totalBooksRead: 0,
  totalChaptersCompleted: 0,
  totalHoursListened: 0,
  totalQuestionsAsked: 0,
  dailyActivity: {},
  badges: [],
  lastReadDate: '',
}

class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-slate-950 text-slate-50">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="text-slate-400 mb-4 text-sm">{this.state.error}</p>
            <button onClick={() => this.setState({ hasError: false, error: '' })} className="px-4 py-2 bg-indigo-600 text-white rounded-md text-sm hover:bg-indigo-700">
              Try again
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

type View = 'library' | 'reader' | 'stats'

function buildSampleStats(): ReadingStats {
  const activity: Record<string, number> = {}
  const today = new Date()
  for (let i = 0; i < 30; i++) {
    const d = new Date(today)
    d.setDate(d.getDate() - i)
    const key = d.toISOString().split('T')[0] ?? ''
    const vals = [0, 12, 25, 45, 60, 0, 30, 15, 0, 55, 40, 20, 10, 35, 50, 0, 22, 18, 65, 0, 48, 33, 0, 70, 28, 0, 42, 58, 14, 0]
    activity[key] = vals[i] ?? 0
  }
  return {
    currentStreak: 5,
    longestStreak: 12,
    totalBooksRead: 3,
    totalChaptersCompleted: 18,
    totalHoursListened: 24.5,
    totalQuestionsAsked: 34,
    dailyActivity: activity,
    badges: ['first_chapter', 'bookworm', 'speed_reader', 'week_warrior', 'knowledge_seeker'],
    lastReadDate: new Date().toISOString().split('T')[0] ?? '',
  }
}

export default function Page() {
  const [view, setView] = useState<View>('library')
  const [books, setBooks] = useState<Book[]>([])
  const [selectedBook, setSelectedBook] = useState<Book | null>(null)
  const [stats, setStats] = useState<ReadingStats>(DEFAULT_STATS)
  const [sampleMode, setSampleMode] = useState(false)
  const [chatOpen, setChatOpen] = useState(false)
  const [summaryOpen, setSummaryOpen] = useState(false)
  const [summaryChapterIndex, setSummaryChapterIndex] = useState(0)
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)
  const [mounted, setMounted] = useState(false)
  const [sampleStats] = useState<ReadingStats>(() => buildSampleStats())

  useEffect(() => {
    setMounted(true)
    try {
      const savedBooks = localStorage.getItem(STORAGE_KEYS.books)
      if (savedBooks) setBooks(JSON.parse(savedBooks))
      const savedStats = localStorage.getItem(STORAGE_KEYS.stats)
      if (savedStats) setStats({ ...DEFAULT_STATS, ...JSON.parse(savedStats) })
    } catch {
      // Ignore parse errors
    }
  }, [])

  useEffect(() => {
    if (mounted) {
      try { localStorage.setItem(STORAGE_KEYS.books, JSON.stringify(books)) } catch { /* ignore */ }
    }
  }, [books, mounted])

  useEffect(() => {
    if (mounted) {
      try { localStorage.setItem(STORAGE_KEYS.stats, JSON.stringify(stats)) } catch { /* ignore */ }
    }
  }, [stats, mounted])

  const handleBooksChange = useCallback((updatedBooks: Book[]) => {
    setBooks(updatedBooks)
  }, [])

  const handleSelectBook = useCallback((book: Book) => {
    setSelectedBook(book)
    setView('reader')
  }, [])

  const handleBookUpdate = useCallback((updatedBook: Book) => {
    setSelectedBook(updatedBook)
    setBooks(prev => prev.map(b => b.id === updatedBook.id ? updatedBook : b))
    const completedChapters = updatedBook.chapters.filter(c => c.completed).length
    setStats(prev => {
      const newBadges = [...(Array.isArray(prev.badges) ? prev.badges : [])]
      if (completedChapters >= 1 && !newBadges.includes('first_chapter')) newBadges.push('first_chapter')
      if (completedChapters >= 5 && !newBadges.includes('bookworm')) newBadges.push('bookworm')
      return { ...prev, totalChaptersCompleted: prev.totalChaptersCompleted + 1, badges: newBadges }
    })
  }, [])

  const handleTrackActivity = useCallback((minutes: number) => {
    if (minutes <= 0) return
    const today = new Date().toISOString().split('T')[0] ?? ''
    setStats(prev => {
      const activity = { ...(prev.dailyActivity ?? {}) }
      activity[today] = (activity[today] ?? 0) + minutes
      let currentStreak = prev.currentStreak
      let longestStreak = prev.longestStreak
      const lastRead = prev.lastReadDate
      const yesterday = new Date()
      yesterday.setDate(yesterday.getDate() - 1)
      const yesterdayStr = yesterday.toISOString().split('T')[0] ?? ''
      if (lastRead === today) { /* already counted */ }
      else if (lastRead === yesterdayStr) { currentStreak += 1 }
      else { currentStreak = 1 }
      if (currentStreak > longestStreak) longestStreak = currentStreak
      const newBadges = [...(Array.isArray(prev.badges) ? prev.badges : [])]
      if (currentStreak >= 7 && !newBadges.includes('week_warrior')) newBadges.push('week_warrior')
      const hour = new Date().getHours()
      if (hour >= 22 && !newBadges.includes('night_owl')) newBadges.push('night_owl')
      return { ...prev, dailyActivity: activity, totalHoursListened: prev.totalHoursListened + minutes / 60, currentStreak, longestStreak, lastReadDate: today, badges: newBadges }
    })
  }, [])

  const handleQuestionAsked = useCallback(() => {
    setActiveAgentId(AGENT_ID)
    setStats(prev => {
      const total = prev.totalQuestionsAsked + 1
      const newBadges = [...(Array.isArray(prev.badges) ? prev.badges : [])]
      if (total >= 10 && !newBadges.includes('knowledge_seeker')) newBadges.push('knowledge_seeker')
      return { ...prev, totalQuestionsAsked: total, badges: newBadges }
    })
    setTimeout(() => setActiveAgentId(null), 3000)
  }, [])

  const handleOpenChat = useCallback(() => { setChatOpen(true) }, [])

  const handleOpenSummary = useCallback((chapterIndex: number) => {
    setSummaryChapterIndex(chapterIndex)
    setSummaryOpen(true)
    setActiveAgentId(AGENT_ID)
    setTimeout(() => setActiveAgentId(null), 3000)
  }, [])

  const handleBackToLibrary = useCallback(() => {
    setView('library')
    setSelectedBook(null)
  }, [])

  const currentChapter = selectedBook?.chapters?.[summaryChapterIndex]

  if (!mounted) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <div className="animate-pulse text-slate-500 text-sm">Loading...</div>
      </div>
    )
  }

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-slate-950 text-slate-50 flex flex-col">
        {/* Navigation */}
        <nav className="bg-slate-900 border-b border-slate-800 px-4 py-2.5 flex items-center justify-between flex-shrink-0 z-10">
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center">
                <FiHeadphones className="w-4 h-4 text-white" />
              </div>
              <span className="font-bold text-lg text-slate-100">Read-IO</span>
            </div>
            <div className="hidden sm:flex items-center gap-1">
              <Button variant={view === 'library' ? 'secondary' : 'ghost'} size="sm" onClick={() => { setView('library'); setSelectedBook(null) }} className={view === 'library' ? 'bg-slate-800 text-slate-100' : 'text-slate-400 hover:text-slate-100'}>
                <FiBook className="w-4 h-4 mr-1.5" /> Library
              </Button>
              <Button variant={view === 'reader' ? 'secondary' : 'ghost'} size="sm" onClick={() => { if (selectedBook) setView('reader') }} disabled={!selectedBook} className={view === 'reader' ? 'bg-slate-800 text-slate-100' : 'text-slate-400 hover:text-slate-100 disabled:opacity-30'}>
                <FiHeadphones className="w-4 h-4 mr-1.5" /> Reading
              </Button>
              <Button variant={view === 'stats' ? 'secondary' : 'ghost'} size="sm" onClick={() => setView('stats')} className={view === 'stats' ? 'bg-slate-800 text-slate-100' : 'text-slate-400 hover:text-slate-100'}>
                <FiBarChart2 className="w-4 h-4 mr-1.5" /> Stats
              </Button>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <label className="flex items-center gap-2 cursor-pointer">
              <span className="text-xs text-slate-500">Sample Data</span>
              <Switch checked={sampleMode} onCheckedChange={setSampleMode} />
            </label>
          </div>
        </nav>

        {/* Mobile nav */}
        <div className="sm:hidden flex border-b border-slate-800 bg-slate-900">
          <button onClick={() => { setView('library'); setSelectedBook(null) }} className={`flex-1 py-2.5 text-xs text-center ${view === 'library' ? 'text-indigo-400 border-b-2 border-indigo-400' : 'text-slate-500'}`}>
            <FiBook className="w-4 h-4 mx-auto mb-0.5" /> Library
          </button>
          <button onClick={() => { if (selectedBook) setView('reader') }} disabled={!selectedBook} className={`flex-1 py-2.5 text-xs text-center ${view === 'reader' ? 'text-indigo-400 border-b-2 border-indigo-400' : 'text-slate-500'} disabled:opacity-30`}>
            <FiHeadphones className="w-4 h-4 mx-auto mb-0.5" /> Reading
          </button>
          <button onClick={() => setView('stats')} className={`flex-1 py-2.5 text-xs text-center ${view === 'stats' ? 'text-indigo-400 border-b-2 border-indigo-400' : 'text-slate-500'}`}>
            <FiBarChart2 className="w-4 h-4 mx-auto mb-0.5" /> Stats
          </button>
        </div>

        {/* Main content */}
        <main className="flex-1 overflow-hidden">
          {view === 'library' && (
            <LibrarySection books={books} onBooksChange={handleBooksChange} onSelectBook={handleSelectBook} sampleMode={sampleMode} />
          )}
          {view === 'reader' && selectedBook && (
            <ReaderSection book={selectedBook} onBack={handleBackToLibrary} onOpenChat={handleOpenChat} onOpenSummary={handleOpenSummary} onBookUpdate={handleBookUpdate} onTrackActivity={handleTrackActivity} />
          )}
          {view === 'stats' && (
            <StatsSection stats={sampleMode ? sampleStats : stats} />
          )}
        </main>

        {/* Chat panel */}
        <ChatSection open={chatOpen} onOpenChange={setChatOpen} bookTitle={selectedBook?.title ?? 'Book'} chapterTitle={selectedBook?.chapters?.[summaryChapterIndex]?.title ?? 'Chapter'} onQuestionAsked={handleQuestionAsked} />

        {/* Summary dialog */}
        <SummarySection open={summaryOpen} onOpenChange={setSummaryOpen} bookTitle={selectedBook?.title ?? 'Book'} chapterTitle={currentChapter?.title ?? 'Chapter'} chapterContent={Array.isArray(currentChapter?.content) ? currentChapter.content : []} />

        {/* Agent status */}
        <div className="fixed bottom-4 left-4 z-40">
          <Card className="bg-slate-900/90 border-slate-800 backdrop-blur-sm shadow-xl">
            <CardContent className="p-3 flex items-center gap-3">
              <div className={`w-2 h-2 rounded-full ${activeAgentId ? 'bg-green-400 animate-pulse' : 'bg-slate-600'}`} />
              <div>
                <p className="text-xs font-medium text-slate-300">Book Chat Agent</p>
                <p className="text-[10px] text-slate-500">{activeAgentId ? 'Processing...' : 'Ready'}</p>
              </div>
              <FiActivity className={`w-3.5 h-3.5 ${activeAgentId ? 'text-green-400' : 'text-slate-600'}`} />
            </CardContent>
          </Card>
        </div>
      </div>
    </ErrorBoundary>
  )
}
