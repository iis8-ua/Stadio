import { useEffect, useRef, useState } from "react";
import { Send } from "lucide-react";

interface ChatMessage {
  id: number;
  from: "user" | "bot";
  text: string;
}

let seq = 0;

interface ChatPanelProps {
  /** Genera la respuesta del asistente. */
  reply: (text: string) => string;
  suggestions?: string[];
  initialMessage?: string;
  className?: string;
}

/** Panel de chat reutilizable (asistente STADIO / IA del entrenamiento). */
export function ChatPanel({ reply, suggestions = [], initialMessage, className = "" }: ChatPanelProps) {
  const [messages, setMessages] = useState<ChatMessage[]>(() =>
    initialMessage ? [{ id: ++seq, from: "bot", text: initialMessage }] : []
  );
  const [input, setInput] = useState("");
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const send = (raw: string) => {
    const text = raw.trim();
    if (!text) return;
    setMessages((m) => [...m, { id: ++seq, from: "user", text }]);
    setInput("");
    window.setTimeout(() => {
      setMessages((m) => [...m, { id: ++seq, from: "bot", text: reply(text) }]);
    }, 250);
  };

  const showSuggestions = suggestions.length > 0 && !messages.some((m) => m.from === "user");

  return (
    <div className={`flex flex-col overflow-hidden ${className}`}>
      <div className="flex-1 space-y-3 overflow-y-auto p-1">
        {messages.map((m) => (
          <div key={m.id} className={`flex ${m.from === "user" ? "justify-end" : "justify-start"}`}>
            <p
              className={`max-w-[85%] whitespace-pre-line rounded-2xl px-3 py-2 text-sm ${
                m.from === "user"
                  ? "rounded-br-sm bg-stadio-red text-white"
                  : "rounded-bl-sm bg-stadio-gray-light text-stadio-black dark:bg-white/10 dark:text-white"
              }`}
            >
              {m.text}
            </p>
          </div>
        ))}

        {showSuggestions && (
          <div className="flex flex-wrap gap-1.5 pt-1">
            {suggestions.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => send(s)}
                className="rounded-full border border-gray-200 px-2.5 py-1 text-[11px] font-semibold text-stadio-gray-dark transition-colors hover:border-stadio-red/40 hover:text-stadio-red dark:border-white/15 dark:text-white/60"
              >
                {s}
              </button>
            ))}
          </div>
        )}
        <div ref={endRef} />
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          send(input);
        }}
        className="mt-2 flex items-center gap-2 border-t border-gray-100 pt-2.5 dark:border-white/10"
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Escribe tu pregunta…"
          className="min-w-0 flex-1 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-stadio-black placeholder:text-stadio-gray focus:outline-none focus:ring-2 focus:ring-red-500/40 dark:border-white/15 dark:bg-white/5 dark:text-white"
        />
        <button
          type="submit"
          className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-stadio-red text-white transition-colors hover:bg-red-700 disabled:opacity-50"
          disabled={!input.trim()}
          aria-label="Enviar"
        >
          <Send size={16} />
        </button>
      </form>
    </div>
  );
}
