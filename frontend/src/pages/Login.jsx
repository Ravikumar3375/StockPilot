
import { useState } from 'react'
import {
  Boxes,
  Package,
  BarChart3,
  ShieldCheck,
  ArrowRight,
  Mail,
  Lock,
  User,
  Eye,
  EyeOff,
  CheckCircle2
} from 'lucide-react'
import api from '../services/api'

export default function Login({ onLogin }) {
  const [mode, setMode] = useState('register')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const hasLength = password.length >= 8
  const hasNumber = /\d/.test(password)
  const hasSpecial = /[^A-Za-z0-9\s]/.test(password)
  const passwordsMatch =
    password.length > 0 && password === confirmPassword

  function changeMode(nextMode) {
    setMode(nextMode)
    setError('')
    setMessage('')
    setPassword('')
    setConfirmPassword('')
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setMessage('')

    if (mode === 'register') {
      if (!hasLength || !hasNumber || !hasSpecial) {
        setError('Please meet all password requirements.')
        return
      }

      if (password !== confirmPassword) {
        setError('Passwords do not match.')
        return
      }
    }

    setLoading(true)

    try {
      if (mode === 'register') {
        await api.post('/auth/register', {
          name,
          email,
          password
        })

        setMode('login')
        setPassword('')
        setConfirmPassword('')
        setMessage('Account created successfully! Please sign in.')
      } else {
        const formData = new URLSearchParams()
        formData.append('username', email)
        formData.append('password', password)

        const response = await api.post('/auth/login', formData, {
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded'
          }
        })

        localStorage.setItem(
          'stockpilot_token',
          response.data.access_token
        )

        onLogin()
      }
    } catch (err) {
      const detail = err.response?.data?.detail

      setError(
        typeof detail === 'string'
          ? detail
          : Array.isArray(detail)
            ? detail.map(item => item.msg).join(', ')
            : 'Something went wrong. Please try again.'
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="landing-page">

      <nav className="landing-navbar">
        <a href="#" className="landing-brand">
          <div className="landing-brand-icon">
            <Boxes size={25} />
          </div>
          <span>StockPilot</span>
        </a>

        <div className="landing-nav-actions">
          <span>Already have an account?</span>
          <button onClick={() => changeMode('login')}>
            Sign In
          </button>
        </div>
      </nav>

      <main className="landing-main">

        <section className="landing-hero">
          <div className="hero-badge">
            <ShieldCheck size={15} />
            Smart Inventory Management
          </div>

          <h1>
            Take control of your
            <span> inventory and orders.</span>
          </h1>

          <p>
            Manage products, track stock, handle purchase and sales
            orders, and keep your business running smoothly with StockPilot.
          </p>

          <div className="hero-features">
            <div>
              <Package size={19} />
              <span>Inventory Tracking</span>
            </div>
            <div>
              <BarChart3 size={19} />
              <span>Business Insights</span>
            </div>
            <div>
              <ShieldCheck size={19} />
              <span>Secure Access</span>
            </div>
          </div>

          <div className="hero-visual">
            <div className="visual-glow"></div>
            <div className="visual-card">
              <div className="visual-card-header">
                <div>
                  <span className="visual-small">INVENTORY OVERVIEW</span>
                  <h3>Your business at a glance</h3>
                </div>
                <div className="visual-icon">
                  <Boxes size={23} />
                </div>
              </div>

              <div className="visual-stats">
                <div>
                  <span>Total Products</span>
                  <strong>Manage</strong>
                  <small>All your products in one place</small>
                </div>
                <div>
                  <span>Stock Monitoring</span>
                  <strong>Track</strong>
                  <small>Stay ahead of low stock</small>
                </div>
              </div>

              <div className="visual-bottom">
                <span className="visual-dot"></span>
                Your inventory, organized and under control.
              </div>
            </div>
          </div>
        </section>

        <section className="auth-section">
          <div className="auth-card">

            <div className="auth-card-heading">
              <h2>
                {mode === 'register'
                  ? 'Create your account'
                  : 'Welcome back'}
              </h2>
              <p>
                {mode === 'register'
                  ? 'Get started with your own StockPilot account.'
                  : 'Sign in to continue to your workspace.'}
              </p>
            </div>

            <div className="auth-tabs">
              <button
                type="button"
                className={mode === 'login' ? 'active' : ''}
                onClick={() => changeMode('login')}
              >
                Sign In
              </button>
              <button
                type="button"
                className={mode === 'register' ? 'active' : ''}
                onClick={() => changeMode('register')}
              >
                Create Account
              </button>
            </div>

            <form onSubmit={handleSubmit}>

              {mode === 'register' && (
                <>
                  <label>Full Name</label>
                  <div className="landing-input">
                    <User size={18} />
                    <input
                      type="text"
                      placeholder="Enter your full name"
                      value={name}
                      onChange={e => setName(e.target.value)}
                      minLength={2}
                      maxLength={100}
                      required
                    />
                  </div>
                </>
              )}

              <label>Email Address</label>
              <div className="landing-input">
                <Mail size={18} />
                <input
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  required
                />
              </div>

              <label>Password</label>
              <div className="landing-input">
                <Lock size={18} />
                <input
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Enter your password"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  maxLength={128}
                  required
                />
                <button
                  type="button"
                  className="landing-eye"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>

              {mode === 'register' && (
                <>
                  <label>Confirm Password</label>
                  <div className="landing-input">
                    <Lock size={18} />
                    <input
                      type={showConfirm ? 'text' : 'password'}
                      placeholder="Re-enter your password"
                      value={confirmPassword}
                      onChange={e => setConfirmPassword(e.target.value)}
                      maxLength={128}
                      required
                    />
                    <button
                      type="button"
                      className="landing-eye"
                      onClick={() => setShowConfirm(!showConfirm)}
                      aria-label="Toggle confirm password visibility"
                    >
                      {showConfirm ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>

                  {confirmPassword && (
                    <div className={`password-match ${passwordsMatch ? 'matched' : ''}`}>
                      {passwordsMatch
                        ? '✓ Passwords match'
                        : 'Passwords do not match'}
                    </div>
                  )}

                  <div className="landing-password-rules">
                    <p>Password requirements</p>
                    <span className={hasLength ? 'valid' : ''}>
                      <CheckCircle2 size={14} />
                      At least 8 characters
                    </span>
                    <span className={hasNumber ? 'valid' : ''}>
                      <CheckCircle2 size={14} />
                      At least one number
                    </span>
                    <span className={hasSpecial ? 'valid' : ''}>
                      <CheckCircle2 size={14} />
                      At least one special character
                    </span>
                  </div>
                </>
              )}

              {error && <div className="landing-error">{error}</div>}
              {message && <div className="landing-success">{message}</div>}

              <button
                type="submit"
                className="landing-submit"
                disabled={
                  loading ||
                  (mode === 'register' &&
                    (!hasLength || !hasNumber || !hasSpecial || !passwordsMatch))
                }
              >
                {loading
                  ? 'Please wait...'
                  : mode === 'register'
                    ? 'Create My Account'
                    : 'Sign In'}

                {!loading && <ArrowRight size={18} />}
              </button>
            </form>

            <div className="auth-security">
              <ShieldCheck size={15} />
              Your account is protected with secure authentication.
            </div>

          </div>
        </section>

      </main>

      <footer className="landing-footer">
        © 2026 StockPilot. Inventory management made simple.
      </footer>

    </div>
  )
}
