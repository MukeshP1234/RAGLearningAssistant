
import React from 'react';
import { ChatSession } from '../types';

interface SidebarProps {
  activeTab: 'chat' | 'library';
  setActiveTab: (tab: 'chat' | 'library') => void;
  sessions: ChatSession[];
  activeSessionId: string | null;
  setActiveSessionId: (id: string) => void;
  onNewChat: () => void;
  onDeleteSession: (id: string) => void;
  stats: { docCount: number, chunkCount: number };
  onRefreshStats: () => void;
}

const Sidebar: React.FC<SidebarProps> = ({ 
  activeTab, 
  setActiveTab, 
  sessions, 
  activeSessionId, 
  setActiveSessionId,
  onNewChat,
  onDeleteSession,
  stats,
  onRefreshStats
}) => {
  return (
    <div className="w-64 border-r border-[#30363d] flex flex-col bg-[#010409]">
      <div className="p-4 flex items-center space-x-3 border-b border-[#30363d]">
        <div className="w-8 h-8 bg-blue-600 rounded flex items-center justify-center text-white">
          <i className="fas fa-book-open"></i>
        </div>
        <div>
          <h1 className="font-bold text-sm tracking-tight text-white">RAG Assistant</h1>
          <p className="text-[10px] text-[#8b949e]">AI Learning Lab</p>
        </div>
      </div>

      <nav className="p-2 space-y-1">
        <button 
          onClick={() => setActiveTab('chat')}
          className={`w-full flex items-center justify-between p-2 rounded-md transition-colors ${activeTab === 'chat' ? 'bg-[#161b22] text-white shadow-sm' : 'text-[#8b949e] hover:bg-[#161b22] hover:text-white'}`}
        >
          <div className="flex items-center space-x-3">
            <i className="fas fa-comment-dots"></i>
            <span className="text-sm font-medium">Chat</span>
          </div>
        </button>
        <button 
          onClick={() => setActiveTab('library')}
          className={`w-full flex items-center justify-between p-2 rounded-md transition-colors ${activeTab === 'library' ? 'bg-[#161b22] text-white shadow-sm' : 'text-[#8b949e] hover:bg-[#161b22] hover:text-white'}`}
        >
          <div className="flex items-center space-x-3">
            <i className="fas fa-stream"></i>
            <span className="text-sm font-medium">Document Library</span>
          </div>
        </button>
      </nav>

      <div className="px-2 mt-4">
        <button 
          onClick={onNewChat}
          className="w-full flex items-center justify-center space-x-2 p-2 rounded-md border border-[#30363d] text-white hover:bg-blue-600 hover:border-blue-600 transition-all"
        >
          <i className="fas fa-plus text-xs"></i>
          <span className="text-sm font-bold">New Chat</span>
        </button>
      </div>

      <div className="flex-1 mt-6 px-2 overflow-y-auto">
        <h2 className="px-2 mb-2 text-[10px] uppercase font-bold text-[#484f58] tracking-wider">Session History</h2>
        <div className="space-y-1">
          {sessions.map(session => (
            <div 
              key={session.id}
              className={`group flex items-center justify-between p-2 rounded-md transition-colors ${activeSessionId === session.id ? 'bg-[#21262d] text-white' : 'text-[#8b949e] hover:bg-[#161b22] hover:text-white'}`}
            >
              <button
                onClick={() => {
                  setActiveTab('chat');
                  setActiveSessionId(session.id);
                }}
                className="flex-1 text-left truncate mr-2"
              >
                <div className="text-xs font-medium truncate">{session.title}</div>
                <div className="text-[9px] opacity-60">
                  {new Date(session.lastUpdated).toLocaleDateString()}
                </div>
              </button>
              <button 
                onClick={(e) => {
                  e.stopPropagation();
                  onDeleteSession(session.id);
                }}
                className="opacity-0 group-hover:opacity-100 p-1 hover:text-red-400 transition-all"
                title="Delete Session"
              >
                <i className="fas fa-trash-alt text-[10px]"></i>
              </button>
            </div>
          ))}
        </div>
      </div>

      <div className="p-3 border-t border-[#30363d] bg-[#0d1117]">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center space-x-2 text-[#8b949e]">
            <i className="fas fa-book text-[10px]"></i>
            <span className="text-[10px] font-bold uppercase">System Status</span>
          </div>
          <button onClick={onRefreshStats} title="Refresh stats" className="text-[#8b949e] hover:text-white transition-colors">
            <i className="fas fa-sync-alt text-[10px]"></i>
          </button>
        </div>
        <div className="space-y-1">
          <div className="flex justify-between text-[11px] text-[#8b949e]">
            <span>Knowledge Base:</span>
            <span className="font-mono text-white">{stats.docCount} docs</span>
          </div>
          <div className="flex justify-between text-[11px] text-[#8b949e]">
            <span>Semantic Index:</span>
            <span className="font-mono text-white">{stats.chunkCount} units</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Sidebar;
