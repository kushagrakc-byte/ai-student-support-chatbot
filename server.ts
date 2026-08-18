import express from 'express';
import multer from 'multer';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import {
  addDocumentWithChunks,
  clearAllDocuments,
  deleteDocument,
  getAllChunksForDoc,
  getKnowledgeBaseStats,
  listDocuments,
  resetToSeedDocuments,
  searchKnowledgeBase
} from './server/knowledgeBase';
import { parseExcel, parsePdf } from './server/documentParser';
import { generateGroundedAnswer } from './server/geminiService';
import { DocumentRecord } from './src/types';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 15 * 1024 * 1024 // 15 MB limit
  }
});

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true }));

  // ==========================================
  // API ROUTES
  // ==========================================

  // Health check
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', service: 'AI Chatbot for Student Support Services' });
  });

  // Knowledge base statistics
  app.get('/api/stats', (req, res) => {
    try {
      const stats = getKnowledgeBaseStats();
      res.json(stats);
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  // Chat endpoint (RAG query pipeline)
  app.post('/api/chat', async (req, res) => {
    try {
      const { message } = req.body;
      if (!message || typeof message !== 'string' || message.trim() === '') {
        return res.status(400).json({ error: 'Please enter a valid question or query.' });
      }

      // 1. Hybrid Retrieval
      const searchResult = searchKnowledgeBase(message, 4);

      // 2. Grounded Answer Generation with Gemini
      const ragResult = await generateGroundedAnswer(
        message,
        searchResult.results,
        searchResult.normalizedQuery,
        searchResult.maxScore
      );

      res.json(ragResult);
    } catch (err) {
      console.error('Chat endpoint error:', err);
      res.status(500).json({
        error: 'An error occurred while processing your question.',
        details: (err as Error).message
      });
    }
  });

  // Search Inspector endpoint (for college project testing / evaluation)
  app.post('/api/search-test', (req, res) => {
    try {
      const { query } = req.body;
      if (!query) {
        return res.status(400).json({ error: 'Query parameter is required' });
      }
      const results = searchKnowledgeBase(query, 6);
      res.json(results);
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  // List all uploaded & seed documents
  app.get('/api/documents', (req, res) => {
    try {
      const docs = listDocuments();
      res.json(docs);
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  // View chunks for a specific document
  app.get('/api/documents/:id/chunks', (req, res) => {
    try {
      const { id } = req.params;
      const chunks = getAllChunksForDoc(id);
      res.json({ documentId: id, count: chunks.length, chunks });
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  // Upload new college document (PDF, XLSX, XLS)
  app.post('/api/documents/upload', upload.single('file'), async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: 'No file was uploaded. Please choose a PDF or Excel document.' });
      }

      const originalName = req.file.originalname;
      const ext = path.extname(originalName).toLowerCase();
      const buffer = req.file.buffer;
      const docId = `doc-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;

      if (buffer.length === 0) {
        return res.status(400).json({ error: 'The uploaded file is empty (0 bytes).' });
      }

      let parsedChunks = [];
      let fileType: 'pdf' | 'xlsx' | 'xls' = 'pdf';
      let details: DocumentRecord['details'] = {};

      if (ext === '.pdf') {
        fileType = 'pdf';
        const result = await parsePdf(buffer, docId, originalName);
        parsedChunks = result.chunks;
        details = { pageCount: result.pageCount };
      } else if (ext === '.xlsx' || ext === '.xls') {
        fileType = ext === '.xlsx' ? 'xlsx' : 'xls';
        const result = parseExcel(buffer, docId, originalName, fileType);
        parsedChunks = result.chunks;
        details = { sheetNames: result.sheetNames };
      } else {
        return res.status(400).json({
          error: `Unsupported file type: ${ext}. Please upload .pdf, .xlsx, or .xls files only.`
        });
      }

      if (parsedChunks.length === 0) {
        return res.status(400).json({
          error: 'Could not extract any readable text or data tables from the document.'
        });
      }

      const docRecord: DocumentRecord = {
        id: docId,
        name: originalName,
        fileType,
        size: req.file.size,
        uploadedAt: new Date().toISOString(),
        status: 'ready',
        chunkCount: parsedChunks.length,
        details
      };

      addDocumentWithChunks(docRecord, parsedChunks);

      res.status(201).json({
        success: true,
        document: docRecord,
        chunksIndexed: parsedChunks.length,
        message: `Successfully processed and indexed ${parsedChunks.length} searchable chunk(s) from ${originalName}.`
      });
    } catch (err) {
      console.error('Document upload error:', err);
      res.status(500).json({
        error: 'Failed to process the uploaded document.',
        details: (err as Error).message
      });
    }
  });

  // Delete document and its searchable chunks
  app.delete('/api/documents/:id', (req, res) => {
    try {
      const { id } = req.params;
      const success = deleteDocument(id);
      if (!success) {
        return res.status(404).json({ error: 'Document not found' });
      }
      res.json({ success: true, message: 'Document and its searchable data were removed.' });
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  // Clear all documents for clean official knowledge base
  app.post('/api/documents/clear', (req, res) => {
    try {
      clearAllDocuments();
      res.json({ success: true, message: 'All documents and indexed chunks have been cleared.' });
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  // Reset to default seed documents
  app.post('/api/documents/reset-seed', (req, res) => {
    try {
      resetToSeedDocuments();
      res.json({ success: true, message: 'Reset to standard seed college resources.' });
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  // ==========================================
  // VITE & STATIC SERVING
  // ==========================================
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`AI Student Support Server running at http://0.0.0.0:${PORT}`);
  });
}

startServer();
