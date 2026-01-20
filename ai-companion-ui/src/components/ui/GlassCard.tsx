import { motion, type HTMLMotionProps } from "framer-motion"
import type { ReactNode } from "react"

interface GlassCardProps extends HTMLMotionProps<"div"> {
    children: ReactNode
    className?: string
    noPadding?: boolean
}

export default function GlassCard({ children, className = "", noPadding = false, ...props }: GlassCardProps) {
    return (
        <motion.div
            className={`
        relative overflow-hidden
        rounded-3xl border border-white/10
        bg-white/5 backdrop-blur-xl
        shadow-2xl shadow-black/20
        ${noPadding ? "" : "p-8"}
        ${className}
      `}
            {...props}
        >
            {/* Subtle shine effect on top border */}
            <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/20 to-transparent opacity-50" />

            {children}
        </motion.div>
    )
}
