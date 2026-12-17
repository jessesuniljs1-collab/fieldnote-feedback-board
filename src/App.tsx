import { useEffect, useMemo, useState } from 'react'
import { Search, SlidersHorizontal, Trash2, Undo2, Send, MessageSquareText, ArrowUpDown, Copy, Check } from 'lucide-react'
import './App.css'

type Category = 'UI' | 'Performance' | 'Feature Request' | 'Bug'
type Feedback = { id: string; text: string; category: Category; createdAt: string }

const STORAGE_KEY = 'fieldnote-feedback'
const CATEGORIES: Array<Category | 'All'> = ['All', 'UI', 'Performance', 'Feature Request', 'Bug']
const seedFeedback: Feedback[] = [
  { id: 'seed-1', text: 'The mobile navigation should keep the current section visible while scrolling.', category: 'UI', createdAt: '2026-12-17T09:18:00.000Z' },
  { id: 'seed-2', text: 'The project overview takes too long to load when there are several attachments.', category: 'Performance', createdAt: '2026-12-17T08:42:00.000Z' },
  { id: 'seed-3', text: 'Add a quick filter to show only items assigned to me.', category: 'Feature Request', createdAt: '2026-12-17T07:55:00.000Z' },
  { id: 'seed-4', text: 'Saving an edited note twice creates a duplicate entry.', category: 'Bug', createdAt: '2026-12-16T16:20:00.000Z' },
]

function readFeedback(): Feedback[] {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    return stored ? JSON.parse(stored) : seedFeedback
  } catch { return seedFeedback }
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }).format(new Date(value))
}

