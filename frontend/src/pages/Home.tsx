import { useState, useEffect, useRef, FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { getThreads, searchThreads, signout, Thread } from '../api'

interface Props {
  user: string
  onSignout: () => void
}

export default function Home({ user, onSignout }: Props) {
  const [threads, setThreads] = useState<Thread[]>([])
  const [results, setResults] = useState<Thread[] | null>(null)
  const [query, setQuery] = useState('')
  const [dropdownOpen, setDropdownOpen] = useState(false)
  const dropdownRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    getThreads().then((data) => setThreads(data.threads)).catch(() => {})
  }, [])

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [])

  const handleSearch = async (e: FormEvent) => {
    e.preventDefault()
    if (!query.trim()) {
      setResults(null)
      return
    }
    try {
      const data = await searchThreads(query)
      setResults(data.results)
    } catch {
      setResults([])
    }
  }

  const handleSignout = async () => {
    await signout()
    onSignout()
  }

  const displayThreads = results !== null ? results : threads

  return (
    <div className="page">
      <div className="topbar" ref={dropdownRef} style={{ position: 'relative' }}>
        <button className="profile-btn" onClick={() => setDropdownOpen(!dropdownOpen)}>
          <span className="profile-avatar">{user[0].toUpperCase()}</span>
          {user}
        </button>
        {dropdownOpen && (
          <div className="dropdown">
            <Link to="/home">Home</Link>
            <Link to="/drawing">Create Thread</Link>
            <a href="#" className="signout" onClick={(e) => { e.preventDefault(); handleSignout(); }}>Sign Out</a>
          </div>
        )}
      </div>

      <section className="upper">
        <aside className="nav">
          <h4>Menu</h4>
          <ul>
            <li><Link to="/home" className="active">Home</Link></li>
            <li><Link to="/drawing">New Thread</Link></li>
            {threads.length > 0 && (
              <>
                <li className="nav-threads-header">Threads</li>
                {threads.slice(0, 6).map((t) => (
                  <li key={t.id}><Link to={`/thread/${t.id}`}>{t.title.length > 20 ? t.title.slice(0, 20) + '...' : t.title}</Link></li>
                ))}
              </>
            )}
          </ul>
        </aside>

        <div className="feed">
          <Link className="feed-create" to="/drawing">+ create thread</Link>

          {results !== null && (
            <div className="search-results-header">Search results</div>
          )}

          {displayThreads.length > 0 ? (
            displayThreads.map((thread) => (
              <Link key={thread.id} className="card-link" to={`/thread/${thread.id}`}>
                <div className="card">
                  <div>
                    <h3>{thread.title}</h3>
                    <p>by {thread.posts?.[0]?.username || 'unknown'} &bull; {thread.posts?.length || 0} post{(thread.posts?.length || 0) !== 1 ? 's' : ''}</p>
                  </div>
                  <div className="sketch">
                    {thread.posts?.[0]?.whiteboard_data ? (
                      <img src={thread.posts[0].whiteboard_data} alt="Sketch" />
                    ) : (
                      <span className="sketch-placeholder">✏️</span>
                    )}
                  </div>
                </div>
              </Link>
            ))
          ) : (
            <div className="empty-state">
              {results !== null ? 'No threads found matching your search.' : 'No threads yet — be the first to create one!'}
            </div>
          )}
        </div>

        <aside className="right">
          <div className="search">
            <form onSubmit={handleSearch} style={{ display: 'flex', alignItems: 'center', gap: 8, width: '100%' }}>
              <div className="search-icon" aria-hidden={true} />
              <input
                type="text"
                placeholder="Search threads..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="search-input"
              />
            </form>
          </div>

          <div className="recent">
            <h4>Recent</h4>
            {threads.length > 0 ? (
              threads.slice(0, 3).map((thread) => (
                <Link key={thread.id} to={`/thread/${thread.id}`} className="mini-card-link">
                  <div className="mini-card">
                    <div>
                      <h5>{thread.title}</h5>
                      <p>{thread.posts?.[0]?.username || ''}</p>
                    </div>
                    <div className="sketch">
                      {thread.posts?.[0]?.whiteboard_data ? (
                        <img src={thread.posts[0].whiteboard_data} alt="Sketch" />
                      ) : (
                        <span>✏️</span>
                      )}
                    </div>
                  </div>
                </Link>
              ))
            ) : (
              <p className="nothing-yet">Nothing yet</p>
            )}
          </div>
        </aside>

        <div className="divider-pill" />
      </section>
    </div>
  )
}
