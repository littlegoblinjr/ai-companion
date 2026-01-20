import { useEffect, useState } from "react"
import { Navigate } from "react-router-dom"
import { apiRequest } from "../lib/api"

export default function ProtectedRoute({
  children,
}: {
  children: React.ReactNode
}) {
  const [checking, setChecking] = useState(true)
  const [authorized, setAuthorized] = useState(false)

  useEffect(() => {
    async function verify() {
      try {
        await apiRequest("/users/me")
        setAuthorized(true)
      } catch {
        setAuthorized(false)
      } finally {
        setChecking(false)
      }
    }

    verify()
  }, [])

  if (checking) return null   // or loading spinner

  if (!authorized) {
    return <Navigate to="/" replace />
  }

  return <>{children}</>
}
