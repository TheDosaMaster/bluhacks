import { FormEvent, useState } from 'react'
import { Link } from 'react-router-dom'
import { signup } from '../api'
import GoogleSignIn from '../components/GoogleSignIn'

interface Props {
  onAuth: (username: string) => void
}

export default function SignUp({ onAuth }: Props) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    if (password.length < 4) {
      setError('Password must be at least 4 characters')
      return
    }
    setLoading(true)
    try {
      const data = await signup(username, password)
      onAuth(data.username)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign up failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-container">
      <div className="auth-card">
        <h2>Get Started</h2>
        <p className="subtitle">Create your account to continue</p>

        {error && <div className="error-message">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="input-group">
            <label>Username</label>
            <input type="text" value={username} onChange={(e) => setUsername(e.target.value)} required />
          </div>
          <div className="input-group">
            <label>Password</label>
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          </div>
          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? 'Creating Account...' : 'Create Account'}
          </button>
        </form>

        <div className="auth-divider">or</div>

        <GoogleSignIn onSuccess={onAuth} />

        <div className="footer-links">
          Already have an account? <Link to="/">Sign In</Link>
        </div>
      </div>
    </div>
  )
}
