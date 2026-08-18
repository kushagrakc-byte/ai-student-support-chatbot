import React, { useState, useRef, useEffect } from 'react';
import Markdown from 'react-markdown';
import {
  Send,
  Bot,
  User,
  Sparkles,
  BookOpen,
  HelpCircle,
  FileText,
  CheckCircle2,
  AlertTriangle,
  RotateCcw,
  Copy,
  Check,
  ChevronDown,
  ChevronUp,
  Download,
  GraduationCap
} from 'lucide-react';
import { ChatMessage, SourceChunk } from '../types';

interface ChatAreaProps {
  messages: ChatMessage[];
  onSendMessage: (query: string) => void;
  isLoading: boolean;
  onClearChat: () => void;
}

const SUGGESTED_QUESTIONS = [
  {
    category: 'Scholarships',
    text: 'What is the scholarship application procedure?'
  },
  {
    category: 'Library',
    text: 'What are the library timings?'
  },
  {
    category: 'Exams & Contacts',
    text: 'How can I contact the examination department?'
  },
  {
    category: 'Certificates',
    text: 'How do I apply for a bonafide certificate?'
  },
  {
    category: 'Hostel',
    text: 'What are the hostel gate timings and rules?'
  },
  {
    category: 'Course Codes',
    text: 'What are the syllabus and credits for BCS501?'
  }
];

