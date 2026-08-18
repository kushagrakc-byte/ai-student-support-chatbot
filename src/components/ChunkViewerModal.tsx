import React, { useEffect, useState } from 'react';
import { X, Layers, FileText, CheckCircle2 } from 'lucide-react';
import { SourceChunk } from '../types';

interface ChunkViewerModalProps {
  documentId: string | null;
  documentName: string;
  onClose: () => void;
}

export const ChunkViewerModal: React.FC<ChunkViewerModalProps> = ({
  documentId,
  documentName,
  onClose
}) => {
  const [chunks, setChunks] = useState<SourceChunk[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!documentId) return;
    setLoading(true);
    setError(null);

    fetch(`/api/documents/${documentId}/chunks`)
      .then(res => {
        if (!res.ok) throw new Error('Failed to load chunks');
        return res.json();
      })
      .then(data => {
        setChunks(data.chunks || []);
        setLoading(false);
      })
      .catch(err => {
        setError(err.message);
        setLoading(false);
      });
  }, [documentId]);

  if (!documentId) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-3xl max-h-[85vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div className="flex items-center space-x-3">
            <div className="p-2 rounded-lg bg-indigo-100 text-indigo-700">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-800">
                Indexed Searchable Chunks
              </h3>
              <p className="text-xs text-slate-500 truncate max-w-md">
                Source Document: <span className="font-semibold text-slate-700">{documentName}</span>
              </p>
            </div>
          </div>

          <button
            id="btn-close-chunk-modal"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-4 flex-1 bg-slate-50/50">
          {loading ? (
            <div className="py-12 text-center text-slate-500 text-sm">
              <div className="w-6 h-6 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
              Loading indexed chunks...
            </div>
          ) : error ? (
            <div className="p-4 bg-rose-50 text-rose-700 rounded-xl text-sm border border-rose-200">
              {error}
            </div>
          ) : chunks.length === 0 ? (
            <div className="py-12 text-center text-slate-500 text-sm">
              No searchable chunks found for this document.
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between text-xs text-slate-500 px-1">
                <span>Showing {chunks.length} extracted semantic blocks</span>
                <span className="text-emerald-700 font-medium flex items-center">
                  <CheckCircle2 className="w-3.5 h-3.5 mr-1" /> Vector & Keyword Search Ready
                </span>
              </div>

              {chunks.map((chunk, index) => (
                <div
                  key={chunk.id || index}
                  className="bg-white rounded-xl p-4 border border-slate-200 shadow-xs space-y-2"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-indigo-700 flex items-center space-x-1.5">
                      <FileText className="w-3.5 h-3.5" />
                      <span>Chunk #{index + 1}</span>
                    </span>
                    <span className="bg-slate-100 text-slate-600 px-2 py-0.5 rounded-md font-medium text-[11px]">
                      {chunk.location}
                    </span>
                  </div>
                  <div className="p-3 bg-slate-50 rounded-lg text-xs font-mono text-slate-700 whitespace-pre-wrap leading-relaxed border border-slate-100">
                    {chunk.content}
                  </div>
                </div>
              ))}
            </>
          )}
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-3 border-t border-slate-200 bg-white flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-sm font-medium transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
