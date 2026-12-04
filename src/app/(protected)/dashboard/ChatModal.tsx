"use client";

import { useState, useEffect, useRef } from "react";
import { useSession } from "next-auth/react";
import { Send, Loader2, Trash2, Bot, MessageSquare, X } from "lucide-react";

/* ---------- Scrollbar Styles ---------- */
if (typeof document !== "undefined") {
  if (!document.getElementById("chat-scrollbar-styles")) {
    const style = document.createElement("style");
    style.id = "chat-scrollbar-styles";
    style.textContent = `
      .chat-scrollbar::-webkit-scrollbar {
        width: 8px;
      }
      .chat-scrollbar::-webkit-scrollbar-track {
        background: transparent;
      }
      .chat-scrollbar::-webkit-scrollbar-thumb {
        background: #2a2a2d;
        border-radius: 4px;
      }
      .chat-scrollbar::-webkit-scrollbar-thumb:hover {
        background: #3a3a3e;
      }
    `;
    document.head.appendChild(style);
  }
}

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: string;
}

export default function ChatModal({ onClose }: { onClose: () => void }) {
  const { data: session, status } = useSession();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputValue, setInputValue] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  /* ---------- Lock background scroll ---------- */
  useEffect(() => {
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, []);

  useEffect(() => {
    if (status === "authenticated") {
      fetchChatHistory();
    }
  }, [status]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const fetchChatHistory = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/chat");
      const data = await res.json();
      if (data.success) {
        setMessages(
          data.messages.map((m: any) => ({
            id: m._id,
            role: m.role,
            content: m.content,
            timestamp: m.timestamp,
          }))
        );
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const sendMessage = async () => {
    if (!inputValue.trim() || sending) return;

    const text = inputValue.trim();
    setInputValue("");
    setSending(true);
    setError("");

    const temp: ChatMessage = {
      id: `temp-${Date.now()}`,
      role: "user",
      content: text,
      timestamp: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, temp]);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      setMessages((prev) => [
        ...prev.filter((m) => m.id !== temp.id),
        data.userMessage,
        data.assistantMessage,
      ]);
    } catch (err: any) {
      setError(err.message || "Failed to send message");
      setMessages((prev) => prev.filter((m) => m.id !== temp.id));
    } finally {
      setSending(false);
      inputRef.current?.focus();
    }
  };

  const clearHistory = async () => {
    if (!confirm("Clear all chat history?")) return;
    await fetch("/api/chat", { method: "DELETE" });
    setMessages([]);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  if (loading || status === "loading") {
    return (
      <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 animate-fade-in">
        <Loader2 className="h-5 w-5 animate-spin text-gray-400" strokeWidth={1.5} />
      </div>
    );
  }

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4 animate-fade-in"
      onClick={onClose}
    >
      <div
        className="relative flex h-[85vh] max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-white/[0.08] bg-gray-900 animate-scale-in"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-label="Coach chat"
      >
        {/* Header */}
        <header className="flex h-16 shrink-0 items-center justify-between border-b border-white/[0.08] bg-gray-950 px-5">
          <div>
            <h2 className="text-sm font-medium text-gray-100">Coach</h2>
            <p className="text-xs text-gray-400">Training, form and food questions</p>
          </div>
          <div className="flex items-center gap-1">
            {messages.length > 0 && (
              <button
                onClick={clearHistory}
                className="btn-ghost h-9 w-9 px-0 hover:text-[#e5484d]"
                aria-label="Clear chat history"
                title="Clear chat history"
              >
                <Trash2 className="h-4 w-4" strokeWidth={1.5} />
              </button>
            )}
            <button
              onClick={onClose}
              className="btn-ghost h-9 w-9 px-0"
              aria-label="Close"
              title="Close"
            >
              <X className="h-[18px] w-[18px]" strokeWidth={1.5} />
            </button>
          </div>
        </header>

        {/* Messages */}
        <main className="chat-scrollbar flex-1 overflow-y-auto px-5 py-6">
          {messages.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <MessageSquare className="mb-3 h-[18px] w-[18px] text-gray-400" strokeWidth={1.5} />
              <p className="text-sm text-gray-300">Ask about training, form or food</p>
            </div>
          ) : (
            <div className="space-y-4">
              {messages.map((m) => (
                <div
                  key={m.id}
                  className={`flex gap-3 ${
                    m.role === "user" ? "justify-end" : "justify-start"
                  }`}
                >
                  {m.role === "assistant" && (
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-white/[0.08] bg-gray-800">
                      <Bot className="h-4 w-4 text-gray-400" strokeWidth={1.5} />
                    </span>
                  )}
                  <div
                    className={`max-w-[75%] rounded-xl px-4 py-3 ${
                      m.role === "user"
                        ? "bg-gray-700 text-gray-100"
                        : "border border-white/[0.08] bg-gray-800 text-gray-100"
                    }`}
                  >
                    <p className="whitespace-pre-wrap text-sm leading-relaxed">{m.content}</p>
                  </div>
                </div>
              ))}
              <div ref={messagesEndRef} />
            </div>
          )}
        </main>

        {/* Input */}
        <footer className="shrink-0 border-t border-white/[0.08] bg-gray-950 px-5 py-4">
          <div className="flex items-end gap-2">
            <textarea
              ref={inputRef}
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask the coach"
              rows={1}
              className="input-base flex-1 resize-none"
              disabled={sending}
            />
            <button
              onClick={sendMessage}
              disabled={!inputValue.trim() || sending}
              className="btn-primary w-11 shrink-0 px-0"
              aria-label="Send"
            >
              {sending ? (
                <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.5} />
              ) : (
                <Send className="h-4 w-4" strokeWidth={1.5} />
              )}
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
}