export const ChatArea: React.FC<ChatAreaProps> = ({
  messages,
  onSendMessage,
  isLoading,
  onClearChat
}) => {
  const [inputValue, setInputValue] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [expandedSources, setExpandedSources] = useState<Record<string, boolean>>({});
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputValue.trim() || isLoading) return;
    onSendMessage(inputValue.trim());
    setInputValue('');
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  const toggleSources = (messageId: string) => {
    setExpandedSources(prev => ({
      ...prev,
      [messageId]: !prev[messageId]
    }));
  };

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleExportChat = () => {
    const transcript = messages
      .map(m => `[${m.timestamp}] ${m.sender.toUpperCase()}:\n${m.text}\n`)
      .join('\n----------------------------------------\n\n');

    const blob = new Blob([transcript], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `student-support-chat-${new Date().toISOString().slice(0, 10)}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex flex-col h-[calc(100vh-4rem)] bg-slate-50">
      {/* Top Banner / Category Bar */}
      <div className="bg-white border-b border-slate-200 px-4 py-2.5 flex items-center justify-between shadow-xs">
        <div className="flex items-center space-x-2">
          <div className="p-1.5 rounded-lg bg-indigo-50 text-indigo-700">
            <GraduationCap className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-slate-800">Student Support Inquiry Desk</h2>
            <p className="text-xs text-slate-500">Ask any question regarding campus policies, forms, timings, or exams</p>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          {messages.length > 1 && (
            <>
              <button
                id="btn-export-chat"
                onClick={handleExportChat}
                title="Download conversation"
                className="inline-flex items-center space-x-1 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Export</span>
              </button>
              <button
                id="btn-clear-chat"
                onClick={onClearChat}
                title="Clear all messages"
                className="inline-flex items-center space-x-1 px-2.5 py-1.5 text-xs font-medium text-rose-600 hover:text-rose-700 bg-rose-50 hover:bg-rose-100 rounded-md transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Clear Chat</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Messages Scroll Area */}
      <div className="flex-1 overflow-y-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {messages.map((message) => {
          const isUser = message.sender === 'user';
          const hasSources = message.sources && message.sources.length > 0;
          const isExpanded = expandedSources[message.id] || false;

          return (
            <div
              key={message.id}
              className={`flex items-start space-x-3 max-w-4xl mx-auto ${
                isUser ? 'flex-row-reverse space-x-reverse' : ''
              }`}
            >
              {/* Avatar */}
              <div
                className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 shadow-xs ${
                  isUser
                    ? 'bg-slate-800 text-white'
                    : 'bg-indigo-600 text-white shadow-indigo-500/20'
                }`}
              >
                {isUser ? <User className="w-5 h-5" /> : <Bot className="w-5 h-5" />}
              </div>

              {/* Message Content Container */}
              <div className={`flex flex-col space-y-1.5 max-w-[85%] sm:max-w-[75%]`}>
                {/* Bubble */}
                <div
                  className={`p-4 rounded-2xl shadow-xs text-sm ${
                    isUser
                      ? 'bg-slate-900 text-white rounded-tr-none'
                      : 'bg-white text-slate-800 border border-slate-200/80 rounded-tl-none'
                  }`}
                >
                  {isUser ? (
                    <p className="whitespace-pre-wrap leading-relaxed">{message.text}</p>
                  ) : (
                    <div className="space-y-3">
                      {/* Markdown Body */}
                      <div className="prose prose-sm max-w-none text-slate-800 leading-relaxed space-y-2">
                        <Markdown>{message.text}</Markdown>
                      </div>

                      {/* Grounding Status Indicator */}
                      <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                        {message.isGrounded ? (
                          <span className="inline-flex items-center text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md font-medium border border-emerald-200/60">
                            <CheckCircle2 className="w-3.5 h-3.5 mr-1 text-emerald-600" />
                            Grounded in official college documents
                          </span>
                        ) : (
                          <span className="inline-flex items-center text-amber-700 bg-amber-50 px-2 py-0.5 rounded-md font-medium border border-amber-200/60">
                            <AlertTriangle className="w-3.5 h-3.5 mr-1 text-amber-600" />
                            Unindexed query / Knowledge base check
                          </span>
                        )}

                        <div className="flex items-center space-x-2">
                          <button
                            onClick={() => handleCopy(message.text, message.id)}
                            className="inline-flex items-center space-x-1 text-slate-400 hover:text-slate-600 px-1.5 py-0.5 rounded transition-colors"
                            title="Copy answer"
                          >
                            {copiedId === message.id ? (
                              <>
                                <Check className="w-3.5 h-3.5 text-emerald-600" />
                                <span className="text-emerald-600">Copied</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3.5 h-3.5" />
                                <span>Copy</span>
                              </>
                            )}
                          </button>
                        </div>
                      </div>

                      {/* Sources Accordion */}
                      {hasSources && message.sources && (
                        <div className="mt-3 bg-slate-50 rounded-xl border border-slate-200 p-2.5">
                          <button
                            onClick={() => toggleSources(message.id)}
                            className="w-full flex items-center justify-between text-xs font-semibold text-slate-700 hover:text-indigo-600 transition-colors"
                          >
                            <span className="flex items-center space-x-1.5">
                              <FileText className="w-3.5 h-3.5 text-indigo-600" />
                              <span>Referenced Sources ({message.sources.length})</span>
                            </span>
                            {isExpanded ? (
                              <ChevronUp className="w-4 h-4 text-slate-400" />
                            ) : (
                              <ChevronDown className="w-4 h-4 text-slate-400" />
                            )}
                          </button>

                          {isExpanded && (
                            <div className="mt-2.5 space-y-2 pt-2 border-t border-slate-200/70">
                              {message.sources.map((src: SourceChunk, sIdx: number) => (
                                <div
                                  key={sIdx}
                                  className="bg-white p-2.5 rounded-lg border border-slate-200 text-xs space-y-1 shadow-xs"
                                >
                                  <div className="flex items-center justify-between font-medium text-slate-800">
                                    <span className="truncate max-w-[200px] sm:max-w-xs text-indigo-700">
                                      📄 {src.documentName}
                                    </span>
                                    <span className="text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded text-[10px]">
                                      {src.location}
                                    </span>
                                  </div>
                                  <p className="text-slate-600 line-clamp-3 italic bg-slate-50 p-1.5 rounded font-mono text-[11px] border border-slate-100">
                                    "{src.content.trim()}"
                                  </p>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Timestamp */}
                <span
                  className={`text-[11px] text-slate-400 px-1 ${
                    isUser ? 'text-right' : 'text-left'
                  }`}
                >
                  {message.timestamp}
                </span>
              </div>
            </div>
          );
        })}

        {/* Loading Spinner / Typing State */}
        {isLoading && (
          <div className="flex items-start space-x-3 max-w-4xl mx-auto">
            <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0 animate-pulse">
              <Bot className="w-5 h-5" />
            </div>
            <div className="bg-white border border-slate-200 rounded-2xl rounded-tl-none p-4 shadow-xs">
              <div className="flex items-center space-x-3">
                <div className="flex space-x-1">
                  <div className="w-2 h-2 rounded-full bg-indigo-600 animate-bounce" style={{ animationDelay: '0ms' }} />
                  <div className="w-2 h-2 rounded-full bg-indigo-600 animate-bounce" style={{ animationDelay: '150ms' }} />
                  <div className="w-2 h-2 rounded-full bg-indigo-600 animate-bounce" style={{ animationDelay: '300ms' }} />
                </div>
                <span className="text-xs font-medium text-slate-500">
                  Retrieving relevant college records & generating grounded response...
                </span>
              </div>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Suggested Questions Section */}
      {messages.length <= 2 && (
        <div className="max-w-4xl mx-auto w-full px-4 sm:px-6 lg:px-8 pb-3">
          <div className="flex items-center space-x-1.5 text-xs font-semibold text-slate-500 mb-2">
            <HelpCircle className="w-3.5 h-3.5 text-indigo-600" />
            <span>Suggested Student Questions:</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {SUGGESTED_QUESTIONS.map((item, idx) => (
              <button
                key={idx}
                id={`suggested-q-${idx}`}
                onClick={() => onSendMessage(item.text)}
                disabled={isLoading}
                className="text-left p-2.5 bg-white hover:bg-indigo-50/70 border border-slate-200 hover:border-indigo-300 rounded-xl text-xs text-slate-700 hover:text-indigo-900 transition-all shadow-xs group flex flex-col justify-between"
              >
                <span className="text-[10px] font-semibold text-indigo-600 uppercase tracking-wider mb-1">
                  {item.category}
                </span>
                <span className="group-hover:translate-x-0.5 transition-transform font-medium">
                  "{item.text}"
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Input Area */}
      <div className="bg-white border-t border-slate-200 px-4 py-3 sm:px-6 lg:px-8">
        <form onSubmit={handleSubmit} className="max-w-4xl mx-auto relative flex items-end space-x-2">
          <div className="flex-1 relative">
            <textarea
              ref={inputRef}
              id="student-query-input"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask about scholarships, exam rules, library timings, bonafide certificates, course BCS501..."
              rows={1}
              className="w-full pl-4 pr-12 py-3 bg-slate-50 focus:bg-white text-slate-900 text-sm rounded-xl border border-slate-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-hidden transition-all resize-none min-h-[48px] max-h-32"
            />
          </div>

          <button
            id="btn-send-message"
            type="submit"
            disabled={!inputValue.trim() || isLoading}
            className={`p-3 rounded-xl flex items-center justify-center transition-all ${
              inputValue.trim() && !isLoading
                ? 'bg-indigo-600 text-white hover:bg-indigo-700 shadow-md shadow-indigo-500/20 cursor-pointer'
                : 'bg-slate-200 text-slate-400 cursor-not-allowed'
            }`}
          >
            <Send className="w-5 h-5" />
          </button>
        </form>
        <p className="max-w-4xl mx-auto text-center text-[11px] text-slate-400 mt-2">
          Answers are strictly retrieved from official uploaded college documents and handbooks.
        </p>
      </div>
    </div>
  );
};
