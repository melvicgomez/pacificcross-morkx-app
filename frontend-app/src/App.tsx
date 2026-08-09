import { useState } from 'react';
import { FaCommentDots, FaTimes } from 'react-icons/fa';
import ChatMessageHistory from './components/ChatMessageHistory';

function App() {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div>
      <ChatMessageHistory isOpen={isOpen} />
      <div
        onClick={() => setIsOpen(!isOpen)}
        className="rounded-full absolute p-3 bottom-2 right-2 bg-slate-900 hover:cursor-pointer hover:bg-slate-800 transition-all duration-300"
      >
        {isOpen ? (
          <FaTimes className="text-xl text-teal-400" />
        ) : (
          <FaCommentDots className="text-xl text-teal-400" />
        )}
      </div>
    </div>
  );
}
export default App;
