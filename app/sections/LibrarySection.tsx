'use client'

import React, { useState } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Progress } from '@/components/ui/progress'
import { Badge } from '@/components/ui/badge'
import { KnowledgeBaseUpload } from '@/components/KnowledgeBaseUpload'
import { FiBook, FiUpload, FiPlus, FiTrash2, FiClock } from 'react-icons/fi'

const RAG_ID = '69a3dd52f572c99c0ffbf8bb'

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

interface LibrarySectionProps {
  books: Book[]
  onBooksChange: (books: Book[]) => void
  onSelectBook: (book: Book) => void
  sampleMode: boolean
}

function generateChapters(fileName: string): Chapter[] {
  const baseName = fileName.replace(/\.[^.]+$/, '').replace(/[-_]/g, ' ')
  const chapterTitles = [
    'Introduction and Overview',
    'Fundamental Concepts',
    'Core Principles and Theory',
    'Practical Applications',
    'Advanced Topics',
    'Case Studies and Examples',
    'Summary and Conclusions',
  ]
  return chapterTitles.map((title, i) => ({
    id: `ch-${i}-${Date.now()}`,
    title: `Chapter ${i + 1}: ${title}`,
    content: generateParagraphs(baseName, i),
    completed: false,
    audioProgress: 0,
  }))
}

function generateParagraphs(topic: string, chapterIndex: number): string[] {
  const paragraphs = [
    `This chapter explores the foundational aspects of ${topic}, establishing the necessary groundwork for deeper understanding. We begin by examining the historical context and the evolution of key ideas that have shaped this field over decades of research and practice.`,
    `The theoretical framework presented here draws upon multiple disciplines, integrating perspectives from various schools of thought. Understanding these interconnections is crucial for developing a comprehensive grasp of the subject matter and its real-world implications.`,
    `Key terminology and definitions are introduced systematically, ensuring that readers can follow the increasingly complex discussions in subsequent chapters. Each concept builds upon previous knowledge, creating a coherent progression of understanding.`,
    `Empirical evidence supporting the main arguments is presented through carefully selected studies and data analyses. These findings demonstrate the practical relevance of the theoretical constructs discussed throughout this chapter.`,
    `The chapter concludes with a synthesis of the main points covered, along with guiding questions designed to promote critical thinking and deeper engagement with the material. Readers are encouraged to reflect on how these concepts connect to their own experiences and prior knowledge.`,
  ]
  return paragraphs.map((p, i) => {
    if (chapterIndex > 0 && i === 0) {
      return p.replace('foundational aspects', `chapter ${chapterIndex + 1} concepts`)
    }
    return p
  })
}

const sampleBooks: Book[] = [
  {
    id: 'sample-1',
    title: 'Introduction to Machine Learning',
    author: 'Dr. Sarah Chen',
    chapters: generateChapters('Introduction to Machine Learning'),
    uploadedAt: '2025-02-15T10:30:00Z',
    progress: 42,
    fileName: 'intro-to-ml.pdf',
  },
  {
    id: 'sample-2',
    title: 'Organic Chemistry Fundamentals',
    author: 'Prof. James Rivera',
    chapters: generateChapters('Organic Chemistry Fundamentals'),
    uploadedAt: '2025-02-20T14:15:00Z',
    progress: 78,
    fileName: 'organic-chem.pdf',
  },
  {
    id: 'sample-3',
    title: 'Modern World History',
    author: 'Dr. Emily Watson',
    chapters: generateChapters('Modern World History'),
    uploadedAt: '2025-03-01T09:00:00Z',
    progress: 15,
    fileName: 'world-history.pdf',
  },
]

