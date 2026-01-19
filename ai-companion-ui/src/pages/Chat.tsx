import { useEffect, useRef, useState } from "react"
import { useParams, useNavigate } from "react-router-dom"
import { apiRequest } from "../lib/api"
import Background from "../components/layout/Background"
import { motion, AnimatePresence } from "framer-motion"

type Message = {
  id: number
  role: "user" | "assistant"
  content: string
  suggested_speed?: number
}

/* ─────────────────────────────
   🎙 MIC STREAM HELPER
───────────────────────────── */
async function getMicStream(
  deviceId: string,
  setMicLabel?: (s: string) => void
) {
  const devices = await navigator.mediaDevices.enumerateDevices()
  let mic = devices.find(d => d.deviceId === deviceId)
  if (!mic) {
    console.warn("Selected mic not found, defaulting to first input")
    mic = devices.find(d => d.kind === "audioinput")
  }
  if (!mic) throw new Error("No microphone found")

  setMicLabel?.(mic.label)

  return navigator.mediaDevices.getUserMedia({
    audio: {
      deviceId: { exact: mic.deviceId },
      echoCancellation: true,
      noiseSuppression: true,
      autoGainControl: true,
    },
  })
}

export default function Chat() {
  const { sessionId } = useParams()
  const navigate = useNavigate()

  const [messages, setMessages] = useState<Message[]>([])
  const [text, setText] = useState("")
  const [loading, setLoading] = useState(false)
  const [recording, setRecording] = useState(false)

  const [micDevices, setMicDevices] = useState<MediaDeviceInfo[]>([])
  const [selectedMicId, setSelectedMicId] = useState("")
  const [micLabel, setMicLabel] = useState("")

  /* AUDIO REFS */
  const audioContextRef = useRef<AudioContext | null>(null)
  const processorRef = useRef<ScriptProcessorNode | null>(null)
  const sourceRef = useRef<MediaStreamAudioSourceNode | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const pcmChunksRef = useRef<Float32Array[]>([])

  // Ref to hold current TTS audio logic
  const currentAudioRef = useRef<HTMLAudioElement | null>(null)

  /* LOAD MESSAGES */
  useEffect(() => {
    if (!sessionId) return
    apiRequest(`/conversations/${sessionId}`).then(setMessages)
  }, [sessionId])

  /* LOAD MICS */
  useEffect(() => {
    async function loadMics() {
      await navigator.mediaDevices.getUserMedia({ audio: true })
      const devices = await navigator.mediaDevices.enumerateDevices()
      const mics = devices.filter(d => d.kind === "audioinput")
      setMicDevices(mics)

      const preferred =
        mics.find(m =>
          m.label.toLowerCase().includes("microphone array")
        ) || mics[0]

      if (preferred) {
        setSelectedMicId(preferred.deviceId)
        setMicLabel(preferred.label)
      }
    }
    loadMics()
  }, [])

  /* STOP TTS HELPER */
  function stopTTS() {
    if (currentAudioRef.current) {
      currentAudioRef.current.pause()
      currentAudioRef.current = null
    }
  }

  /* SEND MESSAGE */
  async function sendMessage(content: string) {
    if (!content.trim()) return

    // Stop any existing TTS if user sends new message
    stopTTS()

    setLoading(true)
    setText("")

    const userMsg: Message = {
      id: Date.now(),
      role: "user",
      content,
    }

    setMessages(prev => [...prev, userMsg])

    try {
      const res = await apiRequest(
        `/conversations/${sessionId}/message`,
        { method: "POST", body: JSON.stringify({ content }) }
      )

      const assistantId = Date.now() + 1
      setMessages(prev => [
        ...prev,
        { id: assistantId, role: "assistant", content: "" },
      ])

      typeTextOnly(
        res.content,
        partial => {
          setMessages(prev =>
            prev.map(m =>
              m.id === assistantId ? { ...m, content: partial } : m
            )
          )
        }
      )
    } finally {
      setLoading(false)
    }
  }

  /* TEXT ONLY TYPING EFFECT */
  async function typeTextOnly(
    fullText: string,
    onUpdate: (partial: string) => void
  ) {
    const words = fullText.split(/\s+/)
    let index = 0
    let accumulated = ""

    onUpdate("")

    const revealNext = () => {
      if (index >= words.length) return

      accumulated = (accumulated + " " + words[index]).trim()
      onUpdate(accumulated)

      index++
      // Balanced typing speed for text mode
      setTimeout(revealNext, 40)
    }

    revealNext()
  }


  /* RECORDING */
  async function startRecording() {
    // BARGE-IN: Stop AI speech immediately when user starts recording
    stopTTS()

    const stream = await getMicStream(selectedMicId, setMicLabel)
    const ctx = new AudioContext({ sampleRate: 16000 })
    const source = ctx.createMediaStreamSource(stream)
    const processor = ctx.createScriptProcessor(4096, 1, 1)

    pcmChunksRef.current = []

    processor.onaudioprocess = e => {
      const input = e.inputBuffer.getChannelData(0)
      const GAIN = 6
      const amplified = new Float32Array(input.length)
      for (let i = 0; i < input.length; i++) {
        amplified[i] = Math.max(-1, Math.min(1, input[i] * GAIN))
      }
      pcmChunksRef.current.push(amplified)
    }

    source.connect(processor)
    processor.connect(ctx.destination)

    audioContextRef.current = ctx
    processorRef.current = processor
    sourceRef.current = source
    streamRef.current = stream

    setRecording(true)
  }

  async function stopRecording() {
    setRecording(false)
    processorRef.current?.disconnect()
    sourceRef.current?.disconnect()
    await audioContextRef.current?.close()
    streamRef.current?.getTracks().forEach(t => t.stop())

    const pcm = flattenPCM(pcmChunksRef.current)
    const wav = encodeWav(pcm, 16000)

    const fd = new FormData()
    fd.append("audio", new Blob([wav], { type: "audio/wav" }))

    const res = await fetch("http://localhost:8000/stt", {
      method: "POST",
      headers: { Authorization: `Bearer ${localStorage.getItem("access_token")}` },
      body: fd,
    })

    const data = await res.json()
    if (data.text?.trim()) sendMessage(data.text)
  }

  function flattenPCM(chunks: Float32Array[]) {
    const len = chunks.reduce((s, c) => s + c.length, 0)
    const out = new Float32Array(len)
    let o = 0
    for (const c of chunks) {
      out.set(c, o)
      o += c.length
    }
    return out
  }

  function encodeWav(samples: Float32Array, rate: number) {
    const buf = new ArrayBuffer(44 + samples.length * 2)
    const v = new DataView(buf)
    const w = (o: number, s: string) =>
      [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)))

    w(0, "RIFF")
    v.setUint32(4, 36 + samples.length * 2, true)
    w(8, "WAVE")
    w(12, "fmt ")
    v.setUint32(16, 16, true)
    v.setUint16(20, 1, true)
    v.setUint16(22, 1, true)
    v.setUint32(24, rate, true)
    v.setUint32(28, rate * 2, true)
    v.setUint16(32, 2, true)
    v.setUint16(34, 16, true)
    w(36, "data")
    v.setUint32(40, samples.length * 2, true)

    let o = 44
    for (let i = 0; i < samples.length; i++, o += 2) {
      v.setInt16(o, samples[i] * 0x7fff, true)
    }
    return buf
  }

  /* LOGOUT */
  function handleLogout() {
    localStorage.removeItem("access_token")
    localStorage.removeItem("session_id")
    navigate("/")
  }

  /* UI */
  return (
    <Background>
      <div className="flex flex-col h-screen max-w-5xl mx-auto">
        {/* HEADER */}
        <header className="flex-none p-6 flex justify-between items-center text-stone-200 z-20">
          <button onClick={handleLogout} className="hover:text-white transition-colors">
            ← Logout
          </button>
          <div className="flex items-center gap-4">
            <div className="text-sm font-medium tracking-wider uppercase opacity-70">
              Safe Space
            </div>
            <button
              onClick={() => navigate(`/voice/${sessionId}/choose`)}
              className="px-3 py-1 rounded-full bg-rose-500/10 border border-rose-500/20 text-[10px] text-rose-300 hover:bg-rose-500/20 transition-all font-bold tracking-widest uppercase"
            >
              Voice Mode
            </button>
          </div>
        </header>

        {/* CHAT AREA */}
        <div className="flex-1 overflow-y-auto px-4 sm:px-8 py-4 space-y-8 scroll-smooth">
          <AnimatePresence>
            {messages.map((m, i) => (
              <motion.div
                key={m.id}
                initial={{ opacity: 0, y: 20, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.4, delay: i * 0.1 }}
                className={`flex gap-4 ${m.role === "user" ? "justify-end" : "justify-start"
                  }`}
              >
                {/* Avatar for Assistant */}
                {m.role === "assistant" && (
                  <div className="flex-none w-10 h-10 rounded-full bg-gradient-to-tr from-stone-400 to-rose-300 shadow-lg shadow-rose-900/20 flex items-center justify-center text-white text-lg ring-2 ring-white/10">
                    🌿
                  </div>
                )}

                {/* Bubble */}
                <div
                  className={`
                    px-6 py-4 max-w-lg text-lg leading-relaxed shadow-xl backdrop-blur-md border border-white/5
                    ${m.role === "user"
                      ? "bg-gradient-to-br from-rose-700 to-stone-700 text-white rounded-2xl rounded-tr-sm shadow-rose-900/10"
                      : "bg-white/5 text-stone-100 rounded-2xl rounded-tl-sm ring-1 ring-white/5"
                    }
                  `}
                >
                  {m.content || (
                    <span className="flex gap-1 items-center h-6">
                      <span className="w-1.5 h-1.5 bg-white/50 rounded-full animate-bounce" style={{ animationDelay: "0ms" }} />
                      <span className="w-1.5 h-1.5 bg-white/50 rounded-full animate-bounce" style={{ animationDelay: "150ms" }} />
                      <span className="w-1.5 h-1.5 bg-white/50 rounded-full animate-bounce" style={{ animationDelay: "300ms" }} />
                    </span>
                  )}
                </div>

                {/* Avatar for User */}
                {m.role === "user" && (
                  <div className="flex-none w-10 h-10 rounded-full bg-gradient-to-bl from-amber-600 to-stone-600 shadow-lg shadow-amber-900/20 flex items-center justify-center text-white text-xs font-bold ring-2 ring-white/10">
                    YOU
                  </div>
                )}
              </motion.div>
            ))}
          </AnimatePresence>

          {loading && !messages.find(m => m.id > Date.now()) && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex justify-center py-4"
            >
              <div className="px-4 py-2 rounded-full bg-white/5 border border-white/10 text-xs text-stone-400 animate-pulse">
                Listening...
              </div>
            </motion.div>
          )}

          {/* Spacer for bottom input */}
          <div className="h-32" />
        </div>

        {/* INPUT AREA (FLOATING) */}
        <div className="flex-none p-4 sm:p-6 z-20">
          <div className="max-w-3xl mx-auto">
            <div className="relative flex items-center gap-3 p-2 rounded-3xl bg-white/10 backdrop-blur-xl border border-white/10 shadow-2xl shadow-black/30 ring-1 ring-white/5">

              {/* Mic Setup (Hidden by default, small trigger) */}
              <div className="absolute -top-12 left-0 right-0 flex justify-center opacity-0 hover:opacity-100 transition-opacity duration-300">
                <select
                  value={selectedMicId}
                  onChange={e => setSelectedMicId(e.target.value)}
                  className="bg-black/80 text-xs text-white px-3 py-1 rounded-full border border-white/10 backdrop-blur-md max-w-[200px] truncate cursor-pointer"
                  title={micLabel}
                >
                  {micDevices.map(m => (
                    <option key={m.deviceId} value={m.deviceId}>{m.label}</option>
                  ))}
                </select>
              </div>

              {/* Record Button */}
              <button
                onClick={recording ? stopRecording : startRecording}
                className={`
                        flex-none w-14 h-14 rounded-full flex items-center justify-center transition-all duration-300
                        ${recording
                    ? "bg-red-500 shadow-[0_0_30px_rgba(239,68,68,0.6)] animate-pulse scale-105"
                    : "bg-white/10 hover:bg-white/20 text-white shadow-lg"
                  }
                    `}
              >
                <span className="text-2xl">{recording ? "⏹" : "🎙"}</span>
              </button>

              {/* Text Input */}
              <input
                value={text}
                onChange={e => setText(e.target.value)}
                onKeyDown={e => e.key === "Enter" && sendMessage(text)}
                placeholder={recording ? "Listening..." : "Type your thought..."}
                className="flex-1 bg-transparent border-none outline-none focus:outline-none focus:ring-0 text-white placeholder:text-white/30 text-lg px-2"
                disabled={recording}
              />

              {/* Send Button */}
              <button
                onClick={() => sendMessage(text)}
                disabled={!text.trim() && !recording}
                className="flex-none w-12 h-12 rounded-full bg-indigo-600 hover:bg-indigo-500 text-white flex items-center justify-center disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-lg shadow-indigo-500/30"
              >
                ➤
              </button>
            </div>

            <div className="text-center mt-3 space-y-1">
              <p className="text-[10px] text-white/20 uppercase tracking-[0.2em]">
                {recording ? "Microphone Active" : "Secure Environment"}
              </p>
            </div>
          </div>
        </div>
      </div>
    </Background>
  )
}
