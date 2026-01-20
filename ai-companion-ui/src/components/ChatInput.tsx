import { useState } from "react"

type Props = {
  onSend: (text: string) => void
}

export default function ChatInput({ onSend }: Props) {
  const [text, setText] = useState("")

  function handleSend() {
    onSend(text)
    setText("")
  }

  return (
    <div className="border-t border-slate-200 bg-white/80 backdrop-blur">
  <div className="max-w-3xl mx-auto px-6 py-4">
    <div className="flex items-end gap-3">

      <input
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Type what’s on your mind…"
        className="
          flex-1 rounded-2xl border border-slate-300
          px-5 py-3 text-sm
          focus:outline-none focus:ring-2
          focus:ring-violet-300
        "
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault()
            handleSend()
          }
        }}
      />

      <button
        onClick={handleSend}
        className="
          rounded-2xl bg-violet-600
          px-6 py-3 text-sm font-medium text-white
          hover:bg-violet-500 transition
        "
      >
        Send
      </button>

    </div>
  </div>
</div>
  )
}
