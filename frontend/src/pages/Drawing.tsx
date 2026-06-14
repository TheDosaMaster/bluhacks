import { useState, useEffect, useRef, FormEvent, ChangeEvent } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { createThread, replyToThread, getThread, Thread } from '../api'

const COLORS = ['#000000', '#FF0000', '#00AA00', '#0000FF', '#FFAA00', '#FF00FF']

interface Props {
  user: string
}

export default function Drawing({ user: _user }: Props) {
  const { threadId } = useParams<{ threadId: string }>()
  const navigate = useNavigate()
  const isReply = Boolean(threadId)

  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [drawing, setDrawing] = useState(false)
  const [mode, setMode] = useState<'pen' | 'eraser'>('pen')
  const [color, setColor] = useState('#000000')
  const [brushSize, setBrushSize] = useState(3)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [opDrawing, setOpDrawing] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (isReply && threadId) {
      getThread(Number(threadId))
        .then((data: { thread: Thread }) => {
          const op = data.thread.posts?.[0]?.whiteboard_data
          if (op) setOpDrawing(op)
        })
        .catch(() => navigate('/home'))
    }
  }, [threadId, isReply, navigate])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    canvas.width = 900
    canvas.height = 400
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
  }, [])

  useEffect(() => {
    if (!opDrawing || !canvasRef.current) return
    const img = new Image()
    img.onload = () => {
      const ctx = canvasRef.current!.getContext('2d')
      if (!ctx) return
      ctx.globalAlpha = 0.45
      ctx.drawImage(img, 0, 0, 900, 400)
      ctx.globalAlpha = 1.0
    }
    img.src = opDrawing
  }, [opDrawing])

  const getCanvasPos = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!
    const rect = canvas.getBoundingClientRect()
    return {
      x: (e.clientX - rect.left) * (canvas.width / rect.width),
      y: (e.clientY - rect.top) * (canvas.height / rect.height),
    }
  }

  const startDrawing = (e: React.MouseEvent<HTMLCanvasElement>) => {
    setDrawing(true)
    const ctx = canvasRef.current?.getContext('2d')
    if (!ctx) return
    const pos = getCanvasPos(e)
    ctx.beginPath()
    ctx.moveTo(pos.x, pos.y)
  }

  const stopDrawing = () => {
    setDrawing(false)
    const ctx = canvasRef.current?.getContext('2d')
    if (ctx) ctx.beginPath()
  }

  const draw = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!drawing) return
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const pos = getCanvasPos(e)

    ctx.lineWidth = brushSize
    ctx.globalCompositeOperation = mode === 'eraser' ? 'destination-out' : 'source-over'
    if (mode === 'pen') ctx.strokeStyle = color

    ctx.lineTo(pos.x, pos.y)
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(pos.x, pos.y)
  }

  const handleImageUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const reader = new FileReader()
    reader.onload = (event) => {
      const img = new Image()
      img.onload = () => {
        let { width, height } = img
        const maxW = canvas.width * 0.8
        const maxH = canvas.height * 0.8
        if (width > maxW) { height *= maxW / width; width = maxW }
        if (height > maxH) { width *= maxH / height; height = maxH }
        const x = (canvas.width / 2) - (width / 2)
        const y = (canvas.height / 2) - (height / 2)
        ctx.globalCompositeOperation = 'source-over'
        ctx.drawImage(img, x, y, width, height)
      }
      img.src = event.target!.result as string
    }
    reader.readAsDataURL(file)
  }

  const clearCanvas = () => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.clearRect(0, 0, canvas.width, canvas.height)
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    const canvas = canvasRef.current
    if (!canvas) return
    const whiteboardData = canvas.toDataURL('image/png')
    setSubmitting(true)
    try {
      if (isReply && threadId) {
        await replyToThread(Number(threadId), { description, whiteboard_data: whiteboardData })
        navigate(`/thread/${threadId}`)
      } else {
        const data = await createThread({ title, description, whiteboard_data: whiteboardData })
        navigate(`/thread/${data.thread.id}`)
      }
    } catch {
      alert('Failed to save. Try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="drawing-page">
      <div className="drawing-container">
        <h1>{isReply ? 'Draw a Reply' : 'Create a New Thread'}</h1>
        <p className="subtitle">
          {isReply ? 'Add your drawing and a description to the thread' : 'Draw your ideas and share them with the community'}
        </p>

        <div className="toolbar">
          <div className="tools-group">
            <button className={mode === 'pen' ? 'active' : ''} onClick={() => setMode('pen')}>Pen</button>
            <button className={mode === 'eraser' ? 'active' : ''} onClick={() => setMode('eraser')}>Eraser</button>
            <label className="image-upload-label">
              +
              <input type="file" accept="image/*" onChange={handleImageUpload} style={{ display: 'none' }} />
            </label>
          </div>

          <div className="tools-divider" />

          <div className="tools-group">
            <label style={{ margin: 0, fontWeight: 400, fontSize: 13 }}>Size:</label>
            <input type="range" min="1" max="50" value={brushSize} onChange={(e) => setBrushSize(Number(e.target.value))} style={{ width: 100 }} />
            <span className="size-label">{brushSize}px</span>
          </div>

          <div className="tools-divider" />

          <div className="color-picker">
            <span style={{ fontSize: 13, fontWeight: 500 }}>Color:</span>
            {COLORS.map((c) => (
              <div
                key={c}
                className={`color-option ${color === c ? 'selected' : ''}`}
                style={{ background: c }}
                onClick={() => { setColor(c); setMode('pen') }}
              />
            ))}
          </div>

          <div className="tools-divider" />

          <button onClick={clearCanvas}>Clear</button>
        </div>

        <canvas
          ref={canvasRef}
          onMouseDown={startDrawing}
          onMouseMove={draw}
          onMouseUp={stopDrawing}
          onMouseOut={stopDrawing}
        />

        <form onSubmit={handleSubmit}>
          {!isReply && (
            <div className="form-group">
              <label>Thread Title *</label>
              <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Give your thread a title..." required />
            </div>
          )}
          <div className="form-group">
            <label>Description</label>
            <textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder={isReply ? 'Write your reply...' : 'Add a description for your thread...'} />
          </div>
          <div className="button-group">
            <button type="button" className="btn-cancel" onClick={() => navigate('/home')}>Cancel</button>
            <button type="submit" className="btn-submit" disabled={submitting}>
              {submitting ? 'Saving...' : isReply ? 'Post Reply' : 'Create Thread'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
