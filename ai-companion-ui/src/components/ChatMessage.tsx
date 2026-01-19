type Props = {
  message: {
    role: "user" | "assistant"
    content: string
  }
}

export default function ChatMessage({ message }: Props) {
  const isUser = message.role === "user"

  return (
    <div
      className={`flex ${isUser ? "justify-end" : "justify-start"}`}
    >
      <div
        className={`max-w-[75%] rounded-2xl px-5 py-3
          text-sm leading-relaxed shadow-sm
          ${
            isUser
              ? "bg-violet-600 text-white"
              : "bg-white text-slate-700"
          }`}
      >
        {message.content}
      </div>
    </div>
  )
}
