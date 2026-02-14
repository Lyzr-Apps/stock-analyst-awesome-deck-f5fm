'use client'

import { useState, useEffect, useCallback } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import {
  getSchedule, getScheduleLogs, pauseSchedule, resumeSchedule,
  triggerScheduleNow, cronToHuman,
  type Schedule, type ExecutionLog
} from '@/lib/scheduler'
import { cn } from '@/lib/utils'

import { Button } from '@/components/ui/button'
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Skeleton } from '@/components/ui/skeleton'

import {
  BarChart3, TrendingUp, TrendingDown, Clock, Mail, Settings,
  Plus, X, Play, Pause, Loader2, CheckCircle,
  AlertCircle, Calendar, ChevronDown, ChevronUp,
  Zap, Eye, ArrowUpRight, ArrowDownRight, Minus,
  LayoutDashboard, Send, History, Activity
} from 'lucide-react'

// ─── Constants ───────────────────────────────────────────────────────────────

const AGENT_ID = '69901da18871bc9564ecb1a3'
const SCHEDULE_ID = '69901daa399dfadeac375276'

// ─── Types ───────────────────────────────────────────────────────────────────

interface StockItem {
  symbol: string
  company_name: string
  current_price: string
  daily_change: string
  daily_change_percent: string
  trend_5day: string
  trend_30day: string
  sentiment: string
  sentiment_reasoning: string
  key_news: string[]
  watch_points: string
}

interface StockAnalysisResponse {
  executive_summary: string
  analysis_date: string
  stocks: StockItem[]
  market_overview: string
  email_status: string
}

interface HistoryEntry {
  date: string
  data: StockAnalysisResponse
}

// ─── Sample Data ─────────────────────────────────────────────────────────────

const SAMPLE_ANALYSIS: StockAnalysisResponse = {
  executive_summary: 'Nifty 50 portfolio shows mixed performance today. RELIANCE leads with strong gains following robust refining margins and Jio subscriber additions, while ICICIBANK faces mild profit-booking pressure. Overall market sentiment remains cautiously optimistic with FII flows turning net positive and RBI maintaining an accommodative stance.',
  analysis_date: '2026-02-14',
  stocks: [
    {
      symbol: 'RELIANCE',
      company_name: 'Reliance Industries Ltd.',
      current_price: '2,847.50',
      daily_change: '+42.35',
      daily_change_percent: '+1.51%',
      trend_5day: 'Steady uptrend with 3 consecutive green sessions, supported by strong delivery volumes',
      trend_30day: 'Recovering from January correction, now trading above 20-DMA with positive breadth',
      sentiment: 'Bullish',
      sentiment_reasoning: 'Strong Q3 earnings beat driven by Jio ARPU improvement and refining margin expansion. New energy vertical gaining traction with green hydrogen projects.',
      key_news: [
        'Jio Platforms adds 12 million subscribers in Q3 FY26, ARPU rises to Rs 215',
        'Reliance Retail posts 18% YoY revenue growth with store expansion on track',
        'Green hydrogen plant commissioning expected by Q1 FY27'
      ],
      watch_points: 'Watch for resistance at Rs 2,900 level. AGM announcements expected next month could be a major catalyst.'
    },
    {
      symbol: 'TCS',
      company_name: 'Tata Consultancy Services Ltd.',
      current_price: '4,125.80',
      daily_change: '+28.60',
      daily_change_percent: '+0.70%',
      trend_5day: 'Consolidating near 52-week highs with decreasing volatility',
      trend_30day: 'Strong uptrend driven by deal pipeline recovery and margin expansion',
      sentiment: 'Bullish',
      sentiment_reasoning: 'Large deal wins accelerating with AI-driven transformation projects. Attrition at 3-year low supporting margin outlook.',
      key_news: [
        'TCS wins USD 2.5 billion mega-deal with European financial services client',
        'AI and GenAI revenue contribution crosses 5% of total revenue'
      ],
      watch_points: 'Monitor US IT spending outlook and H-1B visa policy developments. EBIT margin sustainability above 26% is key.'
    },
    {
      symbol: 'HDFCBANK',
      company_name: 'HDFC Bank Ltd.',
      current_price: '1,742.15',
      daily_change: '+12.90',
      daily_change_percent: '+0.75%',
      trend_5day: 'Gradual uptrend with improving FII buying interest post merger integration',
      trend_30day: 'Breaking out from 3-month consolidation range with rising volumes',
      sentiment: 'Bullish',
      sentiment_reasoning: 'Post-merger deposit growth normalizing, NIM stabilizing. Credit growth in retail and MSME segments remains healthy.',
      key_news: [
        'HDFC Bank deposit growth improves to 16% YoY in Q3 FY26',
        'MSME loan book crosses Rs 4 lakh crore milestone',
        'RBI comfortable with merged entity liquidity position'
      ],
      watch_points: 'Key support at Rs 1,700. Watch for NIM trajectory in Q4 results and RBI credit policy impact.'
    },
    {
      symbol: 'INFY',
      company_name: 'Infosys Ltd.',
      current_price: '1,895.40',
      daily_change: '-15.20',
      daily_change_percent: '-0.80%',
      trend_5day: 'Mild correction after hitting 52-week high, profit-booking evident',
      trend_30day: 'Overall uptrend intact, RSI cooling from overbought levels',
      sentiment: 'Neutral',
      sentiment_reasoning: 'Strong deal pipeline but margin pressure from wage hikes and fresher onboarding. Guidance raise expected but partially priced in.',
      key_news: [
        'Infosys raises FY26 revenue guidance to 4.5-5% in constant currency',
        'Topaz AI platform adoption driving consulting revenue growth'
      ],
      watch_points: 'Watch for support at Rs 1,860. Wage hike impact on Q4 margins will be critical for re-rating.'
    },
    {
      symbol: 'ICICIBANK',
      company_name: 'ICICI Bank Ltd.',
      current_price: '1,268.30',
      daily_change: '-18.45',
      daily_change_percent: '-1.43%',
      trend_5day: 'Mild profit-booking after 8% rally in prior two weeks',
      trend_30day: 'Range-bound between Rs 1,240-1,300 with bearish divergence on RSI',
      sentiment: 'Bearish',
      sentiment_reasoning: 'Valuation premium narrowing as peers catch up on digital metrics. Rising credit costs in unsecured retail segment a near-term concern.',
      key_news: [
        'ICICI Bank unsecured retail NPAs show uptick in Q3 FY26',
        'iMobile Pay crosses 60 million transacting users',
        'SEBI flags related-party transaction compliance review'
      ],
      watch_points: 'Critical support at Rs 1,240. Asset quality trends in credit cards and personal loans segment need monitoring.'
    }
  ],
  market_overview: 'Nifty 50 trading at 23,850, up 0.35%. Bank Nifty up 0.52% at 51,200. FIIs net buyers at Rs 1,240 Cr, DIIs bought Rs 890 Cr. India VIX at 13.8, indicating low market anxiety. RBI held rates steady at 6.25% with accommodative stance. Rupee at 83.15 against USD. IT and Banking sectors outperforming, FMCG under pressure from rural demand concerns.',
  email_status: 'Morning briefing delivered successfully to investor@example.com at 7:02 AM IST'
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### '))
          return <h4 key={i} className="font-semibold text-sm mt-3 mb-1">{line.slice(4)}</h4>
        if (line.startsWith('## '))
          return <h3 key={i} className="font-semibold text-base mt-3 mb-1">{line.slice(3)}</h3>
        if (line.startsWith('# '))
          return <h2 key={i} className="font-bold text-lg mt-4 mb-2">{line.slice(2)}</h2>
        if (line.startsWith('- ') || line.startsWith('* '))
          return <li key={i} className="ml-4 list-disc text-sm">{formatInline(line.slice(2))}</li>
        if (/^\d+\.\s/.test(line))
          return <li key={i} className="ml-4 list-decimal text-sm">{formatInline(line.replace(/^\d+\.\s/, ''))}</li>
        if (!line.trim()) return <div key={i} className="h-1" />
        return <p key={i} className="text-sm">{formatInline(line)}</p>
      })}
    </div>
  )
}

