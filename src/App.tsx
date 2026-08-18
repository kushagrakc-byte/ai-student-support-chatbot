import React, { useState, useEffect, useCallback } from 'react';
import { Navbar } from './components/Navbar';
import { ChatArea } from './components/ChatArea';
import { DocumentManager } from './components/DocumentManager';
import { RagExplorer } from './components/RagExplorer';
import { ChatMessage, DocumentRecord, KnowledgeBaseStats } from './types';

export default function App() {
  const [activeTab, setActiveTab] = useState<'chat' | 'documents' | 'explorer'>('chat');
  const [stats, setStats] = useState<KnowledgeBaseStats | null>(null);
  const [documents, setDocuments] = useState<DocumentRecord[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  // Initial welcome message
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome-msg',
      sender: 'assistant',
      text: `Hello! 👋 I am your **AI Student Support Assistant**.

I provide verified, document-grounded answers based strictly on the college circulars, course handbooks, fee structures, and departmental directories indexed in my knowledge base.

### What you can ask me:
* **Academic Procedures & Course Guides** — Syllabus, credits, course coordinators, and lab schedules (e.g. course codes like **BCS501 / BCS 501**).
* **Certificates & Student IDs** — Application procedures for bonafide certificates, transfer certificates, transcripts, and ID replacements.
* **Scholarships & Financial Aid** — Eligibility criteria, application portals, submission deadlines, and nodal office contacts.
* **Campus Facilities & Regulations** — Library schedules, hostel rules, curfew timings, and mess hours.
* **Examinations & Grading Rules** — Attendance eligibility thresholds, re-evaluation guidelines, and exam branch contacts.
* **Department Directory & Office Timings** — Contact numbers, official email addresses, room locations, and office operating hours.

💡 *To add or manage your college's official PDF documents or Excel spreadsheets, switch to the **Documents** tab.*`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      isGrounded: true
    }
  ]);

  // Load stats and documents
  const fetchStatsAndDocs = useCallback(async () => {
    try {
      const [statsRes, docsRes] = await Promise.all([
        fetch('/api/stats'),
        fetch('/api/documents')
      ]);

      if (statsRes.ok) {
        const statsData = await statsRes.json();
        setStats(statsData);
      }
      if (docsRes.ok) {
        const docsData = await docsRes.json();
        setDocuments(docsData);
      }
    } catch (err) {
      console.error('Failed to load initial data:', err);
    }
  }, []);

  useEffect(() => {
    fetchStatsAndDocs();
  }, [fetchStatsAndDocs]);

  // Send message to RAG Chatbot
  const handleSendMessage = async (query: string) => {
    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      sender: 'user',
      text: query,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setMessages((prev) => [...prev, userMsg]);
    setIsLoading(true);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: query })
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || `Server responded with status ${res.status}`);
      }

      const data = await res.json();

      const assistantMsg: ChatMessage = {
        id: `assistant-${Date.now()}`,
        sender: 'assistant',
        text: data.answer,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        sources: data.sources || [],
        isGrounded: data.isGrounded,
        retrievalSummary: data.retrievalSummary
      };

      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err) {
      console.error('Chat error:', err);
      const errorMsg: ChatMessage = {
        id: `assistant-${Date.now()}`,
        sender: 'assistant',
        text: `⚠️ **Error processing request:** ${(err as Error).message}\n\nPlease verify server connectivity or try again in a moment.`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        isGrounded: false
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleClearChat = () => {
    setMessages([
      {
        id: `welcome-${Date.now()}`,
        sender: 'assistant',
        text: 'Chat history cleared. How may I assist you with your college queries today?',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        isGrounded: true
      }
    ]);
  };

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col font-sans text-slate-900 selection:bg-indigo-500 selection:text-white">
      {/* Top Navigation */}
      <Navbar activeTab={activeTab} setActiveTab={setActiveTab} stats={stats} />

      {/* Main Content Area */}
      <main className="flex-1">
        {activeTab === 'chat' && (
          <ChatArea
            messages={messages}
            onSendMessage={handleSendMessage}
            isLoading={isLoading}
            onClearChat={handleClearChat}
          />
        )}

        {activeTab === 'documents' && (
          <DocumentManager
            documents={documents}
            onRefresh={fetchStatsAndDocs}
          />
        )}

        {activeTab === 'explorer' && <RagExplorer />}
      </main>
    </div>
  );
}
