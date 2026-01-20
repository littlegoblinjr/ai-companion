import { useState, useEffect } from "react"
import { useNavigate, useLocation } from "react-router-dom"
import { apiRequest } from "../lib/api"
import Background from "../components/layout/Background"
import GlassCard from "../components/ui/GlassCard"
import Input from "../components/ui/Input"
import Button from "../components/ui/Button"

export default function Login() {
  const [username, setUsername] = useState("")
  const [password, setPassword] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  const navigate = useNavigate()
  const location = useLocation()

  useEffect(() => {
    // Check for success message from registration
    if (location.state?.successMessage) {
      setSuccess(location.state.successMessage)
      // Clear state so it doesn't persist on refresh
      window.history.replaceState({}, document.title)
    }
  }, [location])

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError(null)
    setSuccess(null)

    try {
      const data = await apiRequest("/auth/login", {
        method: "POST",
        body: JSON.stringify({ username, password }),
      })

      localStorage.setItem("access_token", data.access_token)

      // Start session
      const sess = await apiRequest("/sessions", { method: "POST" })
      localStorage.setItem("session_id", sess.session_id)

      navigate(`/mode-selection/${sess.session_id}`, { replace: true })
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed")
    } finally {
      setLoading(false)
    }
  }

  return (
    <Background>
      <div className="min-h-screen flex items-center justify-center p-4">
        <GlassCard className="w-full max-w-md">
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-rose-200 to-amber-200">
              Welcome Back
            </h1>
            <p className="text-stone-300 mt-2">
              Your safe space is waiting for you
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-6">
            {success && (
              <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-200 text-sm text-center">
                {success}
              </div>
            )}

            {error && (
              <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-200 text-sm text-center">
                {error}
              </div>
            )}

            <Input
              label="Username or Email"
              value={username}
              onChange={e => setUsername(e.target.value)}
              placeholder="Enter username or email"
              required
            />
            <Input
              label="Password"
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="••••••••"
              required
            />

            <div className="pt-2">
              <Button type="submit" loading={loading} className="w-full" size="lg">
                Enter
              </Button>
            </div>

            <div className="text-center mt-6">
              <button
                type="button"
                onClick={() => navigate("/register")}
                className="text-sm text-stone-400 hover:text-white transition-colors"
              >
                New here? <span className="text-rose-400">Join us</span>
              </button>
            </div>
          </form>
        </GlassCard>
      </div>
    </Background>
  )
}
