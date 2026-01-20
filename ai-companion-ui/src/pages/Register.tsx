import { useState } from "react"
import { useNavigate } from "react-router-dom"
import { apiRequest } from "../lib/api"
import Background from "../components/layout/Background"
import GlassCard from "../components/ui/GlassCard"
import Input from "../components/ui/Input"
import Button from "../components/ui/Button"

export default function Register() {
  const [name, setName] = useState("")
  const [username, setUsername] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const navigate = useNavigate()

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError(null)
    try {
      await apiRequest("/auth/register", {
        method: "POST",
        body: JSON.stringify({ name, username, email, password }),
      })
      // Navigate to login with success message
      navigate("/login", { state: { successMessage: "Account created! Please log in." } })
    } catch (err) {
      setError(err instanceof Error ? err.message : "Registration failed")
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
              Begin Your Journey
            </h1>
            <p className="text-stone-300 mt-2">
              Create your personal sanctuary
            </p>
          </div>

          <form onSubmit={handleRegister} className="space-y-6">
            {error && (
              <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-200 text-sm text-center">
                {error}
              </div>
            )}

            <Input
              label="Name"
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="What should we call you?"
              required
            />
            <Input
              label="Username"
              value={username}
              onChange={e => setUsername(e.target.value)}
              placeholder="Choose a name"
              required
            />
            <Input
              label="Email"
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="Enter your email"
              required
            />
            <Input
              label="Password"
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="Create a password"
              required
            />

            <div className="pt-2">
              <Button type="submit" loading={loading} className="w-full" size="lg">
                Create Account
              </Button>
            </div>

            <div className="text-center mt-6">
              <button
                type="button"
                onClick={() => navigate("/login")}
                className="text-sm text-stone-400 hover:text-white transition-colors"
              >
                Already have a space? <span className="text-rose-400">Enter</span>
              </button>
            </div>
          </form>
        </GlassCard>
      </div>
    </Background>
  )
}
