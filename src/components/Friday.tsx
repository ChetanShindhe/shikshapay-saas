"use client";

import { useState } from "react";

type Msg = { from: "user" | "friday"; text: string };

export default function Friday() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<Msg[]>([
    { from: "friday", text: "Hi! Main FRIDAY hu. Padhai me kuch poochna hai?" },
  ]);

  async function send() {
    const text = input.trim();
    if (!text || loading) return;
    setInput("");
    setMessages((m) => [...m, { from: "user", text }]);
    setLoading(true);
    try {
      const base = process.env.NEXT_PUBLIC_API_URL || "https://shikshapay-backend.onrender.com";
      const res = await fetch(`${base}/api/friday`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text }),
      });
      const data = await res.json();
      setMessages((m) => [...m, { from: "friday", text: data.reply || "Samajh nahi aaya." }]);
    } catch {
      setMessages((m) => [...m, { from: "friday", text: "Connection nahi ho raha, thodi der baad try karo." }]);
    }
    setLoading(false);
  }

  return (
    <>
      <button
        onClick={() => setOpen(!open)}
        className="fixed bottom-5 right-5 z-50 h-14 w-14 rounded-full bg-blue-600 text-2xl text-white shadow-lg"
      >
        {open ? "✕" : "🤖"}
      </button>

      {open && (
        <div className="fixed bottom-24 right-5 z-50 flex h-96 w-80 flex-col rounded-2xl bg-white shadow-2xl">
          <div className="rounded-t-2xl bg-blue-600 p-3 font-bold text-white">FRIDAY</div>
          <div className="flex-1 space-y-2 overflow-y-auto p-3">
            {messages.map((m, i) => (
              <div
                key={i}
                className={
                  m.from === "user"
                    ? "ml-auto w-fit max-w-[80%] rounded-2xl bg-blue-600 px-3 py-2 text-sm text-white"
                    : "w-fit max-w-[80%] rounded-2xl bg-slate-100 px-3 py-2 text-sm"
                }
              >
                {m.text}
              </div>
            ))}
            {loading && <div className="text-sm text-slate-400">FRIDAY soch rahi hai...</div>}
          </div>
          <div className="flex gap-2 border-t p-2">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && send()}
              placeholder="FRIDAY se poochho..."
              className="flex-1 rounded-full border px-3 py-2 text-sm outline-none"
            />
            <button onClick={send} className="rounded-full bg-blue-600 px-4 text-sm text-white">
              Bhejo
            </button>
          </div>
        </div>
      )}
    </>
  );
}
