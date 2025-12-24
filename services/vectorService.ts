
import { DocumentChunk } from "../types";

/**
 * Simple client-side search service.
 */

export class LocalRetriever {
  private chunks: DocumentChunk[] = [];

  constructor() {
    this.loadFromStorage();
  }

  private loadFromStorage() {
    const saved = localStorage.getItem('rag_chunks');
    if (saved) {
      this.chunks = JSON.parse(saved);
    }
  }

  private saveToStorage() {
    localStorage.setItem('rag_chunks', JSON.stringify(this.chunks));
  }

  public addChunks(newChunks: DocumentChunk[]) {
    this.chunks = [...this.chunks, ...newChunks];
    this.saveToStorage();
  }

  public deleteDocument(docId: string) {
    this.chunks = this.chunks.filter(c => c.docId !== docId);
    this.saveToStorage();
  }

  public clearAll() {
    this.chunks = [];
    localStorage.removeItem('rag_chunks');
  }

  public search(query: string, topK: number = 6): string {
    if (this.chunks.length === 0) return "";

    const queryTerms = query.toLowerCase().split(/\W+/).filter(t => t.length > 2);
    
    const scored = this.chunks.map(chunk => {
      let score = 0;
      const text = chunk.text.toLowerCase();
      
      queryTerms.forEach(term => {
        if (text.includes(term)) {
          const count = (text.match(new RegExp(term, 'g')) || []).length;
          score += count * 1.5;
          if (query.toLowerCase().includes(term)) score += 0.5;
        }
      });

      return { chunk, score };
    });

    const results = scored
      .filter(s => s.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, topK);

    if (results.length === 0) return "";

    return results.map(r => {
      const pg = r.chunk.metadata.pageNumber ? `, pg. ${r.chunk.metadata.pageNumber}` : "";
      return `[Source: ${r.chunk.metadata.fileName}${pg}]: ${r.chunk.text}`;
    }).join('\n\n---\n\n');
  }

  public getStats() {
    const docIds = new Set(this.chunks.map(c => c.docId));
    return {
      docCount: docIds.size,
      chunkCount: this.chunks.length
    };
  }
}

export const retriever = new LocalRetriever();
