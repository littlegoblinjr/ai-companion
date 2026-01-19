import { useState } from "react"
import { useNavigate, useParams } from "react-router-dom"
import { motion, AnimatePresence } from "framer-motion"
import Background from "../components/layout/Background"

export default function SpeakerSelection() {
    const { sessionId } = useParams()
    const navigate = useNavigate()
    const [selected, setSelected] = useState<"jo" | "dave" | null>(null)

    const handleStart = () => {
        if (selected) {
            navigate(`/voice/${sessionId}`, { state: { speaker: selected } })
        }
    }

    return (
        <Background>
            <div className="flex flex-col h-screen items-center justify-center relative overflow-hidden">

                <motion.h1
                    initial={{ opacity: 0, y: -20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="text-4xl font-light tracking-[0.1em] mb-12 text-stone-100 text-center"
                >
                    Choose Your Companion
                </motion.h1>

                <div className="flex gap-8 max-w-4xl w-full px-8 justify-center flex-wrap">
                    {/* Jo Card */}
                    <motion.div
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.1 }}
                        onClick={() => setSelected("jo")}
                        className={`
              relative w-72 p-8 rounded-3xl cursor-pointer transition-all duration-300
              ${selected === "jo"
                                ? "bg-white/10 border-2 border-rose-500/50 shadow-[0_0_30px_rgba(244,63,94,0.3)]"
                                : "bg-white/5 border border-white/10 hover:bg-white/10 hover:border-white/20"
                            }
            `}
                    >
                        <div className="flex flex-col items-center">
                            <div className="w-24 h-24 rounded-full bg-gradient-to-br from-rose-300 to-rose-500 mb-6 flex items-center justify-center text-5xl shadow-[0_10px_30px_rgba(244,63,94,0.3)]">
                                👩
                            </div>
                            <h2 className="text-2xl font-medium mb-2 text-white">Jo</h2>
                            <p className="text-sm text-stone-400 text-center font-light leading-relaxed">
                                Warm, empathetic, and naturally upbeat. <br />
                                Best for a friendly catch-up.
                            </p>
                        </div>
                        {selected === "jo" && (
                            <motion.div
                                layoutId="selected"
                                className="absolute inset-0 border-2 border-rose-500 rounded-3xl pointer-events-none"
                            />
                        )}
                    </motion.div>

                    {/* Dave Card */}
                    <motion.div
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.2 }}
                        onClick={() => setSelected("dave")}
                        className={`
              relative w-72 p-8 rounded-3xl cursor-pointer transition-all duration-300
              ${selected === "dave"
                                ? "bg-white/10 border-2 border-indigo-500/50 shadow-[0_0_30px_rgba(99,102,241,0.3)]"
                                : "bg-white/5 border border-white/10 hover:bg-white/10 hover:border-white/20"
                            }
            `}
                    >
                        <div className="flex flex-col items-center">
                            <div className="w-24 h-24 rounded-full bg-gradient-to-br from-indigo-300 to-indigo-500 mb-6 flex items-center justify-center text-5xl shadow-[0_10px_30px_rgba(99,102,241,0.3)]">
                                👨
                            </div>
                            <h2 className="text-2xl font-medium mb-2 text-white">Dave</h2>
                            <p className="text-sm text-stone-400 text-center font-light leading-relaxed">
                                Calm, grounded, and deep. <br />
                                Best for thoughtful reflection.
                            </p>
                        </div>
                        {selected === "dave" && (
                            <motion.div
                                layoutId="selected"
                                className="absolute inset-0 border-2 border-indigo-500 rounded-3xl pointer-events-none"
                            />
                        )}
                    </motion.div>
                </div>

                <AnimatePresence>
                    {selected && (
                        <motion.button
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: 20 }}
                            onClick={handleStart}
                            whileHover={{ scale: 1.05 }}
                            whileTap={{ scale: 0.95 }}
                            className="mt-16 bg-gradient-to-r from-rose-500 to-indigo-600 text-white px-12 py-4 rounded-full text-sm font-medium tracking-[0.1em] uppercase shadow-[0_10px_20px_rgba(0,0,0,0.3)] hover:shadow-[0_15px_30px_rgba(0,0,0,0.4)] transition-all"
                        >
                            Start Conversation
                        </motion.button>
                    )}
                </AnimatePresence>

                <motion.button
                    onClick={() => navigate(`/chat/${sessionId}`)}
                    className="mt-8 text-stone-500 text-sm hover:text-white transition-colors"
                >
                    Go Back
                </motion.button>
            </div>
        </Background>
    )
}
