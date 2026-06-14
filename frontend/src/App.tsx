import { Routes, Route, Navigate } from 'react-router-dom'
import { useState, useEffect, useCallback } from 'react'
import SignIn from './pages/SignIn'
import SignUp from './pages/SignUp'
import Home from './pages/Home'
import Drawing from './pages/Drawing'
import Thread from './pages/Thread'
import { getMe } from './api'

export default function App() {
  const [user, setUser] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    getMe()
      .then((data) => setUser(data.username))
      .catch(() => setUser(null))
      .finally(() => setLoading(false))
  }, [])

  const handleSignout = useCallback(() => setUser(null), [])

  if (loading) return <div className="loading-screen">Loading...</div>

  return (
    <Routes>
      <Route path="/" element={user ? <Navigate to="/home" /> : <SignIn onAuth={setUser} />} />
      <Route path="/signup" element={user ? <Navigate to="/home" /> : <SignUp onAuth={setUser} />} />
      <Route path="/home" element={user ? <Home user={user} onSignout={handleSignout} /> : <Navigate to="/" />} />
      <Route path="/drawing" element={user ? <Drawing user={user} /> : <Navigate to="/" />} />
      <Route path="/drawing/:threadId" element={user ? <Drawing user={user} /> : <Navigate to="/" />} />
      <Route path="/thread/:id" element={user ? <Thread user={user} /> : <Navigate to="/" />} />
      <Route path="*" element={<Navigate to="/" />} />
    </Routes>
  )
}
