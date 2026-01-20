import { useNavigate, useParams } from "react-router-dom"
import Background from "../components/layout/Background"
import GlassCard from "../components/ui/GlassCard"
import { motion } from "framer-motion"

export default function ModeSelection() {
    const { sessionId } = useParams()
    const navigate = useNavigate()

    return (
        <Background>
            <div className="min-h-screen flex items-center justify-center p-6">
                <div className="w-full max-w-4xl grid grid-cols-1 md:grid-cols-2 gap-8">

                    {/* TEXT MODE CARD */}
                    <motion.div
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        className="cursor-pointer"
                        onClick={() => navigate(`/chat/${sessionId}`)}
                    >
                        <GlassCard className="h-full flex flex-col items-center justify-center p-12 text-center hover:bg-white/10 transition-colors border-rose-500/20">
                            <div className="w-20 h-20 bg-rose-500/20 rounded-full flex items-center justify-center mb-6 text-4xl">
                                💬
                            </div>
                            <h2 className="text-2xl font-bold text-white mb-2">Text Mode</h2>
                            <p className="text-stone-300">
                                Chat at your own pace. Best for thoughtful reflection and quiet moments.
                            </p>
                        </GlassCard>
                    </motion.div>

                    {/* VOICE MODE CARD */}
                    <motion.div
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        className="cursor-pointer"
                        onClick={() => navigate(`/voice/${sessionId}/choose`)}
                    >
                        <GlassCard className="h-full flex flex-col items-center justify-center p-12 text-center hover:bg-white/10 transition-colors border-indigo-500/20">
                            <div className="w-20 h-20 bg-indigo-500/20 rounded-full flex items-center justify-center mb-6 text-4xl">
                                🎙️
                            </div>
                            <h2 className="text-2xl font-bold text-white mb-2">Voice Mode</h2>
                            <p className="text-stone-300">
                                Have a natural conversation. Best for venting, exploring feelings, or just talking.
                            </p>
                        </GlassCard>
                    </motion.div>

                </div>
            </div>
        </Background>
    )
}
