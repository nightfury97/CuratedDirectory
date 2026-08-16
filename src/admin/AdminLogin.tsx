import { useState } from 'react'
import { adminLogin, setAdminToken } from '../api'

interface Props {
  onSuccess: () => void
}

export default function AdminLogin({ onSuccess }: Props) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const res = await adminLogin(username, password)
      setAdminToken(res.token)
      onSuccess()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="admin-login">
      <div className="admin-login__card">
        <p className="admin-login__kicker">Restricted</p>
        <h1 className="admin-login__title">Editor&rsquo;s desk</h1>
        <p className="admin-login__lede">
          Sign in to manage the index — approve submissions, edit entries, and keep the list
          curated.
        </p>
        <form className="admin-login__form" onSubmit={handleSubmit}>
          <div className="submit__field">
            <label htmlFor="admin-username">Username</label>
            <input
              id="admin-username"
              type="text"
              autoComplete="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
            />
          </div>
          <div className="submit__field">
            <label htmlFor="admin-password">Password</label>
            <input
              id="admin-password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>
          {error && <p className="submit__status is-error">{error}</p>}
          <button className="submit__btn" type="submit" disabled={loading}>
            {loading ? 'Signing in…' : 'Sign in'}
          </button>
        </form>
        <a className="admin-login__back" href="/">
          ← Back to the index
        </a>
      </div>
    </div>
  )
}
