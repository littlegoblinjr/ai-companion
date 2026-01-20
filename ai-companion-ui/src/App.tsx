import { Routes, Route } from "react-router-dom"
import Welcome from "./pages/Welcome"
import Login from "./pages/Login"
import Register from "./pages/Register"
import Chat from "./pages/Chat"
import VoiceSection from "./pages/VoiceSection"
import SpeakerSelection from "./pages/SpeakerSelection"
import ModeSelection from "./pages/ModeSelection"
import ProtectedRoute from "./components/ProtectedRoute"

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Welcome />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route
        path="/chat/:sessionId"
        element={
          <ProtectedRoute>
            <Chat />
          </ProtectedRoute>
        }
      />
      <Route
        path="/mode-selection/:sessionId"
        element={
          <ProtectedRoute>
            <ModeSelection />
          </ProtectedRoute>
        }
      />
      <Route
        path="/voice/:sessionId/choose"
        element={
          <ProtectedRoute>
            <SpeakerSelection />
          </ProtectedRoute>
        }
      />
      <Route
        path="/voice/:sessionId"
        element={
          <ProtectedRoute>
            <VoiceSection />
          </ProtectedRoute>
        }
      />
    </Routes>
  )
}
