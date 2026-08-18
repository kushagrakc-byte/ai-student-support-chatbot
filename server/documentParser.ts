import { SourceChunk } from '../src/types';
import * as xlsx from 'xlsx';

// Fallback dynamic import for pdf-parse to handle ESM/CJS compatibility cleanly
async function parsePdfBuffer(buffer: Buffer): Promise<{ text: string; numpages: number }> {
  try {
    const pdfParseModule = await import('pdf-parse');
    // Handle both default and module export shapes
    const pdfParse = (pdfParseModule as any).default || pdfParseModule;
    const data = await pdfParse(buffer);
    return {
      text: data.text || '',
      numpages: data.numpages || 1
    };
  } catch (err) {
    console.error('Error in PDF parsing module:', err);
    throw new Error(`Failed to parse PDF contents: ${(err as Error).message}`);
  }
}

/**
 * Splits extracted document text into meaningful semantic chunks
 * with context overlap and location attribution.
 */
export function chunkText(
  fullText: string,
  docId: string,
  docName: string,
  fileType: 'pdf' | 'xlsx' | 'xls' | 'seed',
  chunkSize: number = 600,
  overlap: number = 100
): SourceChunk[] {
  const chunks: SourceChunk[] = [];
  const cleanText = fullText.replace(/\r\n/g, '\n').trim();

  if (!cleanText) return [];

  // Split by double newlines (paragraphs) first for natural boundaries
  const paragraphs = cleanText.split(/\n\s*\n/);
  let currentChunk = '';
  let chunkIndex = 1;

  for (const para of paragraphs) {
    const trimmedPara = para.trim();
    if (!trimmedPara) continue;

    if ((currentChunk.length + trimmedPara.length) > chunkSize && currentChunk.length > 0) {
      chunks.push({
        id: `${docId}_chunk_${chunkIndex}`,
        documentId: docId,
        documentName: docName,
        fileType: fileType,
        location: `Section ${chunkIndex}`,
        content: currentChunk.trim()
      });
      chunkIndex++;
      // Keep last part of current chunk as overlap
      const overlapText = currentChunk.slice(-overlap);
      currentChunk = overlapText + '\n\n' + trimmedPara;
    } else {
      currentChunk = currentChunk ? `${currentChunk}\n\n${trimmedPara}` : trimmedPara;
    }
  }

  if (currentChunk.trim().length > 0) {
    chunks.push({
      id: `${docId}_chunk_${chunkIndex}`,
      documentId: docId,
      documentName: docName,
      fileType: fileType,
      location: `Section ${chunkIndex}`,
      content: currentChunk.trim()
    });
  }

  return chunks;
}

/**
 * Parses PDF documents preserving page markers when available
 */
export async function parsePdf(
  buffer: Buffer,
  docId: string,
  docName: string
): Promise<{ chunks: SourceChunk[]; pageCount: number }> {
  const pdfData = await parsePdfBuffer(buffer);
  const rawText = pdfData.text;
  const pageCount = pdfData.numpages || 1;

  if (!rawText || rawText.trim().length === 0) {
    throw new Error('The uploaded PDF appears to be empty or contains only scanned non-OCR images.');
  }

  // Check if page markers exist (often form feeds \f or Page X headers)
  const pages = rawText.split(/\f|\n---\s*Page\s*\d+\s*---\n/i);
  const chunks: SourceChunk[] = [];

  if (pages.length > 1) {
    pages.forEach((pageText, idx) => {
      const pageNum = idx + 1;
      const pageClean = pageText.trim();
      if (!pageClean) return;

      const pageChunks = chunkText(pageClean, docId, docName, 'pdf', 500, 80);
      pageChunks.forEach((c, cIdx) => {
        c.location = `Page ${pageNum} (Part ${cIdx + 1})`;
        chunks.push(c);
      });
    });
  } else {
    // If no distinct page breaks, chunk the continuous text
    const textChunks = chunkText(rawText, docId, docName, 'pdf', 600, 100);
    textChunks.forEach((c, idx) => {
      // Estimate page number based on length
      const estimatedPage = Math.min(Math.ceil((idx + 1) / 2), pageCount);
      c.location = `Page ${estimatedPage}`;
      chunks.push(c);
    });
  }

  return { chunks, pageCount };
}

/**
 * Parses Excel spreadsheets (XLSX, XLS)
 * Iterates through all sheets and converts rows and tabular data
 * into clear, readable context blocks preserving column headers,
 * dates, office timings, contact numbers, and emails.
 */
export function parseExcel(
  buffer: Buffer,
  docId: string,
  docName: string,
  fileType: 'xlsx' | 'xls'
): { chunks: SourceChunk[]; sheetNames: string[] } {
  const workbook = xlsx.read(buffer, { type: 'buffer' });
  const sheetNames = workbook.SheetNames;
  const chunks: SourceChunk[] = [];

  if (!sheetNames || sheetNames.length === 0) {
    throw new Error('The uploaded Excel spreadsheet contains no sheets.');
  }

  for (const sheetName of sheetNames) {
    const worksheet = workbook.Sheets[sheetName];
    if (!worksheet) continue;

    // Convert sheet to JSON rows as objects with header keys
    const rows: Record<string, any>[] = xlsx.utils.sheet_to_json(worksheet, { defval: '' });

    if (rows.length === 0) {
      // Try raw matrix array if objects are empty
      const rawMatrix: any[][] = xlsx.utils.sheet_to_json(worksheet, { header: 1, defval: '' });
      if (rawMatrix.length > 0) {
        const textContent = rawMatrix
          .filter(r => r.some(cell => String(cell).trim() !== ''))
          .map(r => r.join(' | '))
          .join('\n');

        if (textContent.trim()) {
          chunks.push({
            id: `${docId}_${sheetName}_matrix`,
            documentId: docId,
            documentName: docName,
            fileType: fileType,
            location: `Sheet: ${sheetName}`,
            content: `[Sheet: ${sheetName}]\n${textContent}`
          });
        }
      }
      continue;
    }

    // Group rows into batches of 4-6 rows for rich readable context
    const batchSize = 5;
    for (let i = 0; i < rows.length; i += batchSize) {
      const rowBatch = rows.slice(i, i + batchSize);
      const rowStrings = rowBatch.map((row, rIdx) => {
        const rowNum = i + rIdx + 2; // account for 1-based header
        const entries = Object.entries(row)
          .filter(([_, val]) => String(val).trim() !== '')
          .map(([key, val]) => `${key}: ${val}`)
          .join(', ');
        return `• Row ${rowNum}: ${entries}`;
      });

      const chunkContent = `[Document: ${docName}] [Sheet: ${sheetName}] (Rows ${i + 2} to ${Math.min(i + batchSize + 1, rows.length + 1)})\n` +
        rowStrings.join('\n');

      chunks.push({
        id: `${docId}_${sheetName}_rows_${i}`,
        documentId: docId,
        documentName: docName,
        fileType: fileType,
        location: `Sheet: ${sheetName} (Rows ${i + 2}-${Math.min(i + batchSize + 1, rows.length + 1)})`,
        content: chunkContent
      });
    }
  }

  if (chunks.length === 0) {
    throw new Error('The spreadsheet contains no readable text or data rows.');
  }

  return { chunks, sheetNames };
}
