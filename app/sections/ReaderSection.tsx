'use client'

import React, { useState, useEffect, useRef } from 'react'
import { Button } from '@/components/ui/button'
import { Slider } from '@/components/ui/slider'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Separator } from '@/components/ui/separator'
import { FiPlay, FiPause, FiSkipBack, FiSkipForward, FiChevronLeft, FiMessageSquare, FiFileText, FiCheck, FiVolume2 } from 'react-icons/fi'

export interface Book {
  id: string
  title: string
  author: string
  chapters: Chapter[]
  uploadedAt: string
  progress: number
  fileName: string
}

export interface Chapter {
  id: string
  title: string
  content: string[]
  completed: boolean
  audioProgress: number
}

interface ReaderSectionProps {
  book: Book
  onBack: () => void
  onOpenChat: () => void
  onOpenSummary: (chapterIndex: number) => void
  onBookUpdate: (book: Book) => void
  onTrackActivity: (minutes: number) => void
}

const VOICES = ['Alex', 'Sarah', 'David', 'Emma']
const SPEEDS = [0.5, 1, 1.5, 2]

export default function ReaderSection({ book, onBack, onOpenChat, onOpenSummary, onBookUpdate, onTrackActivity }: ReaderSectionProps) {
  const [activeChapter, setActiveChapter] = useState(0)
  const [isPlaying, setIsPlaying] = useState(false)
  const [highlightedPara, setHighlightedPara] = useState(-1)
  const [speed, setSpeed] = useState(1)
  const [voice, setVoice] = useState('Alex')
  const [currentTime, setCurrentTime] = useState(0)
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const paragraphRefs = useRef<(HTMLDivElement | null)[]>([])
  const activityRef = useRef(0)

  const chapter = book.chapters[activeChapter]
  const paragraphs = Array.isArray(chapter?.content) ? chapter.content : []
  const totalTime = paragraphs.length * 30
  const timePerParagraph = totalTime > 0 ? totalTime / paragraphs.length : 30

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current)
    }
  }, [])

  useEffect(() => {
    if (isPlaying) {
      timerRef.current = setInterval(() => {
        setCurrentTime(prev => {
          const next = prev + speed
          const paraIndex = Math.min(Math.floor(next / timePerParagraph), paragraphs.length - 1)
          setHighlightedPara(paraIndex)

          activityRef.current += speed / 60

          if (next >= totalTime) {
            setIsPlaying(false)
            markChapterComplete(activeChapter)
            onTrackActivity(Math.round(activityRef.current))
            activityRef.current = 0
            return totalTime
          }
          return next
        })
      }, 1000)
    } else {
      if (timerRef.current) {
        clearInterval(timerRef.current)
        timerRef.current = null
      }
      if (activityRef.current > 0) {
        onTrackActivity(Math.round(activityRef.current))
        activityRef.current = 0
      }
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current)
    }
  }, [isPlaying, speed, activeChapter])

  useEffect(() => {
    if (highlightedPara >= 0 && paragraphRefs.current[highlightedPara]) {
      paragraphRefs.current[highlightedPara]?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }
  }, [highlightedPara])

  const markChapterComplete = (index: number) => {
    const updatedChapters = [...book.chapters]
    if (updatedChapters[index]) {
      updatedChapters[index] = { ...updatedChapters[index], completed: true }
      const completedCount = updatedChapters.filter(c => c.completed).length
      const progress = Math.round((completedCount / updatedChapters.length) * 100)
      onBookUpdate({ ...book, chapters: updatedChapters, progress })
    }
  }

  const handleChapterChange = (index: number) => {
    setActiveChapter(index)
    setIsPlaying(false)
    setHighlightedPara(-1)
    setCurrentTime(0)
  }

  const handleSliderChange = (val: number[]) => {
    const newTime = val[0] ?? 0
    setCurrentTime(newTime)
    setHighlightedPara(Math.min(Math.floor(newTime / timePerParagraph), paragraphs.length - 1))
  }

  const handlePrevChapter = () => {
    if (activeChapter > 0) handleChapterChange(activeChapter - 1)
  }

  const handleNextChapter = () => {
    if (activeChapter < book.chapters.length - 1) handleChapterChange(activeChapter + 1)
  }

  const formatTime = (sec: number) => {
    const m = Math.floor(sec / 60)
    const s = Math.floor(sec % 60)
    return `${m}:${s.toString().padStart(2, '0')}`
  }

  return (
    <div className="flex flex-col h-full">
      {/* Top bar */}
      <div className="flex items-center justify-between px-4 py-3 bg-slate-900 border-b border-slate-800">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="sm" onClick={onBack} className="text-slate-400 hover:text-slate-100">
            <FiChevronLeft className="w-4 h-4 mr-1" /> Library
          </Button>
          <Separator orientation="vertical" className="h-5 bg-slate-700" />
          <div>
            <h2 className="text-sm font-semibold text-slate-100 truncate max-w-[300px]">{book.title}</h2>
            <p className="text-xs text-slate-500">{book.author}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" onClick={() => onOpenSummary(activeChapter)} className="text-slate-400 hover:text-slate-100 gap-1.5">
            <FiFileText className="w-4 h-4" /> Summary
          </Button>
          <Button variant="ghost" size="sm" onClick={onOpenChat} className="text-slate-400 hover:text-slate-100 gap-1.5">
            <FiMessageSquare className="w-4 h-4" /> Chat
          </Button>
        </div>
      </div>

      {/* Main content */}
      <div className="flex flex-1 overflow-hidden">
        {/* Chapter sidebar */}
        {sidebarOpen && (
          <div className="w-64 border-r border-slate-800 bg-slate-950 flex-shrink-0">
            <div className="p-3 border-b border-slate-800">
              <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Chapters</h3>
            </div>
            <ScrollArea className="h-[calc(100vh-220px)]">
              <div className="p-2 space-y-0.5">
                {book.chapters.map((ch, i) => (
                  <button key={ch.id} onClick={() => handleChapterChange(i)} className={`w-full text-left px-3 py-2.5 rounded-lg text-sm transition-colors flex items-center gap-2 ${i === activeChapter ? 'bg-indigo-600/20 text-indigo-400' : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'}`}>
                    {ch.completed ? (
                      <FiCheck className="w-3.5 h-3.5 text-green-500 flex-shrink-0" />
                    ) : (
                      <span className="w-3.5 h-3.5 rounded-full border border-slate-600 flex-shrink-0" />
                    )}
                    <span className="truncate">{ch.title}</span>
                  </button>
                ))}
              </div>
            </ScrollArea>
          </div>
        )}

        {/* Reading area */}
        <div className="flex-1 overflow-hidden">
          <ScrollArea className="h-[calc(100vh-220px)]">
            <div className="max-w-2xl mx-auto px-6 py-8">
              <h2 className="text-xl font-bold text-slate-100 mb-6">{chapter?.title ?? 'Chapter'}</h2>
              <div className="space-y-4">
                {paragraphs.map((para, i) => (
                  <div key={i} ref={(el) => { paragraphRefs.current[i] = el }} className={`p-3 rounded-lg text-sm leading-relaxed transition-all duration-300 ${i === highlightedPara ? 'bg-amber-900/30 text-slate-100 border-l-2 border-amber-500' : 'text-slate-400'}`}>
                    {para}
                  </div>
                ))}
              </div>
            </div>
          </ScrollArea>
        </div>
      </div>

      {/* Audio player bar */}
      <div className="bg-slate-900 border-t border-slate-800 px-4 py-3">
        <div className="max-w-4xl mx-auto">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="sm" onClick={handlePrevChapter} disabled={activeChapter === 0} className="text-slate-400 hover:text-slate-100 h-8 w-8 p-0">
                <FiSkipBack className="w-4 h-4" />
              </Button>
              <Button onClick={() => setIsPlaying(!isPlaying)} className="bg-indigo-600 hover:bg-indigo-700 text-white rounded-full h-10 w-10 p-0">
                {isPlaying ? <FiPause className="w-4 h-4" /> : <FiPlay className="w-4 h-4 ml-0.5" />}
              </Button>
              <Button variant="ghost" size="sm" onClick={handleNextChapter} disabled={activeChapter >= book.chapters.length - 1} className="text-slate-400 hover:text-slate-100 h-8 w-8 p-0">
                <FiSkipForward className="w-4 h-4" />
              </Button>
            </div>

            <span className="text-xs text-slate-500 w-10 text-right tabular-nums">{formatTime(currentTime)}</span>
            <div className="flex-1">
              <Slider value={[currentTime]} max={totalTime} step={1} onValueChange={handleSliderChange} className="cursor-pointer" />
            </div>
            <span className="text-xs text-slate-500 w-10 tabular-nums">{formatTime(totalTime)}</span>

            <div className="flex items-center gap-2 ml-2">
              <Select value={speed.toString()} onValueChange={(v) => setSpeed(parseFloat(v))}>
                <SelectTrigger className="w-16 h-8 bg-slate-800 border-slate-700 text-slate-300 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-slate-800 border-slate-700">
                  {SPEEDS.map(s => (
                    <SelectItem key={s} value={s.toString()} className="text-slate-300 text-xs">{s}x</SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select value={voice} onValueChange={setVoice}>
                <SelectTrigger className="w-24 h-8 bg-slate-800 border-slate-700 text-slate-300 text-xs">
                  <FiVolume2 className="w-3 h-3 mr-1" />
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-slate-800 border-slate-700">
                  {VOICES.map(v => (
                    <SelectItem key={v} value={v} className="text-slate-300 text-xs">{v}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
