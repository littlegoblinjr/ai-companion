import { useEffect, useRef, useState } from "react"
import { useParams, useNavigate, useLocation } from "react-router-dom"
import { apiRequest } from "../lib/api"
import Background from "../components/layout/Background"
import { motion, AnimatePresence } from "framer-motion"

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

export default function VoiceSection() {
    const { sessionId } = useParams()
    const navigate = useNavigate()
    const location = useLocation()

    // Speaker selection from navigation state
    const [speaker, setSpeaker] = useState<"jo" | "dave">(
        (location.state as any)?.speaker || "jo"
    )

    const [status, setStatus] = useState<"IDLE" | "LISTENING" | "PROCESSING" | "SPEAKING">("IDLE")
    const [debugVolume, setDebugVolume] = useState(0)
    const [aiText, setAiText] = useState("")
    const [isThinking, setIsThinking] = useState(false)
    const [error, setError] = useState<string | null>(null)

    const [micDevices, setMicDevices] = useState<MediaDeviceInfo[]>([])
    const [selectedMicId, setSelectedMicId] = useState("")
    const [micLabel, setMicLabel] = useState("")

    /* AUDIO REFS */
    const audioContextRef = useRef<AudioContext | null>(null)
    const processorRef = useRef<ScriptProcessorNode | null>(null)
    const sourceRef = useRef<MediaStreamAudioSourceNode | null>(null)
    const streamRef = useRef<MediaStream | null>(null)
    const pcmChunksRef = useRef<Float32Array[]>([])
    const currentAudioRef = useRef<HTMLAudioElement | null>(null)
    const analyserRef = useRef<AnalyserNode | null>(null)
    const activeSourcesRef = useRef<AudioBufferSourceNode[]>([])

    /* SILENCE & INTERRUPTION REFS */
    const silenceStartRef = useRef<number | null>(null)
    const SILENCE_THRESHOLD = 15 // Standard threshold for RMS based detection
    const SILENCE_DURATION = 1500
    const INTERRUPT_THRESHOLD = 80 // Increased from 50 to avoid AI self-interrupting
    const interruptCountRef = useRef(0)
    const hasHeardSpeechRef = useRef(false)

    /* INTERNAL STATE REFS */
    const statusRef = useRef(status)
    useEffect(() => { statusRef.current = status }, [status])

    /* LOAD MICS */
    useEffect(() => {
        async function loadMics() {
            try {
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
            } catch (e) {
                console.error("Failed to load mics", e)
            }
        }
        loadMics()
    }, [])

    /* CLEANUP */
    useEffect(() => {
        return () => {
            stopEverything()
        }
    }, [])

    function stopEverything() {
        stopTTS()
        stopMic()
    }

    function stopTTS() {
        if (currentAudioRef.current) {
            currentAudioRef.current.pause()
            currentAudioRef.current = null
        }
        // Stop all active streaming sources
        console.log("Stopping all active audio sources:", activeSourcesRef.current.length)
        activeSourcesRef.current.forEach(s => {
            try { s.stop(); s.disconnect(); } catch (e) { }
        })
        activeSourcesRef.current = []
    }

    function stopMic() {
        if (processorRef.current) {
            processorRef.current.disconnect()
            processorRef.current = null
        }
        if (sourceRef.current) {
            sourceRef.current.disconnect()
            sourceRef.current = null
        }
        if (audioContextRef.current?.state !== "closed") {
            audioContextRef.current?.close()
            audioContextRef.current = null
        }
        streamRef.current?.getTracks().forEach(t => t.stop())
        streamRef.current = null
    }

    /* START THE CYCLE */
    async function startInteraction() {
        if (status !== "IDLE") return
        setError(null)
        await initAudio()
        await startListening()
    }

    async function initAudio() {
        if (audioContextRef.current) return

        try {
            const stream = await getMicStream(selectedMicId, setMicLabel)
            const ctx = new AudioContext({ sampleRate: 16000 })
            await ctx.resume() // ENSURE IT STARTS
            const source = ctx.createMediaStreamSource(stream)
            const processor = ctx.createScriptProcessor(4096, 1, 1)
            const analyser = ctx.createAnalyser()
            analyser.fftSize = 256

            processor.onaudioprocess = e => {
                const input = e.inputBuffer.getChannelData(0)

                // 1. Calculate RMS Volume (much more reliable for 'loudness')
                let sum = 0
                for (let i = 0; i < input.length; i++) {
                    sum += input[i] * input[i]
                }
                const rms = Math.sqrt(sum / input.length)
                // Increased multiplier for better sensitivity
                const volume = Math.min(100, Math.round(rms * 2000))
                setDebugVolume(volume)

                if (statusRef.current === "LISTENING") {
                    // Capture raw audio (let browser AGC handle gain)
                    pcmChunksRef.current.push(new Float32Array(input))

                    // Detect actual speech (spike above background)
                    if (volume > SILENCE_THRESHOLD + 5) {
                        hasHeardSpeechRef.current = true
                    }

                    // Silence detection
                    if (volume < SILENCE_THRESHOLD) {
                        if (!silenceStartRef.current) silenceStartRef.current = Date.now()
                        else if (Date.now() - silenceStartRef.current > SILENCE_DURATION) {
                            if (hasHeardSpeechRef.current && pcmChunksRef.current.length >= 2) {
                                handleSilenceDetected()
                            } else {
                                silenceStartRef.current = Date.now()
                            }
                        }
                    } else {
                        silenceStartRef.current = null
                    }
                } else if (statusRef.current === "SPEAKING") {
                    // Interruption Detection
                    if (volume > INTERRUPT_THRESHOLD) {
                        interruptCountRef.current++
                        if (interruptCountRef.current > 3) {
                            handleInterruption()
                        }
                    } else {
                        interruptCountRef.current = 0
                    }
                }
            }

            source.connect(analyser)
            source.connect(processor)
            processor.connect(ctx.destination)

            audioContextRef.current = ctx
            processorRef.current = processor
            sourceRef.current = source
            streamRef.current = stream
            analyserRef.current = analyser
        } catch (err) {
            console.error("Audio init failed", err)
            setStatus("IDLE")
        }
    }

    async function startListening() {
        stopTTS()
        setStatus("LISTENING")
        setIsThinking(false)
        pcmChunksRef.current = []
        silenceStartRef.current = null
        interruptCountRef.current = 0
        hasHeardSpeechRef.current = false
    }

    function handleInterruption() {
        console.log("Interruption detected!")
        stopTTS()
        startListening()
    }

    async function handleSilenceDetected() {
        if (statusRef.current !== "LISTENING") return

        setStatus("PROCESSING")
        setIsThinking(true)
        const chunks = [...pcmChunksRef.current]
        pcmChunksRef.current = [] // Clear for next round

        const pcm = flattenPCM(chunks)
        const durationSeconds = pcm.length / 16000
        const wav = encodeWav(pcm, 16000)

        try {
            const fd = new FormData()
            fd.append("audio", new Blob([wav], { type: "audio/wav" }))

            const dataSTT = await apiRequest("/stt", {
                method: "POST",
                body: fd,
            })

            const text = dataSTT.text?.trim()
            console.log("Transcribed:", text)

            if (text) {
                const wordCount = text.split(/\s+/).filter(Boolean).length
                const userSpeed = wordCount / durationSeconds
                console.log(`Voice Metrics - Duration: ${durationSeconds.toFixed(1)}s, WPS: ${userSpeed.toFixed(2)}`)

                const resMsg = await apiRequest(
                    `/conversations/${sessionId}/message`,
                    {
                        method: "POST",
                        body: JSON.stringify({
                            content: text,
                            metadata: {
                                user_speed: userSpeed,
                                audio_duration: durationSeconds,
                                speaker: speaker
                            }
                        })
                    }
                )

                setAiText(resMsg.content)
                playTTS(resMsg.content, resMsg.suggested_speed)
            } else {
                console.warn("Empty transcription, returning to listening")
                startListening()
            }
        } catch (err) {
            console.error("Processing failed details:", err)
            setError(err instanceof Error ? err.message : "Processing failed")
            setStatus("IDLE")
        }
    }

    async function playTTS(text: string, speed: number = 1.0) {
        // setStatus("SPEAKING") // Delayed until audio is ready

        interruptCountRef.current = 0
        activeSourcesRef.current = []

        try {
            // Using direct fetch for streaming support
            const token = localStorage.getItem("access_token")
            console.log("Fetching TTS stream for text:", text.slice(0, 20) + "...")
            const response = await fetch(`http://localhost:8000/tts`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${token}`
                },
                body: JSON.stringify({ text, speed, speaker })
            })

            if (!response.ok) {
                const errData = await response.json().catch(() => ({}))
                throw new Error(errData.detail || "TTS Streaming failed")
            }

            if (!response.body) throw new Error("No response body")
            const reader = response.body.getReader()
            console.log("Streaming started...")

            if (!audioContextRef.current) {
                audioContextRef.current = new AudioContext({ sampleRate: 24000 })
            }
            const ctx = audioContextRef.current
            let nextStartTime = ctx.currentTime
            const chunkBuffer: Float32Array[] = []
            let isStarted = false

            let chunkCount = 0

            function playChunk(data: Float32Array) {
                const audioBuffer = ctx.createBuffer(1, data.length, 24000)
                audioBuffer.getChannelData(0).set(data)

                const source = ctx.createBufferSource()
                source.buffer = audioBuffer
                source.connect(ctx.destination)

                if (analyserRef.current) {
                    source.connect(analyserRef.current)
                }

                if (nextStartTime < ctx.currentTime) {
                    nextStartTime = ctx.currentTime + 0.02
                }

                source.start(nextStartTime)
                activeSourcesRef.current.push(source)

                source.onended = () => {
                    activeSourcesRef.current = activeSourcesRef.current.filter(s => s !== source)
                }

                nextStartTime += audioBuffer.duration
            }

            while (true) {
                const { done, value } = await reader.read()
                if (done) break

                chunkCount++
                if (chunkCount === 1) console.log("First chunk arrived!")

                if (statusRef.current !== "SPEAKING" && statusRef.current !== "PROCESSING") {
                    console.log("Interrupted, stopping stream read")
                    reader.cancel()
                    break
                }

                // Convert bytes to Float32 for AudioContext (16-bit PCM)
                const pcm16 = new Int16Array(value.buffer, value.byteOffset, value.byteLength / 2)
                const f32 = new Float32Array(pcm16.length)
                for (let i = 0; i < pcm16.length; i++) {
                    f32[i] = pcm16[i] / 32768
                }

                if (!isStarted) {
                    chunkBuffer.push(f32)
                    // Reverted to 4 chunks for absolute stability
                    if (chunkCount >= 6) {
                        isStarted = true
                        setIsThinking(false)
                        setStatus("SPEAKING") // Text appears now
                        console.log("Buffer ready, starting playback...")
                        nextStartTime = ctx.currentTime + 0.3 // Extra cushion for HQ model
                        for (const bufferedF32 of chunkBuffer) {
                            playChunk(bufferedF32)
                        }
                    }
                } else {
                    playChunk(f32)
                }


            }

            // Fallback for short responses that didn't meet buffer threshold
            if (!isStarted && chunkBuffer.length > 0 && (statusRef.current === "PROCESSING" || statusRef.current === "SPEAKING")) {
                console.log("Short stream ended, starting playback immediately...")
                isStarted = true
                setIsThinking(false)
                setStatus("SPEAKING")
                nextStartTime = ctx.currentTime + 0.1
                for (const bufferedF32 of chunkBuffer) {
                    playChunk(bufferedF32)
                }
            }

            // Return to listening after stream ends (approximate timing)
            const duration = nextStartTime - ctx.currentTime
            setTimeout(() => {
                if (statusRef.current === "SPEAKING") {
                    startListening()
                }
            }, Math.max(0, duration * 1000 + 100))

        } catch (err) {
            console.error("TTS fetch failed", err)
            if (statusRef.current === "SPEAKING" || statusRef.current === "PROCESSING") startListening()
        }
    }

    /* UTILS */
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

    return (
        <Background>
            <div className="flex flex-col h-screen items-center justify-center relative overflow-hidden">

                {/* BACK BUTTON */}
                <button
                    onClick={() => { stopEverything(); navigate(`/chat/${sessionId}`) }}
                    className="absolute top-8 left-8 text-stone-400 hover:text-white transition-colors z-20"
                >
                    ← Back to Chat
                </button>

                {/* SPEAKER SWITCHER */}
                <div className="absolute top-8 right-8 flex gap-2 z-20">
                    <button
                        onClick={() => setSpeaker("jo")}
                        className={`px-4 py-2 rounded-full text-xs font-medium transition-all ${speaker === "jo"
                            ? "bg-rose-500/30 text-rose-200 border border-rose-500/50"
                            : "bg-white/5 text-stone-400 border border-white/10 hover:bg-white/10"
                            }`}
                    >
                        👩 Jo
                    </button>
                    <button
                        onClick={() => setSpeaker("dave")}
                        className={`px-4 py-2 rounded-full text-xs font-medium transition-all ${speaker === "dave"
                            ? "bg-indigo-500/30 text-indigo-200 border border-indigo-500/50"
                            : "bg-white/5 text-stone-400 border border-white/10 hover:bg-white/10"
                            }`}
                    >
                        👨 Dave
                    </button>
                </div>

                {/* STATUS INDICATOR */}
                <div className="absolute top-8 text-stone-500 text-xs tracking-[0.3em] uppercase z-10">
                    {status === "IDLE" && "Tap to Start"}
                    {status === "LISTENING" && "Listening..."}
                    {status === "PROCESSING" && "Thinking..."}
                    {status === "SPEAKING" && "AI Speaking"}
                </div>

                {/* MAIN VISUALIZER (WAVE ANIMATION) */}
                <div
                    className="relative w-64 h-64 flex items-center justify-center cursor-pointer"
                    onClick={status === "IDLE" ? startInteraction : undefined}
                >
                    {/* Outer Waves */}
                    <AnimatePresence>
                        {(status === "LISTENING" || status === "SPEAKING") && (
                            <>
                                <motion.div
                                    initial={{ scale: 0.8, opacity: 0 }}
                                    animate={{
                                        scale: [1, 1.5, 1],
                                        opacity: [0.3, 0.1, 0.3],
                                        rotate: 360
                                    }}
                                    transition={{ duration: 4, repeat: Infinity, ease: "linear" }}
                                    className="absolute inset-0 rounded-full border border-rose-500/20"
                                />
                                <motion.div
                                    initial={{ scale: 0.8, opacity: 0 }}
                                    animate={{
                                        scale: [1.2, 1.8, 1.2],
                                        opacity: [0.2, 0.05, 0.2],
                                        rotate: -360
                                    }}
                                    transition={{ duration: 6, repeat: Infinity, ease: "linear" }}
                                    className="absolute inset-0 rounded-full border border-indigo-500/10"
                                />
                            </>
                        )}
                    </AnimatePresence>

                    {/* Core Orb */}
                    <motion.div
                        animate={{
                            scale: status === "LISTENING" ? [1, 1.1, 1] : status === "SPEAKING" ? [1, 1.05, 1] : 1,
                            backgroundColor: status === "LISTENING" ? "rgba(244, 63, 94, 0.3)" : status === "SPEAKING" ? "rgba(99, 102, 241, 0.3)" : "rgba(255, 255, 255, 0.05)"
                        }}
                        transition={{ duration: 2, repeat: Infinity }}
                        className="w-32 h-32 rounded-full backdrop-blur-3xl border border-white/10 flex items-center justify-center shadow-2xl relative z-10"
                    >
                        {status === "IDLE" && <span className="text-white/40 text-4xl">🎙</span>}
                        {isThinking && (
                            <div className="flex gap-1">
                                {[0, 1, 2].map(i => (
                                    <motion.div
                                        key={i}
                                        animate={{ y: [0, -5, 0] }}
                                        transition={{ duration: 0.6, repeat: Infinity, delay: i * 0.1 }}
                                        className="w-1.5 h-1.5 bg-white/50 rounded-full"
                                    />
                                ))}
                            </div>
                        )}
                    </motion.div>

                    {/* Waveform Visualization (Dynamic) */}
                    {status === "LISTENING" && (
                        <div className="absolute flex items-center gap-1 h-32 w-48 justify-center pointer-events-none">
                            {[...Array(12)].map((_, i) => (
                                <motion.div
                                    key={i}
                                    animate={{
                                        height: [
                                            Math.max(4, debugVolume * (0.5 + Math.random())),
                                            Math.max(4, debugVolume * (0.8 + Math.random())),
                                            Math.max(4, debugVolume * (0.3 + Math.random()))
                                        ]
                                    }}
                                    transition={{ duration: 0.2, repeat: Infinity }}
                                    className="w-1 bg-rose-400/40 rounded-full"
                                />
                            ))}
                        </div>
                    )}
                </div>

                {/* SUBTITLE / CURRENT AI TEXT */}
                <AnimatePresence>
                    {status === "SPEAKING" && (
                        <motion.div
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0 }}
                            className="mt-12 max-w-xl text-center px-6"
                        >
                            <p className="text-stone-300 text-lg leading-relaxed font-light italic">
                                "{aiText}"
                            </p>
                        </motion.div>
                    )}
                </AnimatePresence>

                {error && (
                    <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="mt-6 z-30"
                    >
                        <span className="text-[10px] text-rose-500/80 bg-rose-500/10 px-4 py-2 rounded-full border border-rose-500/20 backdrop-blur-md">
                            {error}
                        </span>
                    </motion.div>
                )}

                {/* MIC DEBUG & SELECTOR */}
                <div className="mt-12 w-full max-w-xs flex flex-col items-center gap-4 z-20">

                    {/* DEVICE SELECTOR */}
                    {status === "IDLE" && (
                        <select
                            value={selectedMicId}
                            onChange={(e) => setSelectedMicId(e.target.value)}
                            className="bg-white/5 text-[10px] text-stone-400 px-4 py-2 rounded-full border border-white/10 backdrop-blur-md w-full truncate cursor-pointer outline-none hover:bg-white/10 transition-colors"
                        >
                            {micDevices.map(m => (
                                <option key={m.deviceId} value={m.deviceId}>{m.label}</option>
                            ))}
                        </select>
                    )}

                    {/* VOLUME METER */}
                    {status !== "IDLE" && (
                        <div className="w-full space-y-2">
                            <div className="flex justify-between text-[8px] uppercase tracking-widest text-stone-500">
                                <span>Input Level</span>
                                <span>Target: {SILENCE_THRESHOLD + 5}+</span>
                            </div>
                            <div className="h-1.5 w-full bg-white/5 rounded-full overflow-hidden relative border border-white/5">
                                {/* Threshold Marker */}
                                <div
                                    className="absolute top-0 bottom-0 w-0.5 bg-white/20 z-10"
                                    style={{ left: `${SILENCE_THRESHOLD}%` }}
                                />
                                {/* Active Volume Fill */}
                                <motion.div
                                    className={`h-full transition-all duration-75 ${debugVolume > SILENCE_THRESHOLD + 5 ? "bg-rose-500" : "bg-indigo-400"
                                        }`}
                                    animate={{ width: `${debugVolume}%` }}
                                />
                            </div>
                            <div className="flex justify-between text-[8px] text-stone-600 font-mono">
                                <span>Current: {debugVolume}</span>
                                <span>Mic: {micLabel.split('(')[0]}</span>
                            </div>
                        </div>
                    )}
                </div>

            </div>
        </Background>
    )
}
