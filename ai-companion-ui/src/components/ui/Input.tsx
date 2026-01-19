import { motion } from "framer-motion"
import { forwardRef, type InputHTMLAttributes } from "react"

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
    label?: string
    error?: string
}

const Input = forwardRef<HTMLInputElement, InputProps>(({
    className = "",
    label,
    error,
    ...props
}, ref) => {
    return (
        <div className="w-full space-y-2">
            {label && <label className="block text-sm font-medium text-slate-300 ml-1">{label}</label>}
            <motion.div
                className="relative group"
                whileFocus={{ scale: 1.01 }}
            >
                <input
                    ref={ref}
                    className={`
            w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3.5
            text-white placeholder:text-slate-500
            focus:outline-none focus:border-violet-500/50 focus:bg-white/10 focus:ring-1 focus:ring-violet-500/50
            transition-all duration-200
            ${error ? "border-red-500/50 focus:border-red-500/50 focus:ring-red-500/50" : ""}
            ${className}
          `}
                    {...props}
                />
                {/* Glow effect on focus/hover */}
                <div className="absolute inset-0 rounded-xl bg-violet-500/5 opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity duration-500" />
            </motion.div>
            {error && <p className="text-sm text-red-300 ml-1">{error}</p>}
        </div>
    )
})

Input.displayName = "Input"
export default Input