export default function LibrarySection({ books, onBooksChange, onSelectBook, sampleMode }: LibrarySectionProps) {
  const [uploadOpen, setUploadOpen] = useState(false)
  const [manualTitle, setManualTitle] = useState('')
  const [manualAuthor, setManualAuthor] = useState('')

  const displayBooks = sampleMode ? sampleBooks : books

  const handleUploadSuccess = () => {
    if (manualTitle) {
      const newBook: Book = {
        id: `book-${Date.now()}`,
        title: manualTitle || 'Untitled Book',
        author: manualAuthor || 'Unknown Author',
        chapters: generateChapters(manualTitle || 'book'),
        uploadedAt: new Date().toISOString(),
        progress: 0,
        fileName: `${manualTitle.toLowerCase().replace(/\s+/g, '-')}.pdf`,
      }
      const updated = [...books, newBook]
      onBooksChange(updated)
      setManualTitle('')
      setManualAuthor('')
      setUploadOpen(false)
    }
  }

  const handleDeleteBook = (bookId: string, e: React.MouseEvent) => {
    e.stopPropagation()
    const updated = books.filter(b => b.id !== bookId)
    onBooksChange(updated)
  }

  const formatDate = (dateStr: string) => {
    try {
      return new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
    } catch {
      return 'Unknown date'
    }
  }

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h2 className="text-2xl font-bold text-slate-50">My Library</h2>
          <p className="text-slate-400 text-sm mt-1">{displayBooks.length} book{displayBooks.length !== 1 ? 's' : ''} in your collection</p>
        </div>
        <Button onClick={() => setUploadOpen(true)} className="bg-indigo-600 hover:bg-indigo-700 text-white gap-2">
          <FiPlus className="w-4 h-4" />
          Upload Book
        </Button>
      </div>

      {displayBooks.length === 0 ? (
        <Card className="bg-slate-900 border-slate-800">
          <CardContent className="flex flex-col items-center justify-center py-16">
            <div className="w-16 h-16 rounded-full bg-slate-800 flex items-center justify-center mb-4">
              <FiBook className="w-8 h-8 text-slate-500" />
            </div>
            <h3 className="text-lg font-semibold text-slate-300 mb-2">No books yet</h3>
            <p className="text-slate-500 text-sm text-center max-w-md mb-6">Upload your first textbook to get started. We support PDF, DOCX, and TXT files. Your book will be processed and made available for AI-powered reading, listening, and chatting.</p>
            <Button onClick={() => setUploadOpen(true)} variant="outline" className="gap-2 border-slate-700 text-slate-300 hover:bg-slate-800">
              <FiUpload className="w-4 h-4" />
              Upload your first book
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {displayBooks.map((book) => (
            <Card key={book.id} onClick={() => onSelectBook(book)} className="bg-slate-900 border-slate-800 hover:border-indigo-600/50 transition-all duration-200 cursor-pointer group">
              <CardContent className="p-0">
                <div className="h-32 bg-gradient-to-br from-indigo-900/60 to-violet-900/40 rounded-t-xl flex items-center justify-center relative">
                  <FiBook className="w-12 h-12 text-indigo-400/60" />
                  {!sampleMode && (
                    <button onClick={(e) => handleDeleteBook(book.id, e)} className="absolute top-2 right-2 p-1.5 rounded-lg bg-slate-900/60 text-slate-400 hover:text-red-400 hover:bg-slate-900/80 opacity-0 group-hover:opacity-100 transition-opacity">
                      <FiTrash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                <div className="p-4">
                  <h3 className="font-semibold text-slate-100 text-sm truncate">{book.title}</h3>
                  <p className="text-slate-500 text-xs mt-1">{book.author}</p>
                  <div className="flex items-center gap-2 mt-3">
                    <Progress value={book.progress} className="h-1.5 flex-1" />
                    <span className="text-xs text-slate-500 whitespace-nowrap">{book.progress}%</span>
                  </div>
                  <div className="flex items-center justify-between mt-3">
                    <div className="flex items-center gap-1 text-slate-500">
                      <FiClock className="w-3 h-3" />
                      <span className="text-xs">{formatDate(book.uploadedAt)}</span>
                    </div>
                    <Badge variant="secondary" className="text-xs bg-slate-800 text-slate-400">{book.chapters.length} chapters</Badge>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={uploadOpen} onOpenChange={setUploadOpen}>
        <DialogContent className="bg-slate-900 border-slate-800 text-slate-50 sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-slate-50">Upload a Book</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 mt-2">
            <div>
              <label className="text-sm text-slate-400 mb-1.5 block">Book Title</label>
              <Input value={manualTitle} onChange={(e) => setManualTitle(e.target.value)} placeholder="e.g. Introduction to Machine Learning" className="bg-slate-800 border-slate-700 text-slate-100 placeholder:text-slate-600" />
            </div>
            <div>
              <label className="text-sm text-slate-400 mb-1.5 block">Author</label>
              <Input value={manualAuthor} onChange={(e) => setManualAuthor(e.target.value)} placeholder="e.g. Dr. Sarah Chen" className="bg-slate-800 border-slate-700 text-slate-100 placeholder:text-slate-600" />
            </div>
            <div>
              <label className="text-sm text-slate-400 mb-1.5 block">Upload PDF to Knowledge Base</label>
              <KnowledgeBaseUpload ragId={RAG_ID} onUploadSuccess={handleUploadSuccess} className="[&_*]:text-slate-300" />
            </div>
            {manualTitle && (
              <Button onClick={handleUploadSuccess} className="w-full bg-indigo-600 hover:bg-indigo-700">
                Add Book to Library
              </Button>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
