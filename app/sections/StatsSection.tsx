'use client'

import React from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { FiAward, FiBook, FiHeadphones, FiMessageSquare, FiTrendingUp, FiZap } from 'react-icons/fi'

export interface ReadingStats {
  currentStreak: number
  longestStreak: number
  totalBooksRead: number
  totalChaptersCompleted: number
  totalHoursListened: number
  totalQuestionsAsked: number
  dailyActivity: Record<string, number>
  badges: string[]
  lastReadDate: string
}

interface StatsSectionProps {
  stats: ReadingStats
}

const ALL_BADGES: Record<string, { name: string; desc: string; icon: React.ReactNode }> = {
  first_chapter: { name: 'First Chapter', desc: 'Read your first chapter', icon: <FiBook className="w-5 h-5" /> },
  bookworm: { name: 'Bookworm', desc: 'Read 5 chapters', icon: <FiBook className="w-5 h-5" /> },
  speed_reader: { name: 'Speed Reader', desc: 'Used 2x speed', icon: <FiZap className="w-5 h-5" /> },
  night_owl: { name: 'Night Owl', desc: 'Read after 10pm', icon: <FiHeadphones className="w-5 h-5" /> },
  week_warrior: { name: 'Week Warrior', desc: '7-day streak', icon: <FiTrendingUp className="w-5 h-5" /> },
  knowledge_seeker: { name: 'Knowledge Seeker', desc: 'Asked 10 questions', icon: <FiMessageSquare className="w-5 h-5" /> },
}

function getWeeklyData(dailyActivity: Record<string, number>): { day: string; minutes: number }[] {
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
  const result: { day: string; minutes: number }[] = []
  const today = new Date()

  for (let i = 6; i >= 0; i--) {
    const d = new Date(today)
    d.setDate(d.getDate() - i)
    const key = d.toISOString().split('T')[0] ?? ''
    result.push({
      day: days[d.getDay()] ?? '',
      minutes: dailyActivity[key] ?? 0,
    })
  }
  return result
}

function getHeatmapData(dailyActivity: Record<string, number>): { date: string; value: number; dayOfWeek: number }[] {
  const result: { date: string; value: number; dayOfWeek: number }[] = []
  const today = new Date()

  for (let i = 29; i >= 0; i--) {
    const d = new Date(today)
    d.setDate(d.getDate() - i)
    const key = d.toISOString().split('T')[0] ?? ''
    result.push({
      date: key,
      value: dailyActivity[key] ?? 0,
      dayOfWeek: d.getDay(),
    })
  }
  return result
}

function heatmapColor(value: number): string {
  if (value === 0) return 'bg-slate-800'
  if (value < 10) return 'bg-indigo-900/60'
  if (value < 30) return 'bg-indigo-700/60'
  if (value < 60) return 'bg-indigo-500/60'
  return 'bg-indigo-400/80'
}

export default function StatsSection({ stats }: StatsSectionProps) {
  const weeklyData = getWeeklyData(stats.dailyActivity ?? {})
  const heatmap = getHeatmapData(stats.dailyActivity ?? {})

  const statCards = [
    { label: 'Current Streak', value: `${stats.currentStreak ?? 0} days`, icon: <FiTrendingUp className="w-5 h-5 text-amber-400" /> },
    { label: 'Books Read', value: `${stats.totalBooksRead ?? 0}`, icon: <FiBook className="w-5 h-5 text-indigo-400" /> },
    { label: 'Chapters Done', value: `${stats.totalChaptersCompleted ?? 0}`, icon: <FiBook className="w-5 h-5 text-green-400" /> },
    { label: 'Hours Listened', value: `${(stats.totalHoursListened ?? 0).toFixed(1)}`, icon: <FiHeadphones className="w-5 h-5 text-violet-400" /> },
    { label: 'Questions Asked', value: `${stats.totalQuestionsAsked ?? 0}`, icon: <FiMessageSquare className="w-5 h-5 text-blue-400" /> },
    { label: 'Longest Streak', value: `${stats.longestStreak ?? 0} days`, icon: <FiAward className="w-5 h-5 text-amber-500" /> },
  ]

  const earnedBadges = Array.isArray(stats.badges) ? stats.badges : []

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <div className="mb-8">
        <h2 className="text-2xl font-bold text-slate-50">Your Stats</h2>
        <p className="text-slate-400 text-sm mt-1">Track your reading progress and achievements</p>
      </div>

      {/* Stat cards grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 mb-8">
        {statCards.map((s) => (
          <Card key={s.label} className="bg-slate-900 border-slate-800">
            <CardContent className="p-4 text-center">
              <div className="flex justify-center mb-2">{s.icon}</div>
              <p className="text-xl font-bold text-slate-100">{s.value}</p>
              <p className="text-xs text-slate-500 mt-1">{s.label}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        {/* Activity heatmap */}
        <Card className="bg-slate-900 border-slate-800">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold text-slate-300">30-Day Activity</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-10 gap-1.5">
              {heatmap.map((cell) => (
                <div key={cell.date} className={`w-full aspect-square rounded-sm ${heatmapColor(cell.value)} transition-colors`} title={`${cell.date}: ${cell.value} min`} />
              ))}
            </div>
            <div className="flex items-center gap-2 mt-3 justify-end">
              <span className="text-[10px] text-slate-600">Less</span>
              <div className="w-3 h-3 rounded-sm bg-slate-800" />
              <div className="w-3 h-3 rounded-sm bg-indigo-900/60" />
              <div className="w-3 h-3 rounded-sm bg-indigo-700/60" />
              <div className="w-3 h-3 rounded-sm bg-indigo-500/60" />
              <div className="w-3 h-3 rounded-sm bg-indigo-400/80" />
              <span className="text-[10px] text-slate-600">More</span>
            </div>
          </CardContent>
        </Card>

        {/* Weekly chart */}
        <Card className="bg-slate-900 border-slate-800">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold text-slate-300">Weekly Reading Time</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-44">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={weeklyData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis dataKey="day" tick={{ fill: '#64748b', fontSize: 11 }} axisLine={{ stroke: '#334155' }} />
                  <YAxis tick={{ fill: '#64748b', fontSize: 11 }} axisLine={{ stroke: '#334155' }} unit="m" />
                  <Tooltip contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '8px', color: '#e2e8f0', fontSize: '12px' }} labelStyle={{ color: '#94a3b8' }} />
                  <Bar dataKey="minutes" fill="#6366f1" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Badges */}
      <Card className="bg-slate-900 border-slate-800">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold text-slate-300 flex items-center gap-2">
            <FiAward className="w-4 h-4 text-amber-400" />
            Badges
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
            {Object.entries(ALL_BADGES).map(([key, badge]) => {
              const earned = earnedBadges.includes(key)
              return (
                <div key={key} className={`flex flex-col items-center p-3 rounded-xl border transition-all ${earned ? 'bg-indigo-900/20 border-indigo-700/50' : 'bg-slate-800/50 border-slate-700/30 opacity-40'}`}>
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center mb-2 ${earned ? 'bg-indigo-600/30 text-indigo-400' : 'bg-slate-700 text-slate-500'}`}>
                    {badge.icon}
                  </div>
                  <p className={`text-xs font-semibold text-center ${earned ? 'text-slate-200' : 'text-slate-500'}`}>{badge.name}</p>
                  <p className="text-[10px] text-slate-500 text-center mt-0.5">{badge.desc}</p>
                </div>
              )
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
