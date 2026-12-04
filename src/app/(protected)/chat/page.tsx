'use client';

import { useState, useEffect, useRef } from 'react';
import { useSession } from 'next-auth/react';
import { Send, Loader2, Trash2, Bot, MessageCircle } from 'lucide-react';

// Add scrollbar styles
if (typeof document !== 'undefined') {
  const style = document.createElement('style');
  style.textContent = `
    .chat-scrollbar::-webkit-scrollbar {
      width: 8px;
    }
    .chat-scrollbar::-webkit-scrollbar-track {
      background: transparent;
      border-radius: 4px;
    }
    .chat-scrollbar::-webkit-scrollbar-thumb {
      background: #2a2a2d;
      border-radius: 4px;
    }
    .chat-scrollbar::-webkit-scrollbar-thumb:hover {
      background: #3a3a3e;
    }
  `;
  if (!document.querySelector('#chat-scrollbar-styles')) {
    style.id = 'chat-scrollbar-styles';
    document.head.appendChild(style);
  }
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

export default function ChatPage() {
  const { data: session, status } = useSession();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // Fetch chat history on mount
  useEffect(() => {
    if (status === 'authenticated') {
      fetchChatHistory();
    }
  }, [status]);

  // Auto-scroll to bottom when messages change
  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const fetchChatHistory = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/chat');
      const data = await response.json();
      
      if (data.success && data.messages) {
        setMessages(data.messages.map((m: any) => ({
          id: m._id,
          role: m.role,
          content: m.content,
          timestamp: m.timestamp,
        })));
      }
    } catch (err) {
      console.error('Error fetching chat history:', err);
    } finally {
      setLoading(false);
    }
  };

  const sendMessage = async () => {
    if (!inputValue.trim() || sending) return;

    const userMessage = inputValue.trim();
    setInputValue('');
    setError('');
    setSending(true);

    // Optimistically add user message
    const tempUserMessage: ChatMessage = {
      id: `temp-${Date.now()}`,
      role: 'user',
      content: userMessage,
      timestamp: new Date().toISOString(),
    };
    setMessages(prev => [...prev, tempUserMessage]);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: userMessage }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to send message');
      }

      // Replace temp message with real ones
      setMessages(prev => {
        const filtered = prev.filter(m => m.id !== tempUserMessage.id);
        return [
          ...filtered,
          {
            id: data.userMessage.id,
            role: 'user',
            content: data.userMessage.content,
            timestamp: data.userMessage.timestamp,
          },
          {
            id: data.assistantMessage.id,
            role: 'assistant',
            content: data.assistantMessage.content,
            timestamp: data.assistantMessage.timestamp,
          },
        ];
      });
    } catch (err: any) {
      setError(err.message || 'Failed to send message');
      // Remove optimistic message on error
      setMessages(prev => prev.filter(m => m.id !== tempUserMessage.id));
    } finally {
      setSending(false);
      inputRef.current?.focus();
    }
  };

  const clearHistory = async () => {
    if (!confirm('Are you sure you want to clear all chat history?')) return;

    try {
      const response = await fetch('/api/chat', { method: 'DELETE' });
      const data = await response.json();

      if (data.success) {
        setMessages([]);
      }
    } catch (err) {
      console.error('Error clearing chat:', err);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const formatTimestamp = (timestamp: string) => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  if (status === 'loading' || loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="flex items-center gap-2 text-sm text-gray-400">
          <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.5} />
          Loading chat
        </div>
      </div>
    );
  }

  return (
    <main className="mx-auto flex h-[calc(100dvh-56px)] max-w-[1440px] flex-col px-6 py-8 lg:h-dvh lg:px-8">
      {/* Page header */}
      <div className="mb-6 flex shrink-0 items-end justify-between gap-4">
        <div>
          <h1 className="page-title">Coach</h1>
          <p className="mt-1 text-sm text-gray-400">Ask about workouts, nutrition and form</p>
        </div>
        {messages.length > 0 && (
          <button
            onClick={clearHistory}
            className="btn-ghost hover:text-[#e5484d]"
            title="Clear chat history"
          >
            <Trash2 className="h-4 w-4" strokeWidth={1.5} />
            Clear history
          </button>
        )}
      </div>

      {/* Conversation panel */}
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border border-white/[0.08] bg-gray-800">
        <div
          className="chat-scrollbar min-h-0 flex-1 overflow-y-auto"
          style={{
            scrollbarWidth: 'thin',
            scrollbarColor: '#2a2a2d transparent'
          }}
        >
          <div className="mx-auto max-w-3xl px-6 py-8">
            {messages.length === 0 ? (
              <div className="flex min-h-[50vh] flex-col justify-center">
                <h2 className="text-xl font-medium text-gray-100">Start a conversation</h2>
                <p className="mt-2 max-w-md text-sm text-gray-400">
                  Ask about workouts, nutrition, form or general training questions
                </p>
                <div className="mt-6 grid w-full max-w-xl grid-cols-1 gap-2 sm:grid-cols-2">
                  {[
                    "What should I eat before a workout?",
                    "How do I improve my squat form?",
                    "Create a warm-up routine for me",
                    "How many calories should I eat?"
                  ].map((suggestion, idx) => (
                    <button
                      key={idx}
                      onClick={() => setInputValue(suggestion)}
                      className="flex items-start gap-2.5 rounded-[10px] border border-white/[0.08] bg-gray-900 px-3 py-3 text-left text-sm text-gray-300 transition-colors duration-150 ease-out hover:bg-gray-700 hover:text-gray-100"
                    >
                      <MessageCircle className="mt-0.5 h-4 w-4 shrink-0 text-gray-400" strokeWidth={1.5} />
                      {suggestion}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="space-y-6">
                {messages.map((message) => (
                  <div
                    key={message.id}
                    className={`flex gap-3 ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
                  >
                    {message.role === 'assistant' && (
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-white/[0.08] bg-gray-900">
                        <Bot className="h-4 w-4 text-gray-400" strokeWidth={1.5} />
                      </span>
                    )}
                    <div
                      className={`max-w-[80%] rounded-xl px-4 py-3 ${
                        message.role === 'user'
                          ? 'bg-gray-700 text-gray-100'
                          : 'border border-white/[0.08] bg-gray-900 text-gray-100'
                      }`}
                    >
                      <p className="whitespace-pre-wrap text-sm leading-relaxed">{message.content}</p>
                      <p className="text-meta mt-2 text-gray-500">
                        {formatTimestamp(message.timestamp)}
                      </p>
                    </div>
                  </div>
                ))}
                {sending && (
                  <div className="flex justify-start gap-3">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-white/[0.08] bg-gray-900">
                      <Bot className="h-4 w-4 text-gray-400" strokeWidth={1.5} />
                    </span>
                    <div className="flex items-center gap-2 rounded-xl border border-white/[0.08] bg-gray-900 px-4 py-3">
                      <Loader2 className="h-4 w-4 animate-spin text-gray-400" strokeWidth={1.5} />
                      <span className="text-sm text-gray-400">Thinking</span>
                    </div>
                  </div>
                )}
                <div ref={messagesEndRef} />
              </div>
            )}
          </div>
        </div>

        {/* Error */}
        {error && (
          <div className="mx-auto w-full max-w-3xl px-6 pb-2">
            <div className="rounded-[10px] border border-[#e5484d]/30 bg-[#e5484d]/10 px-4 py-2 text-sm text-[#f0a0a2]">
              {error}
            </div>
          </div>
        )}

        {/* Input */}
        <div className="shrink-0 border-t border-white/[0.08] bg-gray-900">
          <div className="mx-auto max-w-3xl px-6 py-4">
            <div className="flex items-end gap-2">
              <textarea
                ref={inputRef}
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Ask the coach"
                rows={1}
                className="input-base flex-1 resize-none"
                style={{ minHeight: '44px', maxHeight: '120px' }}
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
            <p className="mt-2 text-xs text-gray-500">
              Fitness guidance only. For medical advice, consult a healthcare professional.
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}
