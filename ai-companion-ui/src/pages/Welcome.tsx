import { useNavigate } from "react-router-dom"
import { useEffect } from "react"
import { motion } from "framer-motion"
import Background from "../components/layout/Background"
import GlassCard from "../components/ui/GlassCard"
import Button from "../components/ui/Button"

export default function Welcome() {
  const navigate = useNavigate()

  useEffect(() => {
    const token = localStorage.getItem("access_token")
    const sessionId = localStorage.getItem("session_id")

    if (token && sessionId) {
      navigate(`/chat/${sessionId}`, { replace: true })
      return
    }

    if (token && !sessionId) {
      localStorage.removeItem("access_token")
      // Stay on welcome page instead of redirecting
    }
  }, [navigate])

  return (
    <Background>
      <div className="min-h-screen flex items-center justify-center p-4 sm:p-8">
        <GlassCard className="max-w-2xl w-full text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: "easeOut" }}
          >
            {/* Animated Icon */}
            <motion.div
              className="text-6xl mb-8 inline-block"
              animate={{ rotate: [0, 10, -10, 0] }}
              transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
            >
              🌿
            </motion.div>

            {/* Heading */}
            <h1 className="text-4xl sm:text-5xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-violet-200 via-white to-purple-200 mb-6 tracking-tight">
              Your Sanctuary
            </h1>

            {/* Description */}
            <p className="text-slate-300 text-lg sm:text-xl leading-relaxed max-w-lg mx-auto mb-12 font-light">
              A quiet place to think, talk, and slow things down.
              <br />
              <span className="opacity-75 text-base mt-2 block">
                You don’t need to have the right words. Just start where you are.
              </span>
            </p>

            {/* Buttons */}
            <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
              <Button
                onClick={() => navigate("/login")}
                size="lg"
                className="w-full sm:w-auto"
              >
                Log in
              </Button>

              <Button
                onClick={() => navigate("/register")}
                variant="secondary"
                size="lg"
                className="w-full sm:w-auto"
              >
                Create account
              </Button>
            </div>

            {/* Footer */}
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 1, duration: 1 }}
              className="mt-16 text-sm text-slate-500 font-medium tracking-wide uppercase"
            >
              This space is yours. Take your time.
            </motion.p>
          </motion.div>
        </GlassCard>
      </div>
    </Background>
  )
}
