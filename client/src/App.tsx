import { FormEvent, KeyboardEvent, useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  Bot,
  HeartPulse,
  Loader2,
  Send,
  ShieldCheck,
  Sparkles,
  User,
} from "lucide-react";
import ReactMarkdown from "react-markdown";

type ChatMessage = {
  id: string;
  role: "user" | "bot";
  text: string;
};

const API_URL = (
  import.meta.env.VITE_API_URL?.trim() ||
  `${window.location.protocol}//${window.location.hostname}:8080`
).replace(/\/$/, "");

const starterQuestions = [
  "What can cause a persistent headache?",
  "How can I manage mild fever at home?",
  "What are common symptoms of dehydration?",
];

function App() {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: crypto.randomUUID(),
      role: "bot",
      text: "Hello. Tell me what symptoms or medical question you want to understand, and I will answer using the available medical knowledge base.",
    },
  ]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  const sendMessage = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || isLoading) return;

    const userMessage: ChatMessage = {
      id: crypto.randomUUID(),
      role: "user",
      text: trimmed,
    };

    setMessages((current) => [...current, userMessage]);
    setInput("");
    setError("");
    setIsLoading(true);

    try {
      const response = await fetch(`${API_URL}/chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ msg: trimmed }),
      });

      if (!response.ok) {
        const details = await response.text();
        throw new Error(details || `Backend returned HTTP ${response.status}`);
      }

      const data: { answer?: string } = await response.json();
      const botMessage: ChatMessage = {
        id: crypto.randomUUID(),
        role: "bot",
        text: data.answer || "I could not find an answer for that question.",
      };

      setMessages((current) => [...current, botMessage]);
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Unable to reach the medical chatbot service.";
      setError(message);
      setMessages((current) => [
        ...current,
        {
          id: crypto.randomUUID(),
          role: "bot",
          text: "I could not get a response from the chat endpoint. Please try again in a moment.",
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    sendMessage(input);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      sendMessage(input);
    }
  };

  return (
    <main className="min-h-screen bg-slate-100 text-slate-950">
      <div className="mx-auto flex min-h-screen w-full max-w-6xl flex-col px-3 py-4 sm:px-6 lg:py-6">
        <header className="mb-4 rounded-lg border border-green-100 bg-white px-4 py-4 shadow-sm sm:px-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-green-600 text-white shadow-sm">
                <HeartPulse size={24} />
              </div>
              <div>
                <h1 className="text-xl font-semibold tracking-normal text-slate-950 sm:text-2xl">
                  Medical Assistant
                </h1>
                <p className="text-sm text-slate-500">
                  Clinical knowledge support powered by your Flask RAG API
                </p>
              </div>
            </div>
            <div className="flex w-fit items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-sm font-medium text-emerald-700">
              <ShieldCheck size={16} />
              Backend ready
            </div>
          </div>
        </header>

        <section className="grid min-h-0 flex-1 gap-4 lg:grid-cols-[minmax(0,1fr)_280px]">
          <div className="flex min-h-[70vh] flex-col overflow-hidden rounded-lg border border-green-100 bg-white shadow-md">
            <div className="border-b border-slate-200 px-4 py-3 sm:px-5">
              <div className="flex items-center gap-2 text-sm font-medium text-slate-700">
                <Bot size={18} className="text-green-600" />
                Chat session
              </div>
            </div>

            <div className="flex-1 overflow-y-auto bg-gradient-to-b from-white to-green-50/50 px-3 py-4 sm:px-5">
              <div className="space-y-3">
                {messages.map((message) => {
                  const isUser = message.role === "user";

                  return (
                    <div
                      key={message.id}
                      className={`flex items-start gap-3 ${isUser ? "justify-end" : "justify-start"}`}
                    >
                      {!isUser && (
                        <div className="mt-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-green-600 text-white shadow-sm">
                          <Bot size={18} />
                        </div>
                      )}

                      <div
                        className={`max-w-[86%] rounded-2xl px-4 py-3 text-sm leading-6 shadow-sm sm:max-w-[72%] ${
                          isUser
                            ? "rounded-tr-md bg-green-600 text-white"
                            : "rounded-tl-md border border-green-100 bg-white text-slate-800"
                        }`}
                      >
                        <ReactMarkdown
                          components={{
                            h1: ({ children }) => (
                              <h1 className="text-xl font-bold mb-2 mt-2">
                                {children}
                              </h1>
                            ),

                            h2: ({ children }) => (
                              <h2 className="text-lg font-semibold mb-2 mt-3">
                                {children}
                              </h2>
                            ),

                            p: ({ children }) => (
                              <p className="mb-2 leading-6">{children}</p>
                            ),

                            ul: ({ children }) => (
                              <ul className="list-disc ml-5 space-y-1 mb-3">
                                {children}
                              </ul>
                            ),

                            li: ({ children }) => (
                              <li className="leading-6">{children}</li>
                            ),
                          }}
                        >
                          {message.text.replace(/\n{2,}/g, "\n").trim()}
                        </ReactMarkdown>
                      </div>

                      {isUser && (
                        <div className="mt-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-200 text-slate-700">
                          <User size={18} />
                        </div>
                      )}
                    </div>
                  );
                })}

                {isLoading && (
                  <div className="flex items-start gap-3">
                    <div className="mt-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-green-600 text-white shadow-sm">
                      <Bot size={18} />
                    </div>
                    <div className="rounded-2xl rounded-tl-md border border-green-100 bg-white px-4 py-3 shadow-sm">
                      <div className="flex items-center gap-2 text-sm text-slate-600">
                        <Loader2
                          size={16}
                          className="animate-spin text-green-600"
                        />
                        Thinking
                      </div>
                    </div>
                  </div>
                )}

                <div ref={bottomRef} />
              </div>
            </div>

            {error && (
              <div className="border-t border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">
                <div className="flex items-start gap-2">
                  <AlertCircle size={18} className="mt-0.5 shrink-0" />
                  <span>{error}</span>
                </div>
              </div>
            )}

            <form
              onSubmit={handleSubmit}
              className="border-t border-slate-200 bg-white p-3 sm:p-4"
            >
              <div className="flex items-end gap-2 rounded-lg border border-slate-200 bg-slate-50 p-2 focus-within:border-green-400 focus-within:ring-2 focus-within:ring-green-100">
                <textarea
                  value={input}
                  onChange={(event) => setInput(event.target.value)}
                  onKeyDown={handleKeyDown}
                  rows={1}
                  disabled={isLoading}
                  placeholder="Describe symptoms or ask a medical question"
                  className="max-h-32 min-h-11 flex-1 resize-none bg-transparent px-2 py-2 text-sm text-slate-900 outline-none placeholder:text-slate-400 disabled:cursor-not-allowed disabled:opacity-60"
                />
                <button
                  type="submit"
                  disabled={!input.trim() || isLoading}
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-green-600 text-white shadow-sm transition hover:bg-green-700 disabled:cursor-not-allowed disabled:bg-slate-300"
                  aria-label="Send message"
                >
                  {isLoading ? (
                    <Loader2 size={19} className="animate-spin" />
                  ) : (
                    <Send size={19} />
                  )}
                </button>
              </div>
            </form>
          </div>

          <aside className="rounded-lg border border-green-100 bg-white p-4 shadow-sm lg:self-start">
            <div className="mb-4 flex items-center gap-2">
              <Sparkles size={18} className="text-green-600" />
              <h2 className="text-sm font-semibold text-slate-900">
                Quick questions
              </h2>
            </div>
            <div className="space-y-2">
              {starterQuestions.map((question) => (
                <button
                  key={question}
                  type="button"
                  onClick={() => sendMessage(question)}
                  disabled={isLoading}
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-left text-sm text-slate-700 transition hover:border-green-200 hover:bg-green-50 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {question}
                </button>
              ))}
            </div>
            <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs leading-5 text-amber-800">
              This assistant provides educational information only. For urgent
              symptoms or personal medical decisions, contact a licensed
              healthcare professional.
            </div>
          </aside>
        </section>
      </div>
    </main>
  );
}

export default App;
