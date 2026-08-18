import { GoogleGenAI } from '@google/genai';
import { SourceChunk } from '../src/types';

let aiClient: GoogleGenAI | null = null;

function getAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey.trim() === '' || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  if (!aiClient) {
    aiClient = new GoogleGenAI({
      apiKey: apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build'
        }
      }
    });
  }
  return aiClient;
}

export interface RAGAnswerResult {
  answer: string;
  isGrounded: boolean;
  sources: SourceChunk[];
  retrievalSummary: {
    normalizedQuery: string;
    matchedChunksCount: number;
    topMatchScore: number;
  };
}

/**
 * Generates an answer strictly grounded in retrieved college documents
 */
export async function generateGroundedAnswer(
  studentQuestion: string,
  retrievedChunks: SourceChunk[],
  normalizedQuery: string,
  maxScore: number
): Promise<RAGAnswerResult> {
  const sources = retrievedChunks;

  // If no relevant chunks retrieved at all, return the exact fallback specified in requirements
  if (retrievedChunks.length === 0 || maxScore < 1.0) {
    return {
      answer: "I couldn't find this information in the available student support resources.\n\nPlease feel free to contact the Student Affairs or Academic Office directly, or upload additional college circulars/handbooks in the Document Management section.",
      isGrounded: false,
      sources: [],
      retrievalSummary: {
        normalizedQuery,
        matchedChunksCount: 0,
        topMatchScore: maxScore
      }
    };
  }

  // Format context for prompt
  const contextText = retrievedChunks
    .map((chunk, idx) => `[Source ${idx + 1}: ${chunk.documentName} | ${chunk.location}]\n${chunk.content}`)
    .join('\n\n---\n\n');

  const systemInstruction = `You are the official "AI Student Support Assistant" for a college/university campus.
Your job is to assist students with queries regarding scholarships, examinations, library, hostel, student ID, bonafide certificates, academic procedures, course codes (e.g. BCS501/bcs 501), department contacts, office timings, and college policies.

CRITICAL GROUNDING RULES:
1. You MUST answer solely and strictly using the facts, dates, timings, fees, locations, and procedures provided in the "COLLEGE KNOWLEDGE BASE CONTEXT" below.
2. DO NOT fabricate, guess, or assume any information that is not in the context.
3. If the context does not contain enough information to answer the student's question, respond with:
"I couldn't find this information in the available student support resources."
4. Structure your response clearly using bullet points, numbered steps, bold highlights, and clean markdown for effortless reading by students.
5. Mention the exact office hours, contact emails, room numbers, and fees if mentioned in the context.`;

  const prompt = `STUDENT QUESTION:
"${studentQuestion}"

COLLEGE KNOWLEDGE BASE CONTEXT:
${contextText}

Please provide a helpful, polite, and completely grounded answer based strictly on the context above.`;

  const ai = getAiClient();

  if (ai) {
    try {
      const apiPromise = ai.models.generateContent({
        model: 'gemini-3.7-flash',
        contents: prompt,
        config: {
          systemInstruction: systemInstruction,
          temperature: 0.2, // Low temperature for high factual accuracy
        }
      });

      const timeoutPromise = new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error('Gemini API timeout')), 10000)
      );

      const response = await Promise.race([apiPromise, timeoutPromise]);
      const generatedText = response.text || '';
      return {
        answer: generatedText.trim(),
        isGrounded: !generatedText.includes("I couldn't find this information in the available student support resources"),
        sources: sources,
        retrievalSummary: {
          normalizedQuery,
          matchedChunksCount: retrievedChunks.length,
          topMatchScore: maxScore
        }
      };
    } catch (apiError) {
      console.warn('Gemini API call skipped or timed out, generating structured answer from retrieved context:', (apiError as Error).message);
      // Fallback: provide synthesized summary directly from matched chunks
      const synthesized = buildGroundedFallback(studentQuestion, retrievedChunks);
      return {
        answer: synthesized,
        isGrounded: true,
        sources: sources,
        retrievalSummary: {
          normalizedQuery,
          matchedChunksCount: retrievedChunks.length,
          topMatchScore: maxScore
        }
      };
    }
  } else {
    // API key not yet populated or offline mode: synthesize direct grounded answer from matching context
    const fallbackAnswer = buildGroundedFallback(studentQuestion, retrievedChunks);
    return {
      answer: fallbackAnswer,
      isGrounded: true,
      sources: sources,
      retrievalSummary: {
        normalizedQuery,
        matchedChunksCount: retrievedChunks.length,
        topMatchScore: maxScore
      }
    };
  }
}

function buildGroundedFallback(question: string, chunks: SourceChunk[]): string {
  const topChunk = chunks[0];
  return `Based on the official college resources (**${topChunk.documentName}**, ${topChunk.location}):\n\n` +
    `${topChunk.content}\n\n` +
    (chunks.length > 1 ? `**Additional Referenced Details (${chunks[1].location}):**\n${chunks[1].content}` : '');
}
