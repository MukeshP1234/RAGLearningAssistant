
import React, { useState, useRef, useEffect } from 'react';
import { ChatSession, DifficultyLevel, Message } from '../types';
import { generateRAGResponse } from '../services/geminiService';
import { retriever } from '../services/vectorService';

interface ChatInterfaceProps {
  session: ChatSession;
  onUpdateSession: (updates: Partial<ChatSession>) => void;
  hasDocs: boolean;
  onOpenLibrary: () => void;
}

const LEVEL_DESCRIPTIONS = {
  [DifficultyLevel.EASY]: "Simplified language, bullet points, and basic definitions for quick learning.",
  [DifficultyLevel.MEDIUM]: "Balanced technical depth, explains concepts and cause-and-effect relationships.",
  [DifficultyLevel.HARD]: "Deep technical rigor, edge cases, and advanced terminology for subject mastery."
};

const ChatInterface: React.FC<ChatInterfaceProps> = ({ session, onUpdateSession, hasDocs, onOpenLibrary }) => {
  const [inputValue, setInputValue] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [session.messages, isTyping]);

  const handleClearHistory = () => {
    if (window.confirm("Are you sure you want to clear the message history for this session?")) {
      onUpdateSession({ messages: [], title: 'New Chat' });
    }
  };

  const handleSend = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!inputValue.trim() || isTyping || !hasDocs) return;

    const userMessage: Message = {
      id: crypto.randomUUID(),
      role: 'user',
      content: inputValue,
      timestamp: new Date().toISOString()
    };

    const newMessages = [...session.messages, userMessage];
    onUpdateSession({ messages: newMessages });
    setInputValue('');
    setIsTyping(true);

    try {
      const context = retriever.search(userMessage.content);
      const responseContent = await generateRAGResponse(
        userMessage.content,
        context || "The requested information was not found in the documents.",
        session.difficulty
      );

      const botMessage: Message = {
        id: crypto.randomUUID(),
        role: 'assistant',
        content: responseContent,
        timestamp: new Date().toISOString()
      };

      onUpdateSession({ 
        messages: [...newMessages, botMessage],
        title: session.messages.length === 0 ? userMessage.content.slice(0, 40) + (userMessage.content.length > 40 ? '...' : '') : session.title
      });
    } catch (error) {
      console.error(error);
    } finally {
      setIsTyping(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col relative h-full">
      <header className="p-4 border-b border-[#30363d] flex items-center justify-between bg-[#0d1117] z-10 shadow-sm">
        <div className="flex items-center space-x-3">
          <i className="fas fa-brain text-blue-500"></i>
          <h2 className="font-bold text-white truncate max-w-[200px]">{session.title}</h2>
        </div>

        <div className="flex items-center space-x-2">
          <div className="flex items-center bg-[#161b22] p-1 rounded-lg border border-[#30363d] shadow-inner">
            {[DifficultyLevel.EASY, DifficultyLevel.MEDIUM, DifficultyLevel.HARD].map((level) => (
              <button
                key={level}
                onClick={() => onUpdateSession({ difficulty: level })}
                title={LEVEL_DESCRIPTIONS[level]}
                className={`px-3 py-1.5 rounded-md text-[10px] font-black uppercase tracking-wider transition-all ${
                  session.difficulty === level 
                  ? 'bg-blue-600 text-white' 
                  : 'text-[#8b949e] hover:text-white hover:bg-[#21262d]'
                }`}
              >
                {level === DifficultyLevel.EASY ? 'Beginner' : level === DifficultyLevel.MEDIUM ? 'Intermed.' : 'Expert'}
              </button>
            ))}
          </div>

          <button 
            onClick={handleClearHistory}
            className="p-2 text-[#8b949e] hover:text-red-400 transition-colors"
            title="Clear Chat History"
          >
            <i className="fas fa-broom"></i>
          </button>
        </div>
      </header>

      <div 
        ref={scrollRef}
        className="flex-1 overflow-y-auto p-6 space-y-6 bg-[#010409]"
      >
        {!hasDocs && (
          <div className="flex flex-col items-center justify-center h-full text-center space-y-4 max-w-md mx-auto">
            <div className="w-16 h-16 bg-yellow-500/10 rounded-full flex items-center justify-center text-yellow-500 border border-yellow-500/20">
              <i className="fas fa-exclamation-circle text-2xl"></i>
            </div>
            <h3 className="text-xl font-bold text-white">Missing Knowledge Source</h3>
            <p className="text-[#8b949e] text-sm leading-relaxed">
              Upload documents to the library. The AI can only answer questions using your provided files as context.
            </p>
            <button 
              onClick={onOpenLibrary}
              className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold text-sm transition-all active:scale-95 shadow-lg shadow-blue-600/10"
            >
              Open Document Library
            </button>
          </div>
        )}

        {hasDocs && session.messages.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full text-center space-y-4 opacity-80">
            <div className="w-20 h-20 bg-[#161b22] rounded-3xl flex items-center justify-center text-[#30363d] border border-[#30363d]">
              <i className="fas fa-comment-dots text-3xl"></i>
            </div>
            <h3 className="text-2xl font-bold text-white">What would you like to learn?</h3>
            <p className="text-[#8b949e] text-sm max-w-xs">
              Current level: <span className="text-blue-400 font-bold uppercase">{session.difficulty}</span>
            </p>
          </div>
        )}

        {session.messages.map((msg) => (
          <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[90%] md:max-w-[80%] ${msg.role === 'user' ? 'bg-blue-600 text-white' : 'bg-[#161b22] text-[#c9d1d9] border border-[#30363d]'} rounded-2xl p-5 shadow-xl`}>
              <div className="flex items-center space-x-2 mb-3 opacity-60 text-[9px] font-black uppercase tracking-widest border-b border-current/10 pb-2">
                <i className={msg.role === 'user' ? 'fas fa-user' : 'fas fa-robot'}></i>
                <span>{msg.role === 'user' ? 'Question' : `AI ${session.difficulty} Level Response`}</span>
              </div>
              <div className="text-sm leading-relaxed whitespace-pre-wrap prose prose-invert max-w-none">
                {msg.content}
              </div>
            </div>
          </div>
        ))}
        {isTyping && (
          <div className="flex justify-start">
            <div className="bg-[#161b22] border border-[#30363d] rounded-2xl p-4 flex items-center space-x-2">
              <span className="text-[10px] font-bold text-blue-500 uppercase animate-pulse">Consulting Documents...</span>
            </div>
          </div>
        )}
      </div>

      <footer className="p-4 border-t border-[#30363d] bg-[#0d1117]">
        <form onSubmit={handleSend} className="max-w-4xl mx-auto relative group">
          <input
            type="text"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            disabled={!hasDocs || isTyping}
            placeholder={hasDocs ? "Type your question here..." : "No context available..."}
            className="w-full bg-[#161b22] border border-[#30363d] rounded-2xl py-4 px-6 pr-14 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all placeholder-[#484f58] group-hover:border-[#484f58]"
          />
          <button 
            type="submit"
            disabled={!inputValue.trim() || isTyping || !hasDocs}
            className="absolute right-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-xl flex items-center justify-center transition-all text-blue-500 hover:bg-blue-500/10 disabled:opacity-30 disabled:hover:bg-transparent"
          >
            <i className="fas fa-arrow-up"></i>
          </button>
        </form>
      </footer>
    </div>
  );
};

export default ChatInterface;
