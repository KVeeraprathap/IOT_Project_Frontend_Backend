import { useState, useRef, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Bot, Send, User, MessageSquare, ShieldCheck, Sparkles, FileText } from 'lucide-react';

interface ChatMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  timestamp: string;
}

export function AISetupAssistant() {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'm1',
      sender: 'assistant',
      text: 'Welcome to AI Site Configuration! I can help you auto-fill details, map sensors, or extract building geometries from your CAD floor plans.',
      timestamp: '09:50 AM',
    },
    {
      id: 'm2',
      sender: 'assistant',
      text: 'You can upload a DXF/PDF blueprint, or ask me setup questions directly.',
      timestamp: '09:51 AM',
    },
  ]);
  const [inputValue, setInputValue] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isTyping]);

  const quickChips = [
    'How to add new site?',
    'Do you want AI to auto-fill site configuration?',
    'Upload blueprint or share basic site details...',
  ];

  const handleSend = (textToSend: string) => {
    if (!textToSend.trim()) return;

    const userMsg: ChatMessage = {
      id: 'u-' + Date.now(),
      sender: 'user',
      text: textToSend,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputValue('');
    setIsTyping(true);

    // Simulate AI response
    setTimeout(() => {
      let replyText = "I can analyze your request and assist in mapping the building nodes. Please upload your CAD blueprint files so I can auto-configure the layout coordinates.";
      
      const lower = textToSend.toLowerCase();
      if (lower.includes('add') || lower.includes('how')) {
        replyText = "To add a site: 1. Fill in the Site Information card. 2. Provide coordinates for map pinning. 3. Define the building count. I can extract all of this automatically if you click 'Upload CAD File'.";
      } else if (lower.includes('auto-fill') || lower.includes('ai')) {
        replyText = "Yes! I can auto-configure floors, HVAC units, and fire sensors. Just click the 'Upload CAD File' or drop your blueprint inside the building tab configuration panels.";
      } else if (lower.includes('blueprint') || lower.includes('cad') || lower.includes('file')) {
        replyText = "We support AutoCAD DWG, DXF, and vectorized PDF blueprints. Once uploaded, my deep learning agent extracts floor boundaries and lists the structures in 10-15 seconds.";
      }

      const assistantMsg: ChatMessage = {
        id: 'a-' + Date.now(),
        sender: 'assistant',
        text: replyText,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      setMessages((prev) => [...prev, assistantMsg]);
      setIsTyping(false);
    }, 1200);
  };

  return (
    <div className="flex flex-col h-full rounded-2xl border border-slate-200 bg-white shadow-xl overflow-hidden">
      {/* Bot Header Card (mockup companion card) */}
      <div className="bg-gradient-to-br from-slate-900 via-slate-800 to-blue-950 p-5 text-white relative">
        <div className="absolute right-4 top-4 flex h-6 w-6 items-center justify-center rounded-full bg-blue-500/20 text-blue-400">
          <Sparkles className="h-3.5 w-3.5" />
        </div>

        <div className="flex items-center gap-3">
          <div className="relative h-11 w-11 shrink-0 rounded-full bg-blue-600 flex items-center justify-center border-2 border-white/20">
            <Bot className="h-6 w-6 text-white" />
            <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-slate-900 bg-emerald-400" />
          </div>
          <div>
            <h4 className="text-sm font-extrabold tracking-normal">AI Setup Assistant</h4>
            <p className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider">Your intelligent setup companion</p>
          </div>
        </div>

        {/* Circular Progress Gauge */}
        <div className="mt-5 flex items-center gap-4 bg-white/5 rounded-xl px-4 py-3 border border-white/10">
          <div className="relative h-12 w-12 shrink-0">
            {/* SVG Arc for Progress Ring */}
            <svg viewBox="0 0 36 36" className="h-full w-full">
              <path
                className="text-white/10"
                strokeWidth="3.5"
                stroke="currentColor"
                fill="none"
                d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
              />
              <path
                className="text-blue-400"
                strokeDasharray="75, 100"
                strokeWidth="3.5"
                strokeLinecap="round"
                stroke="currentColor"
                fill="none"
                d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
              />
            </svg>
            <div className="absolute inset-0 flex items-center justify-center text-xs font-black text-white font-mono">
              75%
            </div>
          </div>
          <div className="leading-snug">
            <div className="text-[11px] font-black uppercase text-blue-400 tracking-wider">Setup Efficiency</div>
            <div className="text-[12px] font-bold text-slate-200">Welcome to AI Site Configuration</div>
          </div>
        </div>
      </div>

      {/* Chat Messages Container */}
      <div
        ref={scrollRef}
        className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50 min-h-[200px] max-h-[360px]"
      >
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex items-start gap-2.5 ${msg.sender === 'user' ? 'flex-row-reverse' : ''}`}
          >
            <div
              className={`h-7 w-7 rounded-full shrink-0 flex items-center justify-center text-xs font-bold ${
                msg.sender === 'user' ? 'bg-slate-700 text-white' : 'bg-blue-100 text-blue-700'
              }`}
            >
              {msg.sender === 'user' ? <User className="h-4 w-4" /> : <Bot className="h-4 w-4" />}
            </div>
            <div
              className={`max-w-[78%] rounded-2xl px-4 py-2.5 text-xs font-medium leading-relaxed shadow-sm ${
                msg.sender === 'user'
                  ? 'bg-slate-800 text-white rounded-tr-none'
                  : 'bg-white text-slate-800 border border-slate-100 rounded-tl-none'
              }`}
            >
              <p>{msg.text}</p>
              <span className="block mt-1 text-[9px] text-right font-semibold text-slate-400">
                {msg.timestamp}
              </span>
            </div>
          </div>
        ))}

        {isTyping && (
          <div className="flex items-start gap-2.5">
            <div className="h-7 w-7 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center">
              <Bot className="h-4 w-4" />
            </div>
            <div className="bg-white border border-slate-100 rounded-2xl rounded-tl-none px-4 py-3 shadow-sm flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-blue-600 animate-bounce" style={{ animationDelay: '0ms' }} />
              <span className="h-2 w-2 rounded-full bg-blue-600 animate-bounce" style={{ animationDelay: '150ms' }} />
              <span className="h-2 w-2 rounded-full bg-blue-600 animate-bounce" style={{ animationDelay: '300ms' }} />
            </div>
          </div>
        )}
      </div>

      {/* Suggested Quick Chip Responses */}
      <div className="px-4 py-2.5 bg-white border-t border-slate-100">
        <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2 flex items-center gap-1">
          <MessageSquare className="h-3 w-3" />
          <span>Quick Help Suggestions</span>
        </div>
        <div className="flex flex-col gap-1.5">
          {quickChips.map((chip, idx) => (
            <button
              key={idx}
              onClick={() => handleSend(chip)}
              className="text-left text-[11px] font-semibold text-slate-700 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 hover:bg-blue-50 hover:border-blue-200 transition text-ellipsis overflow-hidden whitespace-nowrap"
            >
              {chip}
            </button>
          ))}
        </div>
      </div>

      {/* Message Input Form */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSend(inputValue);
        }}
        className="p-3 bg-white border-t border-slate-200 flex items-center gap-2"
      >
        <input
          type="text"
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          placeholder="Ask me anything about site setup..."
          className="flex-1 min-h-10 border border-slate-200 rounded-lg px-3.5 text-xs font-semibold focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 bg-slate-50/50"
        />
        <button
          type="submit"
          className="h-10 w-10 shrink-0 bg-blue-600 text-white rounded-lg flex items-center justify-center hover:bg-blue-700 transition"
          aria-label="Send message"
        >
          <Send className="h-4 w-4" />
        </button>
      </form>
    </div>
  );
}
