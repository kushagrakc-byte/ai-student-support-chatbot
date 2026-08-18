import React, { useState } from 'react';
import {
  Network,
  Search,
  Zap,
  ArrowRight,
  Database,
  Cpu,
  FileCheck2,
  Sparkles,
  HelpCircle,
  Code,
  ShieldCheck,
  CheckCircle2
} from 'lucide-react';
import { SourceChunk } from '../types';

export const RagExplorer: React.FC = () => {
  const [testQuery, setTestQuery] = useState('BCS501');
  const [isSearching, setIsSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<{
    results: SourceChunk[];
    normalizedQuery: string;
    maxScore: number;
  } | null>(null);

  const handleTestSearch = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!testQuery.trim()) return;

    setIsSearching(true);
    try {
      const res = await fetch('/api/search-test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: testQuery.trim() })
      });
      const data = await res.json();
      setSearchResults(data);
    } catch (err) {
      console.error('Search test error:', err);
    } finally {
      setIsSearching(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Title Banner */}
      <div className="bg-slate-900 text-white rounded-2xl p-6 sm:p-8 border border-slate-800 shadow-md">
        <div className="flex items-center space-x-3 mb-2">
          <div className="p-2 rounded-xl bg-indigo-500/20 text-indigo-400 border border-indigo-500/30">
            <Network className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-white">
              RAG Architecture & Retrieval Pipeline Explorer
            </h2>
            <p className="text-xs sm:text-sm text-slate-400">
              Interactive demonstration of Retrieval-Augmented Generation for College Project Viva & Evaluation
            </p>
          </div>
        </div>
      </div>

      {/* RAG Pipeline Flow Diagram */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-xs space-y-6">
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <h3 className="text-lg font-bold text-slate-900 flex items-center space-x-2">
              <Zap className="w-5 h-5 text-indigo-600" />
              <span>Retrieval-Augmented Generation (RAG) Workflow</span>
            </h3>
            <p className="text-xs text-slate-500">
              How student queries are matched with official documents and grounded using Gemini AI
            </p>
          </div>
        </div>

        {/* Workflow Steps Grid */}
        <div className="grid grid-cols-1 md:grid-cols-5 gap-3 relative">
          {/* Step 1 */}
          <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 flex flex-col justify-between space-y-2">
            <div className="flex items-center justify-between text-xs font-bold text-slate-400">
              <span>STEP 1</span>
              <span className="w-5 h-5 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center text-[10px]">1</span>
            </div>
            <div className="space-y-1">
              <h4 className="text-sm font-semibold text-slate-900">Student Question</h4>
              <p className="text-xs text-slate-500 leading-relaxed">
                Student enters natural language question about fees, courses, or hostel.
              </p>
            </div>
            <div className="text-[11px] font-mono text-indigo-600 bg-white p-2 rounded border border-slate-100">
              e.g. "What is BCS 501 lab timing?"
            </div>
          </div>

          {/* Step 2 */}
          <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 flex flex-col justify-between space-y-2">
            <div className="flex items-center justify-between text-xs font-bold text-slate-400">
              <span>STEP 2</span>
              <span className="w-5 h-5 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center text-[10px]">2</span>
            </div>
            <div className="space-y-1">
              <h4 className="text-sm font-semibold text-slate-900">Text Normalization</h4>
              <p className="text-xs text-slate-500 leading-relaxed">
                Standardizes variations like BCS 501, bcs-501, bcs501 into unified searchable tokens.
              </p>
            </div>
            <div className="text-[11px] font-mono text-emerald-600 bg-white p-2 rounded border border-slate-100">
              Tokens: ["bcs501", "lab", "timing"]
            </div>
          </div>

          {/* Step 3 */}
          <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 flex flex-col justify-between space-y-2">
            <div className="flex items-center justify-between text-xs font-bold text-slate-400">
              <span>STEP 3</span>
              <span className="w-5 h-5 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center text-[10px]">3</span>
            </div>
            <div className="space-y-1">
              <h4 className="text-sm font-semibold text-slate-900">Hybrid Retrieval</h4>
              <p className="text-xs text-slate-500 leading-relaxed">
                Ranks document chunks using exact phrase bonuses + keyword frequency scoring.
              </p>
            </div>
            <div className="text-[11px] font-mono text-indigo-600 bg-white p-2 rounded border border-slate-100">
              Top 4 Context Chunks
            </div>
          </div>

          {/* Step 4 */}
          <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 flex flex-col justify-between space-y-2">
            <div className="flex items-center justify-between text-xs font-bold text-slate-400">
              <span>STEP 4</span>
              <span className="w-5 h-5 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center text-[10px]">4</span>
            </div>
            <div className="space-y-1">
              <h4 className="text-sm font-semibold text-slate-900">Gemini 3.7 Flash</h4>
              <p className="text-xs text-slate-500 leading-relaxed">
                Injected with strict system prompt: Answer ONLY using provided verified facts.
              </p>
            </div>
            <div className="text-[11px] font-mono text-amber-600 bg-white p-2 rounded border border-slate-100">
              Strict Grounding Guard
            </div>
          </div>

          {/* Step 5 */}
          <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 flex flex-col justify-between space-y-2">
            <div className="flex items-center justify-between text-xs font-bold text-slate-400">
              <span>STEP 5</span>
              <span className="w-5 h-5 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center text-[10px]">5</span>
            </div>
            <div className="space-y-1">
              <h4 className="text-sm font-semibold text-slate-900">Grounded Output</h4>
              <p className="text-xs text-slate-500 leading-relaxed">
                Displays formatted answer, exact source citations, room numbers & contact details.
              </p>
            </div>
            <div className="text-[11px] font-mono text-emerald-600 bg-white p-2 rounded border border-slate-100">
              Answer + Source Links
            </div>
          </div>
        </div>
      </div>

      {/* Live Retrieval Tester */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-xs space-y-6">
        <div className="space-y-1">
          <h3 className="text-lg font-bold text-slate-900 flex items-center space-x-2">
            <Search className="w-5 h-5 text-indigo-600" />
            <span>Interactive Search & Hybrid Scoring Tester</span>
          </h3>
          <p className="text-xs text-slate-500">
            Type any phrase, course code, or term to inspect how our hybrid retrieval engine indexes and scores chunks in real-time.
          </p>
        </div>

        <form onSubmit={handleTestSearch} className="flex flex-col sm:flex-row gap-3">
          <div className="flex-1 relative">
            <input
              type="text"
              value={testQuery}
              onChange={(e) => setTestQuery(e.target.value)}
              placeholder="Try 'BCS501', 'bcs 501', 'bonafide certificate', 'hostel gate', 'library timing'..."
              className="w-full pl-4 pr-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm focus:bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-hidden"
            />
          </div>

          <button
            type="submit"
            disabled={isSearching}
            className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-xl shadow-md shadow-indigo-500/20 transition-all cursor-pointer inline-flex items-center justify-center space-x-2"
          >
            <Search className="w-4 h-4" />
            <span>{isSearching ? 'Scoring Chunks...' : 'Test Retrieval'}</span>
          </button>
        </form>

        {/* Quick Sample Buttons */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="text-slate-400 font-medium">Quick Test Prompts:</span>
          {['BCS501', 'bcs 501', 'scholarship deadline', 'bonafide certificate', 'library timing', 'hostel gate 9:30', 're-evaluation fee'].map((term) => (
            <button
              key={term}
              type="button"
              onClick={() => {
                setTestQuery(term);
                setTimeout(() => {
                  fetch('/api/search-test', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ query: term })
                  })
                    .then(res => res.json())
                    .then(data => setSearchResults(data));
                }, 50);
              }}
              className="px-2.5 py-1 bg-slate-100 hover:bg-indigo-50 hover:text-indigo-700 border border-slate-200 rounded-lg text-slate-600 transition-colors"
            >
              "{term}"
            </button>
          ))}
        </div>

        {/* Results view */}
        {searchResults && (
          <div className="mt-4 space-y-4 pt-4 border-t border-slate-100">
            <div className="flex flex-wrap items-center justify-between gap-2 p-3 bg-slate-50 rounded-xl text-xs">
              <div>
                <span className="font-semibold text-slate-700">Normalized Query:</span>{' '}
                <code className="bg-indigo-100/70 text-indigo-800 px-1.5 py-0.5 rounded font-mono font-bold">
                  "{searchResults.normalizedQuery}"
                </code>
              </div>
              <div>
                <span className="font-semibold text-slate-700">Matched Chunks:</span>{' '}
                <span className="text-emerald-700 font-bold">{searchResults.results.length}</span>
              </div>
              <div>
                <span className="font-semibold text-slate-700">Top Match Score:</span>{' '}
                <span className="text-indigo-700 font-bold">{searchResults.maxScore}</span>
              </div>
            </div>

            {searchResults.results.length === 0 ? (
              <div className="p-6 text-center text-slate-500 text-sm bg-slate-50 rounded-xl border border-dashed border-slate-200">
                No matching chunks exceeded the relevance threshold. Chatbot will trigger fallback:
                <div className="mt-1 text-xs italic text-rose-600">
                  "I couldn't find this information in the available student support resources."
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                {searchResults.results.map((chunk, cIdx) => (
                  <div
                    key={chunk.id || cIdx}
                    className="p-4 bg-white rounded-xl border border-slate-200 shadow-xs space-y-2"
                  >
                    <div className="flex items-center justify-between text-xs flex-wrap gap-2">
                      <div className="flex items-center space-x-2">
                        <span className="w-5 h-5 rounded-full bg-indigo-600 text-white flex items-center justify-center font-bold text-[10px]">
                          #{cIdx + 1}
                        </span>
                        <span className="font-semibold text-indigo-700">{chunk.documentName}</span>
                        <span className="text-slate-400">•</span>
                        <span className="text-slate-500">{chunk.location}</span>
                      </div>
                      <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-bold text-[11px] border border-emerald-200">
                        Score: {chunk.score}
                      </span>
                    </div>

                    <p className="text-xs text-slate-700 font-mono whitespace-pre-wrap bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                      {chunk.content}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* College Project Viva Cheatsheet */}
      <div className="bg-slate-50 rounded-2xl border border-slate-200 p-6 sm:p-8 space-y-4">
        <h3 className="text-base font-bold text-slate-900 flex items-center space-x-2">
          <HelpCircle className="w-5 h-5 text-indigo-600" />
          <span>Project Defense & Viva Reference (For Professors & Reviewers)</span>
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs text-slate-600">
          <div className="p-4 bg-white rounded-xl border border-slate-200 space-y-1.5">
            <h4 className="font-bold text-slate-900 text-sm">Why RAG over Fine-Tuning?</h4>
            <p className="leading-relaxed">
              College policies, exam deadlines, and fee schedules update frequently. Fine-tuning an LLM is costly, slow, and prone to hallucination. With RAG, simply uploading a new circular updates the chatbot's answers instantly with zero model retraining.
            </p>
          </div>

          <div className="p-4 bg-white rounded-xl border border-slate-200 space-y-1.5">
            <h4 className="font-bold text-slate-900 text-sm">Anti-Hallucination Mechanism</h4>
            <p className="leading-relaxed">
              The system injects a strict grounding prompt. If no relevant chunks match the query with confidence score ≥ 1.0, the model gracefully admits missing information instead of fabricating non-existent college rules.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