function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) =>
    i % 2 === 1 ? <strong key={i} className="font-semibold">{part}</strong> : part
  )
}

function parseAgentResponse(result: unknown): StockAnalysisResponse | null {
  if (!result || typeof result !== 'object') {
    if (typeof result === 'string') {
      try { return JSON.parse(result) } catch { return null }
    }
    return null
  }
  const r = result as Record<string, unknown>
  if (r.executive_summary || r.stocks) return r as unknown as StockAnalysisResponse
  if (r.result) return parseAgentResponse(r.result)
  return r as unknown as StockAnalysisResponse
}

function getSentimentColor(sentiment: string): string {
  const s = (sentiment ?? '').toLowerCase()
  if (s === 'bullish') return 'bg-emerald-100 text-emerald-800 border-emerald-300'
  if (s === 'bearish') return 'bg-red-100 text-red-800 border-red-300'
  return 'bg-amber-100 text-amber-800 border-amber-300'
}

function getSentimentIcon(sentiment: string) {
  const s = (sentiment ?? '').toLowerCase()
  if (s === 'bullish') return <TrendingUp className="w-3.5 h-3.5" />
  if (s === 'bearish') return <TrendingDown className="w-3.5 h-3.5" />
  return <Minus className="w-3.5 h-3.5" />
}

function isPositiveChange(change: string): boolean {
  return (change ?? '').trim().startsWith('+')
}

function isNegativeChange(change: string): boolean {
  return (change ?? '').trim().startsWith('-')
}

function getChangeColor(change: string): string {
  if (isPositiveChange(change)) return 'text-emerald-600'
  if (isNegativeChange(change)) return 'text-red-600'
  return 'text-muted-foreground'
}

function getChangeIcon(change: string) {
  if (isPositiveChange(change)) return <ArrowUpRight className="w-4 h-4 text-emerald-600" />
  if (isNegativeChange(change)) return <ArrowDownRight className="w-4 h-4 text-red-600" />
  return <Minus className="w-4 h-4 text-muted-foreground" />
}

// ─── Stock Card Component ────────────────────────────────────────────────────

