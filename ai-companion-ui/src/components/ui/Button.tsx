import { motion, type HTMLMotionProps } from "framer-motion"
import { forwardRef, type ReactNode } from "react"

interface ButtonProps extends HTMLMotionProps<"button"> {
    variant?: "primary" | "secondary" | "ghost" | "danger"
    size?: "sm" | "md" | "lg"
    loading?: boolean
    children: ReactNode // Explicitly define children
}

const Button = forwardRef<HTMLButtonElement, ButtonProps>(({
    children,
    variant = "primary",
    size = "md",
    className = "",
    loading = false,
    ...props
}, ref) => {

    const baseStyles = "relative inline-flex items-center justify-center rounded-2xl font-medium transition-all focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-slate-900 disabled:opacity-50 disabled:cursor-not-allowed"

    const variants = {
        primary: "bg-gradient-to-r from-violet-600 to-indigo-600 text-white shadow-lg shadow-violet-500/25 hover:shadow-violet-500/40 focus:ring-violet-500 border border-white/10",
        secondary: "bg-white/10 text-white backdrop-blur-md border border-white/10 hover:bg-white/20 focus:ring-white/30",
        ghost: "text-slate-300 hover:text-white hover:bg-white/5 focus:ring-white/20",
        danger: "bg-red-500/10 text-red-200 border border-red-500/20 hover:bg-red-500/20 hover:border-red-500/30 focus:ring-red-500"
    }

    const sizes = {
        sm: "px-4 py-2 text-sm",
        md: "px-6 py-3 text-base",
        lg: "px-8 py-4 text-lg"
    }

    return (
        <motion.button
            ref={ref}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            className={`${baseStyles} ${variants[variant]} ${sizes[size]} ${className}`}
            disabled={loading || props.disabled}
            {...props}
        >
            {loading && (
                <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-current" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
            )}
            {children as ReactNode}
        </motion.button>
    )
})

Button.displayName = "Button"
export default Button
