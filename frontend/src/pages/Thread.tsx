import { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import { getThread, Thread as ThreadType } from '../api'

interface Props {
  user: string
}

export default function Thread({ user: _user }: Props) {
  const { id } = useParams<{ id: string }>()
  const [thread, setThread] = useState<ThreadType | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!id) return
    getThread(Number(id))
      .then((data) => setThread(data.thread))
      .catch(() => setError('Thread not found'))
  }, [id])

  if (error) {
    return (
      <div className="page" style={{ padding: 40, textAlign: 'center', color: '#888' }}>
        <p>{error}</p>
        <Link to="/home" className="back-btn">back to home</Link>
      </div>
    )
  }

  if (!thread) {
    return <div className="loading-screen">Loading...</div>
  }

  const posts = thread.posts || []
  const op = posts[0]
  const replies = posts.slice(1)

  return (
    <div className="thread-page">
      <div className="page" style={{ maxWidth: 720, margin: '0 auto', padding: '40px 24px 80px' }}>
        <div className="topbar" style={{ marginBottom: 36 }}>
          <Link to="/home" className="back-btn">back to home</Link>
        </div>

        {op && (
          <>
            <div className="thread-title-bar">
              <div className="thread-label">thread</div>
              <h1 className="thread-title">{thread.title}</h1>
            </div>

            <div className="op-post">
              <div className="post-header">
                <div className="avatar">{op.username?.[0]?.toUpperCase() || '?'}</div>
                <div className="post-meta">
                  <span className="post-author">{op.username}</span>
                  <span className="op-badge">original poster</span>
                </div>
              </div>
              {op.description && <p className="post-body">{op.description}</p>}
              {op.whiteboard_data && (
                <div className="post-drawing">
                  <img src={op.whiteboard_data} alt="Drawing" />
                </div>
              )}
            </div>
          </>
        )}

        <div className="replies-section">
          {replies.length > 0 ? (
            replies.map((post, i) => (
              <div key={i} className="reply-wrapper">
                <div className="reply-post">
                  <div className="post-header">
                    <div className="avatar reply-avatar">{post.username?.[0]?.toUpperCase() || '?'}</div>
                    <div className="post-meta">
                      <span className="post-author">{post.username}</span>
                    </div>
                  </div>
                  {post.description && <p className="post-body">{post.description}</p>}
                  {post.whiteboard_data && (
                    <div className="post-drawing">
                      <img src={post.whiteboard_data} alt="Drawing" />
                    </div>
                  )}
                </div>
              </div>
            ))
          ) : (
            <p className="empty-replies">no replies yet — be the first!</p>
          )}

          <div className="reply-cta">
            <Link className="reply-btn" to={`/drawing/${id}`}>
              draw a reply
            </Link>
          </div>
        </div>

        {thread.gemini_response && (
          <div className="gemini-box">
            <div className="gemini-header">
              <div className="gemini-icon">G</div>
              <span className="gemini-label">Gemini Response</span>
            </div>
            <div className="gemini-body">{thread.gemini_response}</div>
          </div>
        )}
      </div>
    </div>
  )
}