function StockCard({ stock }: { stock: StockItem }) {
  const [expanded, setExpanded] = useState(false)
  return (
    <Card className="backdrop-blur-[16px] bg-card/75 border border-white/[0.18] shadow-md transition-all duration-300 hover:shadow-lg">
      <CardHeader className="pb-3 cursor-pointer" onClick={() => setExpanded(!expanded)}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
              <BarChart3 className="w-5 h-5 text-primary" />
            </div>
            <div>
              <CardTitle className="text-base font-bold">{stock?.symbol ?? 'N/A'}</CardTitle>
              <CardDescription className="text-xs">{stock?.company_name ?? ''}</CardDescription>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="text-right">
              <p className="text-lg font-bold">{stock?.current_price ?? 'N/A'}</p>
              <div className="flex items-center gap-1 justify-end">
                {getChangeIcon(stock?.daily_change ?? '')}
                <span className={cn('text-sm font-medium', getChangeColor(stock?.daily_change ?? ''))}>
                  {stock?.daily_change ?? ''} ({stock?.daily_change_percent ?? ''})
                </span>
              </div>
            </div>
            <Badge variant="outline" className={cn('text-xs gap-1 border', getSentimentColor(stock?.sentiment ?? ''))}>
              {getSentimentIcon(stock?.sentiment ?? '')}
              {stock?.sentiment ?? 'N/A'}
            </Badge>
            {expanded ? <ChevronUp className="w-4 h-4 text-muted-foreground" /> : <ChevronDown className="w-4 h-4 text-muted-foreground" />}
          </div>
        </div>
      </CardHeader>
      {expanded && (
        <CardContent className="pt-0 space-y-4">
          <Separator />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1">
              <Label className="text-xs text-muted-foreground font-medium">5-Day Trend</Label>
              <p className="text-sm">{stock?.trend_5day ?? 'N/A'}</p>
            </div>
            <div className="space-y-1">
              <Label className="text-xs text-muted-foreground font-medium">30-Day Trend</Label>
              <p className="text-sm">{stock?.trend_30day ?? 'N/A'}</p>
            </div>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground font-medium">Sentiment Reasoning</Label>
            <p className="text-sm">{stock?.sentiment_reasoning ?? 'N/A'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground font-medium">Key News</Label>
            <ul className="space-y-1">
              {Array.isArray(stock?.key_news) && stock.key_news.map((news, j) => (
                <li key={j} className="flex items-start gap-2 text-sm">
                  <Activity className="w-3.5 h-3.5 mt-0.5 text-primary shrink-0" />
                  <span>{news}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground font-medium">Watch Points</Label>
            <p className="text-sm">{stock?.watch_points ?? 'N/A'}</p>
          </div>
        </CardContent>
      )}
    </Card>
  )
}

// ─── Quick Metric Card ───────────────────────────────────────────────────────

function MetricCard({ label, value, icon, color }: { label: string; value: string | number; icon: React.ReactNode; color?: string }) {
  return (
    <div className="backdrop-blur-[16px] bg-card/75 border border-white/[0.18] shadow-sm rounded-xl p-4 flex items-center gap-3">
      <div className={cn('w-10 h-10 rounded-xl flex items-center justify-center', color ?? 'bg-primary/10')}>
        {icon}
      </div>
      <div>
        <p className="text-2xl font-bold">{value}</p>
        <p className="text-xs text-muted-foreground">{label}</p>
      </div>
    </div>
  )
}

// ─── History Item ────────────────────────────────────────────────────────────

function HistoryItem({ entry, onView }: { entry: HistoryEntry; onView: () => void }) {
  const data = entry?.data
  const stockCount = Array.isArray(data?.stocks) ? data.stocks.length : 0
  const dateStr = entry?.date ? new Date(entry.date).toLocaleDateString('en-IN', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : 'Unknown date'

  return (
    <div className="flex items-center justify-between py-3 px-1 border-b border-border/50 last:border-0">
      <div className="flex items-center gap-3 min-w-0">
        <div className="w-8 h-8 rounded-lg bg-secondary flex items-center justify-center shrink-0">
          <Calendar className="w-4 h-4 text-muted-foreground" />
        </div>
        <div className="min-w-0">
          <p className="text-sm font-medium truncate">{dateStr}</p>
          <p className="text-xs text-muted-foreground">{stockCount} stocks analyzed</p>
        </div>
      </div>
      <Button variant="ghost" size="sm" onClick={onView} className="shrink-0">
        <Eye className="w-4 h-4 mr-1" />
        View
      </Button>
    </div>
  )
}

// ─── Execution Log Item ──────────────────────────────────────────────────────

function LogItem({ log }: { log: ExecutionLog }) {
  const dateStr = log?.executed_at ? new Date(log.executed_at).toLocaleDateString('en-IN', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : 'Unknown'

  return (
    <div className="flex items-center justify-between py-2 px-1 border-b border-border/50 last:border-0">
      <div className="flex items-center gap-2">
        {log?.success ? (
          <CheckCircle className="w-4 h-4 text-emerald-500" />
        ) : (
          <AlertCircle className="w-4 h-4 text-red-500" />
        )}
        <span className="text-sm">{dateStr}</span>
      </div>
      <Badge variant={log?.success ? 'default' : 'destructive'} className="text-xs">
        {log?.success ? 'Success' : 'Failed'}
      </Badge>
    </div>
  )
}

// ─── Main Page ───────────────────────────────────────────────────────────────

export default function Page() {
  // Navigation
  const [activeView, setActiveView] = useState<'dashboard' | 'settings'>('dashboard')

  // Sample data toggle
  const [showSample, setShowSample] = useState(false)

  // Analysis state
  const [currentAnalysis, setCurrentAnalysis] = useState<StockAnalysisResponse | null>(null)
  const [analyzing, setAnalyzing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [analysisHistory, setAnalysisHistory] = useState<HistoryEntry[]>([])
  const [viewingHistory, setViewingHistory] = useState<StockAnalysisResponse | null>(null)

  // Schedule state
  const [scheduleData, setScheduleData] = useState<Schedule | null>(null)
  const [executionLogs, setExecutionLogs] = useState<ExecutionLog[]>([])
  const [scheduleLoading, setScheduleLoading] = useState(false)
  const [togglingSchedule, setTogglingSchedule] = useState(false)
  const [triggeringSchedule, setTriggeringSchedule] = useState(false)

  // Settings state
  const [watchlist, setWatchlist] = useState<string[]>(['RELIANCE', 'TCS', 'HDFCBANK', 'INFY', 'ICICIBANK'])
  const [email, setEmail] = useState('')
  const [newSymbol, setNewSymbol] = useState('')
  const [settingsSaved, setSettingsSaved] = useState(false)
  const [settingsError, setSettingsError] = useState<string | null>(null)

  // Active agent tracking
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)

  // Load from localStorage on mount
  useEffect(() => {
    try {
      const savedWatchlist = localStorage.getItem('stockWatchlist')
      if (savedWatchlist) {
        const parsed = JSON.parse(savedWatchlist)
        if (Array.isArray(parsed) && parsed.length > 0) setWatchlist(parsed)
      }
      const savedEmail = localStorage.getItem('deliveryEmail')
      if (savedEmail) setEmail(savedEmail)
      const savedHistory = localStorage.getItem('analysisHistory')
      if (savedHistory) {
        const parsed = JSON.parse(savedHistory)
        if (Array.isArray(parsed)) setAnalysisHistory(parsed)
      }
    } catch {
      // Ignore localStorage errors
    }
  }, [])

  // Load schedule data on mount
  useEffect(() => {
    const loadSchedule = async () => {
      setScheduleLoading(true)
      try {
        const result = await getSchedule(SCHEDULE_ID)
        if (result.success && result.schedule) {
          setScheduleData(result.schedule)
        }
      } catch {
        // silently fail
      }
      setScheduleLoading(false)
    }
    loadSchedule()
  }, [])

  // Load execution logs on mount
  useEffect(() => {
    const loadLogs = async () => {
      try {
        const result = await getScheduleLogs(SCHEDULE_ID, { limit: 5 })
        if (result.success && Array.isArray(result.executions)) {
          setExecutionLogs(result.executions)
        }
      } catch {
        // silently fail
      }
    }
    loadLogs()
  }, [])

  // Run analysis
  const runAnalysis = useCallback(async () => {
    if (watchlist.length === 0) {
      setError('Add at least one Nifty 50 stock symbol to your watchlist.')
      return
    }
    setAnalyzing(true)
    setError(null)
    setActiveAgentId(AGENT_ID)
    setViewingHistory(null)

    const symbols = watchlist.join(', ')
    const today = new Date().toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })
    const emailPart = email ? ` and send the morning briefing report to ${email}` : ''
    const message = `Analyze the following Nifty 50 stocks on NSE (National Stock Exchange of India)${emailPart}. Stocks: ${symbols}. Today's date: ${today}. Provide all prices in INR.`

    try {
      const result = await callAIAgent(message, AGENT_ID)

      if (result.success) {
        const parsed = parseAgentResponse(result?.response?.result)
        if (parsed) {
          setCurrentAnalysis(parsed)
          const newEntry: HistoryEntry = { date: new Date().toISOString(), data: parsed }
          setAnalysisHistory(prev => {
            const updated = [newEntry, ...prev]
            if (updated.length > 20) updated.pop()
            try { localStorage.setItem('analysisHistory', JSON.stringify(updated)) } catch {}
            return updated
          })
        } else {
          setError('Received an unexpected response format from the agent.')
        }
      } else {
        setError(result?.response?.message || result?.error || 'Analysis failed. Please try again.')
      }
    } catch {
      setError('Network error. Please check your connection and try again.')
    }

    setAnalyzing(false)
    setActiveAgentId(null)
  }, [watchlist, email])

  // Toggle schedule
  const toggleScheduleStatus = useCallback(async () => {
    if (!scheduleData) return
    setTogglingSchedule(true)
    try {
      const result = scheduleData.is_active
        ? await pauseSchedule(SCHEDULE_ID)
        : await resumeSchedule(SCHEDULE_ID)
      if (result.success) {
        setScheduleData(prev => prev ? { ...prev, is_active: !prev.is_active } : null)
      }
    } catch {
      // silently fail
    }
    setTogglingSchedule(false)
  }, [scheduleData])

  // Trigger schedule now
  const handleTriggerNow = useCallback(async () => {
    setTriggeringSchedule(true)
    try {
      await triggerScheduleNow(SCHEDULE_ID)
    } catch {
      // silently fail
    }
    setTriggeringSchedule(false)
  }, [])

  // Add symbol
  const addSymbol = useCallback(() => {
    const sym = newSymbol.trim().toUpperCase()
    if (!sym) return
    if (!/^[A-Z][A-Z0-9&]{0,14}$/.test(sym)) {
      setSettingsError('Enter a valid NSE ticker symbol (e.g., RELIANCE, M&M, SBIN).')
      return
    }
    if (watchlist.includes(sym)) {
      setSettingsError(`${sym} is already in your watchlist.`)
      return
    }
    setWatchlist(prev => [...prev, sym])
    setNewSymbol('')
    setSettingsError(null)
  }, [newSymbol, watchlist])

  // Remove symbol
  const removeSymbol = useCallback((sym: string) => {
    setWatchlist(prev => prev.filter(s => s !== sym))
  }, [])

  // Save settings
  const saveSettings = useCallback(() => {
    try {
      localStorage.setItem('stockWatchlist', JSON.stringify(watchlist))
      localStorage.setItem('deliveryEmail', email)
      setSettingsSaved(true)
      setSettingsError(null)
      setTimeout(() => setSettingsSaved(false), 3000)
    } catch {
      setSettingsError('Failed to save settings.')
    }
  }, [watchlist, email])

  // The analysis to display
  const displayAnalysis = showSample ? SAMPLE_ANALYSIS : (viewingHistory ?? currentAnalysis)

  // Compute quick metrics
  const stocksArr = Array.isArray(displayAnalysis?.stocks) ? displayAnalysis.stocks : []
  const gainersCount = stocksArr.filter(s => isPositiveChange(s?.daily_change ?? '')).length
  const losersCount = stocksArr.filter(s => isNegativeChange(s?.daily_change ?? '')).length
  const neutralCount = stocksArr.length - gainersCount - losersCount

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      {/* ─── Sidebar ─────────────────────────────────────────────────────── */}
      <aside className="w-[260px] shrink-0 h-full border-r border-border bg-card/50 flex flex-col">
        {/* Brand */}
        <div className="p-6 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center shadow-md shadow-primary/25">
              <BarChart3 className="w-5 h-5 text-primary-foreground" />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight">NiftyPulse</h1>
              <p className="text-xs text-muted-foreground">Nifty 50 Intelligence</p>
            </div>
          </div>
        </div>

        <Separator />

        {/* Navigation */}
        <nav className="flex-1 p-4 space-y-1">
          <button
            onClick={() => { setActiveView('dashboard'); setViewingHistory(null) }}
            className={cn('w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200', activeView === 'dashboard' ? 'bg-primary text-primary-foreground shadow-md shadow-primary/20' : 'text-muted-foreground hover:bg-secondary hover:text-foreground')}
          >
            <LayoutDashboard className="w-4 h-4" />
            Dashboard
          </button>
          <button
            onClick={() => setActiveView('settings')}
            className={cn('w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200', activeView === 'settings' ? 'bg-primary text-primary-foreground shadow-md shadow-primary/20' : 'text-muted-foreground hover:bg-secondary hover:text-foreground')}
          >
            <Settings className="w-4 h-4" />
            Settings
          </button>
        </nav>

        <Separator />

        {/* Sample Data Toggle */}
        <div className="p-4">
          <div className="flex items-center justify-between">
            <Label htmlFor="sample-toggle" className="text-xs text-muted-foreground">Sample Data</Label>
            <Switch id="sample-toggle" checked={showSample} onCheckedChange={setShowSample} />
          </div>
        </div>

        <Separator />

        {/* Agent Info */}
        <div className="p-4 space-y-2">
          <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Agent</p>
          <div className="flex items-center gap-2">
            <div className={cn('w-2 h-2 rounded-full', activeAgentId === AGENT_ID ? 'bg-amber-400 animate-pulse' : 'bg-emerald-500')} />
            <span className="text-xs">Nifty 50 Analysis Agent</span>
          </div>
          <p className="text-[10px] text-muted-foreground font-mono">{AGENT_ID}</p>
        </div>
      </aside>

      {/* ─── Main Content ────────────────────────────────────────────────── */}
      <main className="flex-1 h-full overflow-hidden" style={{ background: 'linear-gradient(135deg, hsl(120 25% 96%) 0%, hsl(140 30% 94%) 35%, hsl(160 25% 95%) 70%, hsl(100 20% 96%) 100%)' }}>
        <ScrollArea className="h-full">
          <div className="p-6 lg:p-8 max-w-6xl mx-auto space-y-6">
            {activeView === 'dashboard' ? (
              <>
                {/* ─── Status Bar ──────────────────────────────────────── */}
                <div className="flex flex-wrap items-center gap-3">
                  <div className="backdrop-blur-[16px] bg-card/75 border border-white/[0.18] shadow-sm rounded-xl px-4 py-2 flex items-center gap-2">
                    <Clock className="w-4 h-4 text-primary" />
                    <span className="text-xs text-muted-foreground">Next Run:</span>
                    <span className="text-xs font-medium">
                      {scheduleLoading ? 'Loading...' : (scheduleData?.next_run_time ? new Date(scheduleData.next_run_time).toLocaleString('en-IN', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', timeZoneName: 'short' }) : 'Not scheduled')}
                    </span>
                  </div>
                  <div className="backdrop-blur-[16px] bg-card/75 border border-white/[0.18] shadow-sm rounded-xl px-4 py-2 flex items-center gap-2">
                    {scheduleData?.is_active ? (
                      <CheckCircle className="w-4 h-4 text-emerald-500" />
                    ) : (
                      <Pause className="w-4 h-4 text-amber-500" />
                    )}
                    <Badge variant={scheduleData?.is_active ? 'default' : 'secondary'} className="text-xs">
                      {scheduleLoading ? 'Loading' : (scheduleData?.is_active ? 'Active' : 'Paused')}
                    </Badge>
                  </div>
                  {scheduleData?.cron_expression && (
                    <div className="backdrop-blur-[16px] bg-card/75 border border-white/[0.18] shadow-sm rounded-xl px-4 py-2 flex items-center gap-2">
                      <Calendar className="w-4 h-4 text-muted-foreground" />
                      <span className="text-xs text-muted-foreground">{cronToHuman(scheduleData.cron_expression)}</span>
                    </div>
                  )}
                  <div className="ml-auto">
                    <Button onClick={runAnalysis} disabled={analyzing} className="gap-2 shadow-md shadow-primary/20">
                      {analyzing ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Zap className="w-4 h-4" />
                      )}
                      {analyzing ? 'Analyzing...' : 'Analyze Now'}
                    </Button>
                  </div>
                </div>

                {/* ─── Error Display ───────────────────────────────────── */}
                {error && (
                  <Card className="border-red-200 bg-red-50/80 backdrop-blur-[16px]">
                    <CardContent className="py-3 flex items-center gap-3">
                      <AlertCircle className="w-5 h-5 text-red-500 shrink-0" />
                      <p className="text-sm text-red-700">{error}</p>
                      <Button variant="ghost" size="sm" onClick={() => setError(null)} className="ml-auto shrink-0">
                        <X className="w-4 h-4" />
                      </Button>
                    </CardContent>
                  </Card>
                )}

                {/* ─── Quick Metrics ───────────────────────────────────── */}
                {displayAnalysis && (
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    <MetricCard
                      label="Stocks Tracked"
                      value={stocksArr.length}
                      icon={<BarChart3 className="w-5 h-5 text-primary" />}
                      color="bg-primary/10"
                    />
                    <MetricCard
                      label="Gainers"
                      value={gainersCount}
                      icon={<TrendingUp className="w-5 h-5 text-emerald-600" />}
                      color="bg-emerald-100"
                    />
                    <MetricCard
                      label="Losers"
                      value={losersCount}
                      icon={<TrendingDown className="w-5 h-5 text-red-600" />}
                      color="bg-red-100"
                    />
                    <MetricCard
                      label="Neutral"
                      value={neutralCount}
                      icon={<Minus className="w-5 h-5 text-amber-600" />}
                      color="bg-amber-100"
                    />
                  </div>
                )}

                {/* ─── Analysis Content ────────────────────────────────── */}
                {analyzing && (
                  <Card className="backdrop-blur-[16px] bg-card/75 border border-white/[0.18] shadow-md">
                    <CardContent className="py-12 flex flex-col items-center gap-4">
                      <Loader2 className="w-10 h-10 text-primary animate-spin" />
                      <div className="text-center">
                        <p className="font-semibold">Running Nifty 50 Analysis</p>
                        <p className="text-sm text-muted-foreground mt-1">Researching NSE stocks, gathering news, assessing FII/DII sentiment...</p>
                      </div>
                      <div className="w-48">
                        <Skeleton className="h-2 rounded-full" />
                      </div>
                    </CardContent>
                  </Card>
                )}

                {!analyzing && !displayAnalysis && (
                  <Card className="backdrop-blur-[16px] bg-card/75 border border-white/[0.18] shadow-md">
                    <CardContent className="py-16 flex flex-col items-center gap-4">
                      <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center">
                        <BarChart3 className="w-8 h-8 text-primary" />
                      </div>
                      <div className="text-center">
                        <p className="font-semibold text-lg">Run Your First Nifty 50 Analysis</p>
                        <p className="text-sm text-muted-foreground mt-1 max-w-md">Click "Analyze Now" to get a comprehensive briefing on your Nifty 50 stocks, including NSE price movements, sentiment, FII/DII activity, and key news.</p>
                      </div>
                      <Button onClick={runAnalysis} disabled={analyzing} className="mt-2 gap-2">
                        <Play className="w-4 h-4" />
                        Start Analysis
                      </Button>
                    </CardContent>
                  </Card>
                )}

                {!analyzing && displayAnalysis && (
                  <div className="space-y-6">
                    {/* Executive Summary */}
                    <Card className="backdrop-blur-[16px] bg-card/75 border border-white/[0.18] shadow-md">
                      <CardHeader className="pb-3">
                        <div className="flex items-center justify-between">
                          <CardTitle className="text-base font-semibold flex items-center gap-2">
                            <Activity className="w-4 h-4 text-primary" />
                            Executive Summary
                          </CardTitle>
                          {displayAnalysis?.analysis_date && (
                            <Badge variant="outline" className="text-xs gap-1">
                              <Calendar className="w-3 h-3" />
                              {displayAnalysis.analysis_date}
                            </Badge>
                          )}
                        </div>
                      </CardHeader>
                      <CardContent>
                        <div className="text-sm leading-relaxed">
                          {renderMarkdown(displayAnalysis?.executive_summary ?? '')}
                        </div>
                      </CardContent>
                    </Card>

                    {/* Stock Cards */}
                    <div className="space-y-3">
                      <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider px-1">Nifty 50 Stock Analysis</h3>
                      {Array.isArray(displayAnalysis?.stocks) && displayAnalysis.stocks.map((stock, i) => (
                        <StockCard key={stock?.symbol ?? i} stock={stock} />
                      ))}
                    </div>

                    {/* Market Overview */}
                    {displayAnalysis?.market_overview && (
                      <Card className="backdrop-blur-[16px] bg-card/75 border border-white/[0.18] shadow-md">
                        <CardHeader className="pb-3">
                          <CardTitle className="text-base font-semibold flex items-center gap-2">
                            <TrendingUp className="w-4 h-4 text-primary" />
                            Indian Market Overview
                          </CardTitle>
                        </CardHeader>
                        <CardContent>
                          <div className="text-sm leading-relaxed">
                            {renderMarkdown(displayAnalysis.market_overview)}
                          </div>
                        </CardContent>
                      </Card>
                    )}

                    {/* Email Status */}
                    {displayAnalysis?.email_status && (
                      <Card className="backdrop-blur-[16px] bg-card/75 border border-white/[0.18] shadow-sm">
                        <CardContent className="py-3 flex items-center gap-3">
                          <Mail className="w-4 h-4 text-primary" />
                          <span className="text-sm">{displayAnalysis.email_status}</span>
                        </CardContent>
                      </Card>
                    )}
                  </div>
                )}

                {/* ─── Schedule Management + History Row ───────────────── */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* Schedule Management */}
                  <Card className="backdrop-blur-[16px] bg-card/75 border border-white/[0.18] shadow-md">
                    <CardHeader className="pb-3">
                      <CardTitle className="text-base font-semibold flex items-center gap-2">
                        <Clock className="w-4 h-4 text-primary" />
                        Schedule Management
                      </CardTitle>
                      <CardDescription className="text-xs">Manage your automated daily Nifty 50 analysis</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      {scheduleLoading ? (
                        <div className="space-y-3">
                          <Skeleton className="h-8 rounded-lg" />
                          <Skeleton className="h-8 rounded-lg" />
                          <Skeleton className="h-8 rounded-lg" />
                        </div>
                      ) : (
                        <>
                          <div className="flex items-center justify-between py-2">
                            <div className="space-y-0.5">
                              <p className="text-sm font-medium">Schedule Active</p>
                              <p className="text-xs text-muted-foreground">
                                {scheduleData?.cron_expression ? cronToHuman(scheduleData.cron_expression) : 'Every day at 7:00'} (IST)
                              </p>
                            </div>
                            <Switch
                              checked={scheduleData?.is_active ?? false}
                              onCheckedChange={toggleScheduleStatus}
                              disabled={togglingSchedule || !scheduleData}
                            />
                          </div>
                          <Separator />
                          <div className="flex items-center justify-between">
                            <div className="space-y-0.5">
                              <p className="text-xs text-muted-foreground">Next Run</p>
                              <p className="text-sm font-medium">
                                {scheduleData?.next_run_time
                                  ? new Date(scheduleData.next_run_time).toLocaleString('en-IN', { weekday: 'short', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
                                  : 'N/A'}
                              </p>
                            </div>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={handleTriggerNow}
                              disabled={triggeringSchedule}
                              className="gap-1.5"
                            >
                              {triggeringSchedule ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5" />}
                              Run Now
                            </Button>
                          </div>
                          <Separator />
                          <div className="space-y-2">
                            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Recent Executions</p>
                            {Array.isArray(executionLogs) && executionLogs.length > 0 ? (
                              executionLogs.map((log) => (
                                <LogItem key={log?.id ?? Math.random().toString()} log={log} />
                              ))
                            ) : (
                              <p className="text-xs text-muted-foreground py-2">No execution logs yet.</p>
                            )}
                          </div>
                        </>
                      )}
                    </CardContent>
                  </Card>

                  {/* Analysis History */}
                  <Card className="backdrop-blur-[16px] bg-card/75 border border-white/[0.18] shadow-md">
                    <CardHeader className="pb-3">
                      <CardTitle className="text-base font-semibold flex items-center gap-2">
                        <History className="w-4 h-4 text-primary" />
                        Analysis History
                      </CardTitle>
                      <CardDescription className="text-xs">Past Nifty 50 analysis reports</CardDescription>
                    </CardHeader>
                    <CardContent>
                      {analysisHistory.length > 0 ? (
                        <ScrollArea className="max-h-[300px]">
                          {analysisHistory.slice(0, 10).map((entry, i) => (
                            <HistoryItem
                              key={entry?.date ?? i}
                              entry={entry}
                              onView={() => {
                                setViewingHistory(entry?.data ?? null)
                                setShowSample(false)
                                window.scrollTo({ top: 0, behavior: 'smooth' })
                              }}
                            />
                          ))}
                        </ScrollArea>
                      ) : (
                        <div className="py-8 text-center">
                          <History className="w-8 h-8 text-muted-foreground/40 mx-auto mb-2" />
                          <p className="text-xs text-muted-foreground">No analysis history yet.</p>
                          <p className="text-xs text-muted-foreground mt-1">Run an analysis to start building history.</p>
                        </div>
                      )}
                    </CardContent>
                    {viewingHistory && (
                      <CardFooter className="pt-0">
                        <Button variant="ghost" size="sm" onClick={() => setViewingHistory(null)} className="gap-1.5 text-xs w-full">
                          <X className="w-3.5 h-3.5" />
                          Clear history view
                        </Button>
                      </CardFooter>
                    )}
                  </Card>
                </div>
              </>
            ) : (
              /* ─── Settings View ──────────────────────────────────────── */
              <div className="space-y-6 max-w-2xl">
                <div>
                  <h2 className="text-xl font-bold tracking-tight">Settings</h2>
                  <p className="text-sm text-muted-foreground mt-1">Configure your Nifty 50 watchlist and delivery preferences.</p>
                </div>

                {/* Stock Watchlist */}
                <Card className="backdrop-blur-[16px] bg-card/75 border border-white/[0.18] shadow-md">
                  <CardHeader>
                    <CardTitle className="text-base font-semibold flex items-center gap-2">
                      <BarChart3 className="w-4 h-4 text-primary" />
                      Nifty 50 Watchlist
                    </CardTitle>
                    <CardDescription className="text-xs">Add Nifty 50 ticker symbols (NSE) to track in your daily briefing.</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex gap-2">
                      <Input
                        placeholder="Enter symbol (e.g., SBIN)"
                        value={newSymbol}
                        onChange={(e) => setNewSymbol(e.target.value.toUpperCase())}
                        onKeyDown={(e) => { if (e.key === 'Enter') addSymbol() }}
                        className="flex-1"
                        maxLength={15}
                      />
                      <Button onClick={addSymbol} className="gap-1.5">
                        <Plus className="w-4 h-4" />
                        Add
                      </Button>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {watchlist.map((sym) => (
                        <Badge key={sym} variant="secondary" className="gap-1.5 px-3 py-1.5 text-sm">
                          {sym}
                          <button onClick={() => removeSymbol(sym)} className="ml-1 hover:text-destructive transition-colors">
                            <X className="w-3 h-3" />
                          </button>
                        </Badge>
                      ))}
                      {watchlist.length === 0 && (
                        <p className="text-xs text-muted-foreground">No symbols added. Add at least one Nifty 50 stock to track.</p>
                      )}
                    </div>
                  </CardContent>
                </Card>

                {/* Delivery Settings */}
                <Card className="backdrop-blur-[16px] bg-card/75 border border-white/[0.18] shadow-md">
                  <CardHeader>
                    <CardTitle className="text-base font-semibold flex items-center gap-2">
                      <Mail className="w-4 h-4 text-primary" />
                      Delivery Settings
                    </CardTitle>
                    <CardDescription className="text-xs">Configure where to receive your morning briefing.</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="email-input" className="text-sm">Email Address</Label>
                      <Input
                        id="email-input"
                        type="email"
                        placeholder="your@email.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                      />
                    </div>
                    <Separator />
                    <div className="flex items-center gap-3">
                      <Clock className="w-4 h-4 text-muted-foreground" />
                      <div>
                        <p className="text-sm font-medium">Daily Delivery Schedule</p>
                        <p className="text-xs text-muted-foreground">
                          {scheduleData?.cron_expression ? cronToHuman(scheduleData.cron_expression) : 'Every day at 7:00'} (Asia/Kolkata)
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Settings Error/Success */}
                {settingsError && (
                  <div className="flex items-center gap-2 text-sm text-red-600">
                    <AlertCircle className="w-4 h-4" />
                    {settingsError}
                  </div>
                )}
                {settingsSaved && (
                  <div className="flex items-center gap-2 text-sm text-emerald-600">
                    <CheckCircle className="w-4 h-4" />
                    Settings saved successfully.
                  </div>
                )}

                {/* Action Buttons */}
                <div className="flex gap-3">
                  <Button onClick={saveSettings} className="gap-2">
                    <CheckCircle className="w-4 h-4" />
                    Save Settings
                  </Button>
                  <Button variant="outline" onClick={runAnalysis} disabled={analyzing} className="gap-2">
                    {analyzing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                    {analyzing ? 'Running...' : 'Test Analysis'}
                  </Button>
                </div>
              </div>
            )}
          </div>
        </ScrollArea>
      </main>
    </div>
  )
}
