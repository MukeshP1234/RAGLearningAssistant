
import React, { useState, useEffect } from 'react';
import { AppDocument, ChatSession, DifficultyLevel, Message } from './types';
import Sidebar from './components/Sidebar';
import ChatInterface from './components/ChatInterface';
import DocumentLibrary from './components/DocumentLibrary';
import { retriever } from './services/vectorService';

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'chat' | 'library'>('chat');
  const [documents, setDocuments] = useState<AppDocument[]>([]);
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [debugStats, setDebugStats] = useState({ docCount: 0, chunkCount: 0 });

  useEffect(() => {
    const savedDocs = localStorage.getItem('rag_docs');
    const savedSessions = localStorage.getItem('rag_sessions');
    
    if (savedDocs) setDocuments(JSON.parse(savedDocs));
    if (savedSessions) {
      const parsed = JSON.parse(savedSessions);
      setSessions(parsed);
      if (parsed.length > 0) setActiveSessionId(parsed[0].id);
    } else {
      handleNewSession();
    }
    
    updateStats();
  }, []);

  const updateStats = () => {
    setDebugStats(retriever.getStats());
  };

  const handleDocumentDelete = (id: string) => {
    const updated = documents.filter(d => d.id !== id);
    setDocuments(updated);
    localStorage.setItem('rag_docs', JSON.stringify(updated));
    retriever.deleteDocument(id);
    updateStats();
  };

  const handleNewSession = () => {
    const newSession: ChatSession = {
      id: crypto.randomUUID(),
      title: 'New Chat',
      messages: [],
      difficulty: DifficultyLevel.MEDIUM,
      lastUpdated: new Date().toISOString()
    };
    const updated = [newSession, ...sessions];
    setSessions(updated);
    setActiveSessionId(newSession.id);
    localStorage.setItem('rag_sessions', JSON.stringify(updated));
    setActiveTab('chat');
  };

  const handleDeleteSession = (id: string) => {
    const updated = sessions.filter(s => s.id !== id);
    setSessions(updated);
    localStorage.setItem('rag_sessions', JSON.stringify(updated));
    
    if (activeSessionId === id) {
      if (updated.length > 0) {
        setActiveSessionId(updated[0].id);
      } else {
        handleNewSession();
      }
    }
  };

  const updateSession = (sessionId: string, updates: Partial<ChatSession>) => {
    const updated = sessions.map(s => s.id === sessionId ? { ...s, ...updates, lastUpdated: new Date().toISOString() } : s);
    setSessions(updated);
    localStorage.setItem('rag_sessions', JSON.stringify(updated));
  };

  return (
    <div className="flex h-screen bg-[#0d1117] text-[#c9d1d9] overflow-hidden">
      <Sidebar 
        activeTab={activeTab} 
        setActiveTab={setActiveTab}
        sessions={sessions}
        activeSessionId={activeSessionId}
        setActiveSessionId={setActiveSessionId}
        onNewChat={handleNewSession}
        onDeleteSession={handleDeleteSession}
        stats={debugStats}
        onRefreshStats={updateStats}
      />

      <main className="flex-1 flex flex-col min-w-0">
        {activeTab === 'chat' && activeSessionId ? (
          <ChatInterface 
            session={sessions.find(s => s.id === activeSessionId)!}
            onUpdateSession={(updates) => updateSession(activeSessionId, updates)}
            hasDocs={documents.length > 0}
            onOpenLibrary={() => setActiveTab('library')}
          />
        ) : (
          <DocumentLibrary 
            documents={documents}
            setDocuments={(docs) => {
              setDocuments(docs);
              localStorage.setItem('rag_docs', JSON.stringify(docs));
              updateStats();
            }}
            onDeleteDoc={handleDocumentDelete}
          />
        )}
      </main>
    </div>
  );
};

export default App;
