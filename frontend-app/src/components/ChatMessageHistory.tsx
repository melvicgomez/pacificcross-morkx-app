import { useState } from 'react';
import { FaPaperPlane } from 'react-icons/fa';

type ChatMessageHistoryProps = {
  isOpen: boolean;
};

type Message = {
  id: number;
  text: string;
  sender: 'user' | 'response';
};

const initialMessages: Message[] = [
  // { id: 1, text: 'Hi! How can I help you today?', sender: 'response' },
  // { id: 2, text: 'I have a question about my account.', sender: 'user' },
  // { id: 3, text: 'I have a question about my account.', sender: 'response' },
  // { id: 4, text: 'I have a question about my account.', sender: 'user' },
  // { id: 5, text: 'I have a question about my account.', sender: 'response' },
  // { id: 6, text: 'I have a question about my account.', sender: 'user' },
  // { id: 7, text: 'I have a question about my account.', sender: 'response' },
];

function ChatMessageHistory({ isOpen }: ChatMessageHistoryProps) {
  const [messages, setMessages] = useState<Message[]>(initialMessages);
  const [draft, setDraft] = useState('');

  if (!isOpen) {
    return null;
  }

  const handleSend = () => {
    const text = draft.trim();
    if (!text) {
      return;
    }
    setMessages((prev) => [
      ...prev,
      { id: prev.length + 1, text, sender: 'user' },
    ]);
    setDraft('');
  };

  return (
    <div className="bg-slate-900 text-white h-96 w-80 shadow-lg absolute bottom-14 right-2 flex flex-col">
      <div className="chat-scroll flex-1 overflow-y-auto p-1.5 space-y-3">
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
              className={`max-w-[75%] rounded-lg px-3 py-2 text-sm ${
                message.sender === 'user'
                  ? 'bg-teal-500 text-slate-900'
                  : 'bg-slate-700 text-white'
              }`}
            >
              {message.text}
            </div>
          </div>
        ))}
      </div>
      <div className="flex items-center gap-2 border-t border-slate-700 p-2">
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              handleSend();
            }
          }}
          placeholder="Type a message..."
          className="flex-1 bg-slate-800 text-white text-sm rounded-full px-3 py-2 outline-none placeholder:text-slate-400"
        />
        <button
          onClick={handleSend}
          className="rounded-full p-2 bg-teal-500 hover:bg-teal-400 transition-colors duration-200 text-slate-900"
        >
          <FaPaperPlane className="text-sm" />
        </button>
      </div>
    </div>
  );
}
export default ChatMessageHistory;
