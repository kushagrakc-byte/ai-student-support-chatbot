import React, { useState, useRef } from 'react';
import {
  Upload,
  FileText,
  FileSpreadsheet,
  Trash2,
  Eye,
  CheckCircle2,
  AlertCircle,
  RotateCcw,
  Sparkles,
  Layers,
  ArrowUpRight,
  ShieldCheck,
  Info,
  X
} from 'lucide-react';
import { DocumentRecord } from '../types';
import { ChunkViewerModal } from './ChunkViewerModal';

interface DocumentManagerProps {
  documents: DocumentRecord[];
  onRefresh: () => void;
}

export const DocumentManager: React.FC<DocumentManagerProps> = ({
  documents,
  onRefresh
}) => {
  const [isUploading, setIsUploading] = useState(false);
  const [uploadMessage, setUploadMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [selectedDocForChunks, setSelectedDocForChunks] = useState<{ id: string; name: string } | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [isResetting, setIsResetting] = useState(false);
  const [isClearing, setIsClearing] = useState(false);
  const [confirmDialog, setConfirmDialog] = useState<{
    isOpen: boolean;
    title: string;
    description: string;
    confirmText: string;
    onConfirm: () => Promise<void>;
  }>({
    isOpen: false,
    title: '',
    description: '',
    confirmText: 'Confirm',
    onConfirm: async () => {}
  });

  const fileInputRef = useRef<HTMLInputElement>(null);

  const formatFileSize = (bytes: number) => {
    if (!bytes) return '0 B';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  const handleFileUpload = async (file: File) => {
    const validExts = ['.pdf', '.xlsx', '.xls'];
    const nameLower = file.name.toLowerCase();
    const isValid = validExts.some(ext => nameLower.endsWith(ext));

    if (!isValid) {
      setUploadMessage({
        type: 'error',
        text: `Unsupported file format. Please upload a PDF (.pdf) or Excel spreadsheet (.xlsx, .xls).`
      });
      return;
    }

    setIsUploading(true);
    setUploadMessage(null);

    const formData = new FormData();
    formData.append('file', file);

    try {
      const res = await fetch('/api/documents/upload', {
        method: 'POST',
        body: formData
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || data.details || 'Upload failed');
      }

      setUploadMessage({
        type: 'success',
        text: `Indexed "${file.name}" into ${data.chunksIndexed} searchable chunks!`
      });
      onRefresh();
    } catch (err) {
      setUploadMessage({
        type: 'error',
        text: (err as Error).message
      });
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFileUpload(e.dataTransfer.files[0]);
    }
  };

  const promptDelete = (docId: string, docName: string) => {
    setConfirmDialog({
      isOpen: true,
      title: 'Remove Document',
      description: `Are you sure you want to remove "${docName}" and all of its indexed search chunks from the knowledge base?`,
      confirmText: 'Delete Document',
      onConfirm: async () => {
        setDeletingId(docId);
        try {
          const res = await fetch(`/api/documents/${docId}`, {
            method: 'DELETE'
          });
          if (!res.ok) throw new Error('Failed to delete document');
          setUploadMessage({
            type: 'success',
            text: `Removed "${docName}" and pruned its searchable index.`
          });
          onRefresh();
        } catch (err) {
          setUploadMessage({
            type: 'error',
            text: (err as Error).message
          });
        } finally {
          setDeletingId(null);
          setConfirmDialog(prev => ({ ...prev, isOpen: false }));
        }
      }
    });
  };

  const promptClearAll = () => {
    setConfirmDialog({
      isOpen: true,
      title: 'Clear Knowledge Base',
      description: 'Are you sure you want to remove all indexed documents? This will create a clean empty database so you can index strictly your official college files.',
      confirmText: 'Clear All Documents',
      onConfirm: async () => {
        setIsClearing(true);
        try {
          const res = await fetch('/api/documents/clear', {
            method: 'POST'
          });
          if (!res.ok) throw new Error('Failed to clear documents');
          setUploadMessage({
            type: 'success',
            text: 'Knowledge base is now empty. Ready for your official college documents.'
          });
          onRefresh();
        } catch (err) {
          setUploadMessage({
            type: 'error',
            text: (err as Error).message
          });
        } finally {
          setIsClearing(false);
          setConfirmDialog(prev => ({ ...prev, isOpen: false }));
        }
      }
    });
  };

  const promptResetSeed = () => {
    setConfirmDialog({
      isOpen: true,
      title: 'Restore Sample Reference Resources',
      description: 'Would you like to reload the standard sample reference documents (Handbook, Directory, and Course Codes) for demonstration and testing?',
      confirmText: 'Restore Demo Resources',
      onConfirm: async () => {
        setIsResetting(true);
        try {
          const res = await fetch('/api/documents/reset-seed', {
            method: 'POST'
          });
          if (!res.ok) throw new Error('Failed to reset documents');
          setUploadMessage({
            type: 'success',
            text: 'Successfully restored sample college handbook & reference resources.'
          });
          onRefresh();
        } catch (err) {
          setUploadMessage({
            type: 'error',
            text: (err as Error).message
          });
        } finally {
          setIsResetting(false);
          setConfirmDialog(prev => ({ ...prev, isOpen: false }));
        }
      }
    });
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header Banner */}
      <div className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center space-x-2">
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900">
              Campus Document Knowledge Base
            </h2>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200">
              Admin Portal
            </span>
          </div>
          <p className="text-sm text-slate-600 max-w-2xl">
            Upload official college regulations, fee circulars, department contacts, exam timetables, and hostel manuals. The RAG pipeline automatically chunks, tokenizes, and indexes content for grounded answers.
          </p>
        </div>

        <div className="flex items-center space-x-2.5 shrink-0 flex-wrap">
          {documents.length > 0 && (
            <button
              id="btn-clear-all-docs"
              onClick={promptClearAll}
              disabled={isClearing}
              className="inline-flex items-center space-x-1.5 px-3.5 py-2 rounded-xl text-xs font-medium text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 transition-colors"
              title="Clear all documents from the knowledge base"
            >
              <Trash2 className="w-4 h-4" />
              <span>Clear Knowledge Base</span>
            </button>
          )}

          <button
            id="btn-reset-seed"
            onClick={promptResetSeed}
            disabled={isResetting}
            className="inline-flex items-center space-x-1.5 px-3.5 py-2 rounded-xl text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-200 transition-colors"
          >
            <RotateCcw className={`w-4 h-4 ${isResetting ? 'animate-spin' : ''}`} />
            <span>Load Sample Resources</span>
          </button>
        </div>
      </div>

      {/* Upload Box */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        className={`bg-white border-2 border-dashed rounded-2xl p-8 text-center transition-all ${
          isDragging
            ? 'border-indigo-500 bg-indigo-50/50 scale-[1.005]'
            : 'border-slate-300 hover:border-slate-400'
        }`}
      >
        <input
          ref={fileInputRef}
          id="file-upload-input"
          type="file"
          accept=".pdf,.xlsx,.xls"
          className="hidden"
          onChange={(e) => {
            if (e.target.files && e.target.files.length > 0) {
              handleFileUpload(e.target.files[0]);
            }
          }}
        />

        <div className="max-w-md mx-auto space-y-4">
          <div className="w-14 h-14 bg-indigo-50 rounded-2xl flex items-center justify-center mx-auto text-indigo-600 shadow-xs">
            <Upload className={`w-7 h-7 ${isUploading ? 'animate-bounce' : ''}`} />
          </div>

          <div className="space-y-1">
            <h3 className="text-base font-bold text-slate-900">
              {isUploading ? 'Extracting text & indexing chunks...' : 'Upload College Document'}
            </h3>
            <p className="text-xs text-slate-500">
              Supports <strong className="text-slate-700">PDF (.pdf)</strong> and <strong className="text-slate-700">Excel (.xlsx, .xls)</strong> up to 15MB
            </p>
          </div>

          <div className="pt-2">
            <button
              id="btn-browse-files"
              type="button"
              disabled={isUploading}
              onClick={() => fileInputRef.current?.click()}
              className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-xl shadow-md shadow-indigo-500/20 transition-all cursor-pointer inline-flex items-center space-x-2"
            >
              <span>Select File from Computer</span>
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-3 text-left">
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 text-xs">
              <div className="font-semibold text-slate-800 flex items-center mb-1">
                <FileText className="w-3.5 h-3.5 text-rose-500 mr-1.5" /> PDF Processing
              </div>
              <p className="text-slate-500 text-[11px] leading-relaxed">
                Extracts text page-by-page, preserving headers, rules, dates, and page citations.
              </p>
            </div>
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 text-xs">
              <div className="font-semibold text-slate-800 flex items-center mb-1">
                <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600 mr-1.5" /> Excel Processing
              </div>
              <p className="text-slate-500 text-[11px] leading-relaxed">
                Parses all sheets, column headers, room numbers, emails, phone numbers, and timings.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Status Notifications */}
      {uploadMessage && (
        <div
          className={`p-4 rounded-xl text-sm flex items-start space-x-3 border ${
            uploadMessage.type === 'success'
              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
              : 'bg-rose-50 text-rose-800 border-rose-200'
          }`}
        >
          {uploadMessage.type === 'success' ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
          ) : (
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
          )}
          <div className="flex-1 font-medium">{uploadMessage.text}</div>
          <button
            onClick={() => setUploadMessage(null)}
            className="text-xs underline hover:opacity-80"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Uploaded Documents List */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Layers className="w-5 h-5 text-indigo-600" />
            <h3 className="text-base font-bold text-slate-900">
              Active College Documents ({documents.length})
            </h3>
          </div>
          <span className="text-xs text-slate-500">
            All documents below are actively searchable by the AI Chatbot
          </span>
        </div>

        {documents.length === 0 ? (
          <div className="py-16 text-center text-slate-500 space-y-2">
            <Layers className="w-8 h-8 text-slate-300 mx-auto" />
            <p className="font-semibold text-slate-700">No documents in knowledge base</p>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              Upload your official college PDFs or Excel spreadsheets above, or click "Load Sample Resources" to test.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {documents.map((doc) => {
              const isPdf = doc.fileType === 'pdf';
              const isExcel = doc.fileType === 'xlsx' || doc.fileType === 'xls';
              const isDemo = doc.name.startsWith('[Sample Demo]') || doc.id.startsWith('doc-seed');

              return (
                <div
                  key={doc.id}
                  className="p-4 sm:px-6 hover:bg-slate-50/80 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="flex items-start space-x-3.5">
                    <div
                      className={`p-2.5 rounded-xl shrink-0 ${
                        isPdf
                          ? 'bg-rose-50 text-rose-600'
                          : 'bg-emerald-50 text-emerald-600'
                      }`}
                    >
                      {isPdf ? <FileText className="w-6 h-6" /> : <FileSpreadsheet className="w-6 h-6" />}
                    </div>

                    <div className="space-y-1">
                      <div className="flex items-center space-x-2 flex-wrap gap-y-1">
                        <span className="font-semibold text-slate-900 text-sm">
                          {doc.name}
                        </span>
                        <span
                          className={`text-[10px] uppercase tracking-wider font-bold px-2 py-0.5 rounded-md ${
                            isPdf
                              ? 'bg-rose-100 text-rose-700'
                              : 'bg-emerald-100 text-emerald-700'
                          }`}
                        >
                          {doc.fileType}
                        </span>
                        {isDemo ? (
                          <span className="inline-flex items-center text-amber-700 text-[11px] bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full font-medium">
                            <Info className="w-3 h-3 mr-1 text-amber-600" /> Sample / Demo Data
                          </span>
                        ) : (
                          <span className="inline-flex items-center text-indigo-700 text-[11px] bg-indigo-50 border border-indigo-200 px-2 py-0.5 rounded-full font-medium">
                            <ShieldCheck className="w-3 h-3 mr-1 text-indigo-600" /> Official Uploaded Document
                          </span>
                        )}
                        <span className="inline-flex items-center text-emerald-700 text-xs bg-emerald-50 px-2 py-0.5 rounded-full font-medium">
                          <CheckCircle2 className="w-3 h-3 mr-1" /> Active
                        </span>
                      </div>

                      <div className="flex items-center space-x-3 text-xs text-slate-500">
                        <span>Size: {formatFileSize(doc.size)}</span>
                        <span>•</span>
                        <span>{doc.chunkCount} Search Chunks</span>
                        {doc.details?.pageCount && (
                          <>
                            <span>•</span>
                            <span>{doc.details.pageCount} Pages</span>
                          </>
                        )}
                        {doc.details?.sheetNames && (
                          <>
                            <span>•</span>
                            <span>Sheets: {doc.details.sheetNames.join(', ')}</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center space-x-2 self-end sm:self-center">
                    <button
                      id={`btn-view-chunks-${doc.id}`}
                      onClick={() => setSelectedDocForChunks({ id: doc.id, name: doc.name })}
                      className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200/60 transition-colors"
                      title="Inspect indexed chunks"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>View Chunks</span>
                    </button>

                    <button
                      id={`btn-delete-doc-${doc.id}`}
                      onClick={() => promptDelete(doc.id, doc.name)}
                      disabled={deletingId === doc.id}
                      className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200/60 transition-colors"
                      title="Delete document and remove from searchable index"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Chunk Viewer Modal */}
      {selectedDocForChunks && (
        <ChunkViewerModal
          documentId={selectedDocForChunks.id}
          documentName={selectedDocForChunks.name}
          onClose={() => setSelectedDocForChunks(null)}
        />
      )}

      {/* Confirmation Dialog Modal */}
      {confirmDialog.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-md w-full p-6 space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">{confirmDialog.title}</h3>
              <button
                onClick={() => setConfirmDialog(prev => ({ ...prev, isOpen: false }))}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-sm text-slate-600 leading-relaxed">
              {confirmDialog.description}
            </p>
            <div className="flex items-center justify-end space-x-2.5 pt-2">
              <button
                onClick={() => setConfirmDialog(prev => ({ ...prev, isOpen: false }))}
                className="px-4 py-2 rounded-xl text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors"
              >
                Cancel
              </button>
              <button
                id="btn-confirm-action"
                onClick={() => confirmDialog.onConfirm()}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 transition-colors shadow-sm"
              >
                {confirmDialog.confirmText}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