export default function App() {
  const [feedback, setFeedback] = useState<Feedback[]>(readFeedback)
  const [text, setText] = useState('')
  const [category, setCategory] = useState<Category>('UI')
  const [activeCategory, setActiveCategory] = useState<Category | 'All'>('All')
  const [search, setSearch] = useState('')
  const [error, setError] = useState('')
  const [deleted, setDeleted] = useState<Feedback | null>(null)
  const [sort, setSort] = useState<'newest' | 'oldest'>('newest')
  const [copiedId, setCopiedId] = useState<string | null>(null)

  useEffect(() => { localStorage.setItem(STORAGE_KEY, JSON.stringify(feedback)) }, [feedback])
  useEffect(() => {
    const focusSearch = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        document.getElementById('search')?.focus()
      }
    }
    window.addEventListener('keydown', focusSearch)
    return () => window.removeEventListener('keydown', focusSearch)
  }, [])
  useEffect(() => {
    if (!deleted) return
    const timer = window.setTimeout(() => setDeleted(null), 7000)
    return () => window.clearTimeout(timer)
  }, [deleted])

  const visible = useMemo(() => {
    const query = search.trim().toLowerCase()
    return [...feedback]
      .filter((item) => activeCategory === 'All' || item.category === activeCategory)
      .filter((item) => !query || item.text.toLowerCase().includes(query) || item.category.toLowerCase().includes(query))
      .sort((a, b) => sort === 'newest'
        ? new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        : new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
  }, [feedback, activeCategory, search, sort])

  const categoryCount = (option: Category | 'All') =>
    option === 'All' ? feedback.length : feedback.filter((item) => item.category === option).length

  const copyFeedback = async (item: Feedback) => {
    await navigator.clipboard.writeText(item.text)
    setCopiedId(item.id)
    window.setTimeout(() => setCopiedId((id) => id === item.id ? null : id), 1600)
  }

  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    const cleanText = text.trim()
    if (!cleanText) { setError('Write a short note before submitting.'); return }
    if (cleanText.length > 500) { setError('Keep feedback to 500 characters or fewer.'); return }
    setFeedback((items) => [{ id: crypto.randomUUID(), text: cleanText, category, createdAt: new Date().toISOString() }, ...items])
    setText('')
    setError('')
  }

  const remove = (item: Feedback) => { setDeleted(item); setFeedback((items) => items.filter((entry) => entry.id !== item.id)) }
  const undo = () => { if (!deleted) return; setFeedback((items) => [deleted, ...items]); setDeleted(null) }
  const clearControls = () => { setSearch(''); setActiveCategory('All') }

  return (
    <div className="app-shell">
      <header className="topbar">
        <a className="brand" href="#" aria-label="Fieldnote home"><span className="brand-mark" aria-hidden="true">F</span><span>Fieldnote</span></a>
        <span className="workshop">DataArt × CHRIST University</span>
      </header>
      <main>
        <section className="page-heading">
          <div><p className="context">Workshop board</p><h1>Product feedback</h1></div>
          <div className="heading-summary" aria-live="polite">
            <div><strong>{feedback.length}</strong><span>Total notes</span></div>
            <div><strong>{CATEGORIES.slice(1).filter((category) => categoryCount(category)).length}</strong><span>Active categories</span></div>
          </div>
        </section>
        <div className="workspace">
          <aside className="composer-panel">
            <form onSubmit={submit} noValidate>
              <div className="composer-heading"><MessageSquareText size={18} aria-hidden="true" /><h2>Add feedback</h2></div>
              <label htmlFor="feedback-text">Feedback</label>
              <textarea id="feedback-text" value={text} maxLength={500} onChange={(event) => { setText(event.target.value); if (error) setError('') }} placeholder="Share a specific observation or idea…" aria-describedby="character-count feedback-error" />
              <div className="composer-meta"><span id="character-count" className={text.length > 450 ? 'near-limit' : ''}>{text.length} / 500</span>{error && <span id="feedback-error" className="error" role="alert">{error}</span>}</div>
              <fieldset>
                <legend>Category</legend>
                <div className="category-options">
                  {(['UI', 'Performance', 'Feature Request', 'Bug'] as Category[]).map((option) => (
                    <label key={option} className={category === option ? 'selected' : ''}><input type="radio" name="category" value={option} checked={category === option} onChange={() => setCategory(option)} />{option}</label>
                  ))}
                </div>
              </fieldset>
              <button className="submit-button" type="submit">Submit feedback <Send size={16} aria-hidden="true" /></button>
            </form>
          </aside>

          <section className="board" aria-labelledby="board-title">
            <div className="board-toolbar">
              <h2 id="board-title">All feedback</h2>
              <div className="search-wrap"><Search size={17} aria-hidden="true" /><label className="sr-only" htmlFor="search">Search feedback</label><input id="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search feedback" />{search && <button type="button" onClick={() => setSearch('')} aria-label="Clear search">×</button>}</div>
            </div>
            <div className="filters" aria-label="Filter feedback by category"><SlidersHorizontal size={16} aria-hidden="true" />{CATEGORIES.map((option) => <button type="button" key={option} className={activeCategory === option ? 'active' : ''} aria-pressed={activeCategory === option} onClick={() => setActiveCategory(option)}>{option}<span>{categoryCount(option)}</span></button>)}</div>
            <div className="results-line">
              <span>{visible.length} {visible.length === 1 ? 'result' : 'results'}</span>
              <div className="result-actions">
                {(search || activeCategory !== 'All') && <button type="button" onClick={clearControls}>Clear filters</button>}
                <label className="sort-control"><ArrowUpDown size={14} aria-hidden="true" /><span className="sr-only">Sort feedback</span><select value={sort} onChange={(event) => setSort(event.target.value as 'newest' | 'oldest')}><option value="newest">Newest first</option><option value="oldest">Oldest first</option></select></label>
              </div>
            </div>
            <div className="feedback-list" aria-live="polite">
              {visible.length ? visible.map((item) => (
                <article className="feedback-card" key={item.id}>
                  <div className="card-main"><p>{item.text}</p><div className="card-meta"><span className={`category category-${item.category.toLowerCase().replace(' ', '-')}`}>{item.category}</span><time dateTime={item.createdAt}>{formatDate(item.createdAt)}</time></div></div>
                  <div className="card-actions">
                    <button className="icon-button" type="button" onClick={() => copyFeedback(item)} aria-label={`Copy feedback: ${item.text}`}>{copiedId === item.id ? <Check size={16} /> : <Copy size={16} />}</button>
                    <button className="delete-button" type="button" onClick={() => remove(item)} aria-label={`Delete feedback: ${item.text}`}><Trash2 size={17} aria-hidden="true" /></button>
                  </div>
                </article>
              )) : (
                <div className="empty-state"><MessageSquareText size={24} aria-hidden="true" /><h3>{feedback.length ? 'No matching feedback' : 'No feedback yet'}</h3><p>{feedback.length ? 'Try another keyword or clear your category filter.' : 'Add the first note using the feedback form.'}</p>{feedback.length > 0 && <button type="button" onClick={clearControls}>Clear search and filters</button>}</div>
              )}
            </div>
          </section>
        </div>
      </main>
      {deleted && <div className="undo-toast" role="status"><span>Feedback deleted</span><button type="button" onClick={undo}><Undo2 size={16} aria-hidden="true" /> Undo</button></div>}
    </div>
  )
}
