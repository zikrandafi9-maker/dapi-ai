"use client";

import { useState, useRef, useEffect } from "react";

function DappAILogo() {
  return (
    <div className="flex items-center">
      {/* Lingkaran dengan huruf D */}
      <div className="w-12 h-12 bg-gradient-to-br from-green-400 to-gray-700 rounded-full flex items-center justify-center shadow-lg">
        <span className="text-2xl font-extrabold text-white">D</span>
      </div>

      {/* Tulisan AI futuristik nyambung */}
      <div className="-ml-3">
        <span className="text-2xl font-bold text-white tracking-wide align-middle">
          app<span className="text-green-400">AI</span>
        </span>
      </div>
    </div>
  );
}

type Message = { sender: "user" | "ai"; text: string; timestamp: string };
type Chat = {
  id: string;
  firstMessage: string; // hanya pertanyaan pertama user
  messages: Message[];
  createdAt: string;
};

export default function Home() {
  const [prompt, setPrompt] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  const [chatHistory, setChatHistory] = useState<Chat[]>([]);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);

  // Load dari localStorage
  useEffect(() => {
    const savedChats = localStorage.getItem("chatHistory");
    if (savedChats) {
      try {
        const parsed = JSON.parse(savedChats);
        if (Array.isArray(parsed)) {
          setChatHistory(parsed);
        } else {
          setChatHistory([]);
        }
      } catch {
        setChatHistory([]);
      }
    }
  }, []);

  // Simpan ke history (hanya pertanyaan pertama user)
  const saveChatToHistory = (newMessages: Message[]) => {
  let safeHistory = Array.isArray(chatHistory) ? chatHistory : [];

  if (newMessages.length === 1 && newMessages[0].sender === "user") {
    // Chat baru → simpan pesan pertama user
    const newChat: Chat = {
      id: Date.now().toString(),
      firstMessage: newMessages[0].text,
      messages: newMessages,
      createdAt: new Date().toLocaleString(),
    };

    safeHistory = [newChat, ...safeHistory].slice(0, 10);
  } else {
    // Update chat terakhir
    safeHistory = safeHistory.map((chat, i) =>
      i === 0 ? { ...chat, messages: newMessages } : chat
    );
  }

  setChatHistory(safeHistory);
  localStorage.setItem("chatHistory", JSON.stringify(safeHistory));
};


  // scroll otomatis
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };
  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  async function handleGenerate(e: React.FormEvent) {
    e.preventDefault();
    if (!prompt.trim()) return;

    const currentTimestamp = new Date().toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });

    const userMessage: Message = {
      sender: "user",
      text: prompt,
      timestamp: currentTimestamp,
    };
    const newMessages = [...messages, userMessage];
    setMessages(newMessages);
    setPrompt("");

    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(
          data?.error || "Gagal mendapatkan jawaban. Silakan coba lagi."
        );
      }

      const cleanOutput = data.output.replace(/\*+/g, "");
      const aiMessage: Message = {
        sender: "ai",
        text: cleanOutput,
        timestamp: new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        }),
      };

      const updatedMessages = [...newMessages, aiMessage];
      setMessages(updatedMessages);

      // simpan ke history (pakai aturan baru)
      saveChatToHistory(updatedMessages);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-col h-screen bg-gradient-to-br from-black/90 to-gray-700 font-sans antialiased">
      {/* Header */}
      <header className="relative p-1 bg-black shadow-lg z-10 border-b border-gray-800 flex items-center justify-center">
        <DappAILogo />
        {/* Tombol sidebar */}
        <div className="absolute left-4 top-1/2 -translate-y-1/2">
          <button
            onClick={() => setIsHistoryOpen(true)}
            className="text-white hover:text-gray-400"
          >
            ☰
          </button>
        </div>
      </header>

      {/* Sidebar History Chat */}
      <aside
        className={`fixed top-0 left-0 h-full w-64 bg-black text-white p-4 border-r border-gray-800 transform transition-transform duration-300 z-50
        ${isHistoryOpen ? "translate-x-0" : "-translate-x-full"}`}
      >
        <h2 className="font-bold mb-4 flex flex-row-reverse justify-between">
          History Chat
          <button
            onClick={() => setIsHistoryOpen(false)}
            className="text-gray-400 hover:text-white text-xs"
          >
            ☰
          </button>
        </h2>

        <div className="flex flex-col gap-2 overflow-y-auto max-h-[80vh]">
          {chatHistory.length === 0 ? (
            <p className="text-gray-500 text-sm">Belum ada history chat</p>
          ) : (
            chatHistory.map((chat) => (
              <button
                key={chat.id}
                className="bg-gray-700 hover:bg-gray-600 px-3 py-2 rounded-lg text-left text-sm transition"
                onClick={() => setMessages(chat.messages)}
              >
                {chat.firstMessage.slice(0, 20) || "Percakapan"}
                <div className="text-xs text-gray-400">{chat.createdAt}</div>
              </button>
            ))
          )}
        </div>

        {chatHistory.length > 0 && (
          <button
            onClick={() => {
              setChatHistory([]);
              localStorage.removeItem("chatHistory");
            }}
            className="mt-4 text-red-400 text-xs hover:text-red-600 transition"
          >
            Hapus Semua
          </button>
        )}
      </aside>

      {/* Chat Area */}
      <main className="flex-1 overflow-y-auto p-4 space-y-3 bg-[url('https://placehold.co/600x400/2C3E50/E0F2F7/&text=Tech+Robot+Background')] bg-cover bg-center bg-fixed">
        {messages.length === 0 && (
          <div className="flex justify-center items-center h-full text-white text-center text-lg px-4">
            <p className="p-4 bg-gray-800 rounded-lg shadow-sm">
              Mulai percakapan DappAI agar pengetahuanmu lebih luas!
            </p>
          </div>
        )}

        {messages.map((msg, index) => (
          <div
            key={index}
            className={`flex w-full ${
              msg.sender === "user" ? "justify-end" : "justify-start"
            } animate-fade-in`}
          >
            <div
              className={`relative py-3 px-4 rounded-2xl max-w-[75%] md:max-w-[65%] shadow-lg text-sm leading-relaxed transition-all duration-200 mx-6 sm:mx-40 ${
                msg.sender === "user"
                  ? "bg-gradient-to-br from-gray-600 to-black text-white rounded-br-none"
                  : "bg-gradient-to-br from-gray-900 to-black text-green-100 rounded-bl-none"
              }`}
            >
              <p className="whitespace-pre-wrap break-words">{msg.text}</p>
            </div>
          </div>
        ))}

        {loading && (
          <div className="flex justify-start">
            <div className="bg-gray-700 p-2 rounded-lg max-w-[75%] shadow-sm text-green-200 text-sm animate-pulse sm:mx-40">
              <span>DappAI sedang mengetik...</span>
            </div>
          </div>
        )}
        {error && (
          <div className="flex justify-center">
            <div className="bg-red-900 border border-red-700 text-red-300 px-4 py-2 rounded-lg text-sm">
              Error: {error}
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </main>

      {/* Input Area */}
      <form
        onSubmit={handleGenerate}
        className="flex items-center p-3 bg-black shadow-xl border-t border-gray-800 z-10"
      >
        <div className="relative flex-grow mr-5">
          <textarea
            className="w-full pl-4 pr-12 py-3 border border-gray-700 rounded-full resize-none focus:outline-none focus:ring-2 focus:ring-green-500 transition-all duration-200 text-black bg-white overflow-y-auto max-h-40"
            rows={1}
            placeholder="Kirim pesan ke DappAI..."
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                handleGenerate(e);
              }
            }}
          />
        </div>
        <button
          className="px-4 py-2 rounded-lg bg-gradient-to-r from-gray-400 to-gray-600 text-black font-semibold shadow-md transition-transform transform hover:scale-105 active:scale-95"
          disabled={loading || !prompt.trim()}
          type="submit"
        >
          Kirim
        </button>
      </form>
    </div>
  );
}
