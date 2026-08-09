import { useEffect, useRef, useState } from 'react';
import { FaPaperPlane, FaSpinner } from 'react-icons/fa';
import ReactMarkdown from 'react-markdown';
import { sendPrompt } from '../services/prompt.service';

const markdownComponents = {
  p: ({ children }: { children?: React.ReactNode }) => (
    <p className="m-0 last:mb-0 mb-1.5">{children}</p>
  ),
  ul: ({ children }: { children?: React.ReactNode }) => (
    <ul className="list-disc pl-4 my-1">{children}</ul>
  ),
  ol: ({ children }: { children?: React.ReactNode }) => (
    <ol className="list-decimal pl-4 my-1">{children}</ol>
  ),
  a: ({ children, href }: { children?: React.ReactNode; href?: string }) => (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className="underline hover:no-underline"
    >
      {children}
    </a>
  ),
  code: ({ children }: { children?: React.ReactNode }) => (
    <code className="bg-black/20 rounded px-1 py-0.5 font-mono text-[11px]">
      {children}
    </code>
  ),
  pre: ({ children }: { children?: React.ReactNode }) => (
    <pre className="bg-black/20 rounded p-1.5 my-1 overflow-x-auto">
      {children}
    </pre>
  ),
};

type ChatMessageHistoryProps = {
  isOpen: boolean;
};

type Message = {
  id: number;
  text: string;
  sender: 'user' | 'response';
};

const initialMessages: Message[] = [];

function ChatMessageHistory({ isOpen }: ChatMessageHistoryProps) {
  const [messages, setMessages] = useState<Message[]>(initialMessages);
  const [draft, setDraft] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [messages, isLoading]);

  if (!isOpen) {
    return null;
  }

  const handleSend = async () => {
    const text = draft.trim();
    if (!text || isLoading) {
      return;
    }
    setMessages((prev) => [
      ...prev,
      { id: prev.length + 1, text, sender: 'user' },
    ]);
    setDraft('');
    setIsLoading(true);
    try {
      const { response } = await sendPrompt(text);
      setMessages((prev) => [
        ...prev,
        { id: prev.length + 1, text: response, sender: 'response' },
      ]);
    } catch (error) {
      setMessages((prev) => [
        ...prev,
        {
          id: prev.length + 1,
          text: 'Something went wrong. Please try again.',
          sender: 'response',
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="bg-slate-900 text-white h-96 w-80 shadow-lg absolute bottom-14 right-2 flex flex-col">
      {isLoading && (
        <div className="absolute bottom-14 left-1/2 -translate-x-1/2 z-1 flex items-center gap-1.5 rounded-full bg-slate-700 px-2.5 py-1 text-xs text-slate-200 shadow">
          <FaSpinner className="animate-spin text-[10px]" />
          Waiting for response...
        </div>
      )}
      <div
        ref={scrollRef}
        className="chat-scroll flex-1 overflow-y-auto p-1.5 space-y-3"
      >
        {messages.length === 0 && (
          <div className="h-full flex items-center justify-center text-slate-400">
            How I can help you today?
          </div>
        )}
        {messages.map((message) => (
          <div
            key={message.id}
            className={`flex ${message.sender === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-[75%] rounded-lg px-3 py-2 text-xs ${
                message.sender === 'user'
                  ? 'bg-teal-500 text-slate-900'
                  : 'bg-slate-700 text-white'
              }`}
            >
              <ReactMarkdown components={markdownComponents}>
                {message.text}
              </ReactMarkdown>
            </div>
          </div>
        ))}
      </div>

      <div className="flex items-center gap-2 border-t border-slate-700 p-2">
        <textarea
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              handleSend();
            }
          }}
          placeholder="Type a message..."
          rows={1}
          className="flex-1 bg-slate-800 text-white text-xs rounded-2xl px-3 py-1.5 outline-none placeholder:text-slate-400 resize-none leading-tight"
        />
        <button
          onClick={handleSend}
          disabled={!draft.trim() || isLoading}
          className="rounded-full p-2 bg-teal-500 enabled:hover:bg-teal-400 transition-colors duration-200 text-slate-900 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <FaPaperPlane className="text-xs" />
        </button>
      </div>
    </div>
  );
}
export default ChatMessageHistory;
