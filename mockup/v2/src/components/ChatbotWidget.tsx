import { useState } from "react";
import { MessageCircle, X } from "lucide-react";
import { ChatPanel } from "./ChatPanel";
import { getBotReply, CHAT_SUGGESTIONS } from "../features/chat/chatbotEngine";

export function ChatbotWidget() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="fixed bottom-[calc(1.25rem+env(safe-area-inset-bottom))] right-5 z-[80] grid h-14 w-14 place-items-center rounded-full bg-stadio-red text-white shadow-lg transition-transform hover:scale-105 active:scale-95"
        aria-label={open ? "Cerrar asistente" : "Abrir asistente"}
      >
        {open ? <X size={22} /> : <MessageCircle size={24} />}
      </button>

      {open && (
        <div className="fixed bottom-[calc(6rem+env(safe-area-inset-bottom))] right-5 z-[80] flex h-[28rem] w-[min(92vw,22rem)] flex-col overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-2xl dark:border-white/10 dark:bg-stadio-black">
          <div className="flex items-center gap-2 bg-gradient-to-br from-stadio-red to-red-800 px-4 py-3 text-white">
            <MessageCircle size={18} />
            <div>
              <p className="text-sm font-bold leading-none">Asistente STADIO</p>
              <p className="mt-0.5 text-[11px] text-white/70">Respuestas sobre el gimnasio</p>
            </div>
          </div>

          <div className="flex-1 overflow-hidden p-3">
            <ChatPanel
              reply={getBotReply}
              suggestions={CHAT_SUGGESTIONS}
              initialMessage="¡Hola! Soy el asistente de STADIO. ¿En qué puedo ayudarte?"
              className="h-full"
            />
          </div>
        </div>
      )}
    </>
  );
}
