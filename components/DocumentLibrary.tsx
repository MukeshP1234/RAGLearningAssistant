
import React, { useState } from 'react';
import { AppDocument, DocumentChunk } from '../types';
import { retriever } from '../services/vectorService';
import * as pdfjs from 'pdfjs-dist';

// Initialize PDF.js worker
pdfjs.GlobalWorkerOptions.workerSrc = `https://esm.sh/pdfjs-dist@${pdfjs.version}/build/pdf.worker.mjs`;

interface PageData {
  text: string;
  pageNumber: number;
}

interface DocumentLibraryProps {
  documents: AppDocument[];
  setDocuments: (docs: AppDocument[]) => void;
  onDeleteDoc: (id: string) => void;
}

const DocumentLibrary: React.FC<DocumentLibraryProps> = ({ documents, setDocuments, onDeleteDoc }) => {
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    setUploadProgress(10);

    try {
      let pages: PageData[] = [];
      const docId = crypto.randomUUID();

      if (file.type === 'application/pdf' || file.name.endsWith('.pdf')) {
        pages = await readPdfContentWithPages(file);
      } else {
        const text = await readFileContent(file);
        pages = [{ text, pageNumber: 1 }];
      }
      
      setUploadProgress(70);
      
      if (pages.length === 0 || pages.every(p => p.text.trim().length < 5)) {
        throw new Error("Could not extract enough text from the document.");
      }

      const chunks = createChunksFromPages(pages, file.name, docId);
      setUploadProgress(90);
      
      const newDoc: AppDocument = {
        id: docId,
        name: file.name,
        size: (file.size / 1024).toFixed(1) + ' KB',
        chunkCount: chunks.length,
        uploadedAt: new Date().toLocaleDateString(),
        status: 'Ready'
      };

      retriever.addChunks(chunks);
      setDocuments([...documents, newDoc]);
      setUploadProgress(100);

      setTimeout(() => {
        setIsUploading(false);
        setUploadProgress(0);
      }, 500);
    } catch (error: any) {
      console.error("Upload Error:", error);
      alert(error.message || "Error processing file.");
      setIsUploading(false);
    } finally {
      event.target.value = '';
    }
  };

  const readPdfContentWithPages = async (file: File): Promise<PageData[]> => {
    const arrayBuffer = await file.arrayBuffer();
    const pdf = await pdfjs.getDocument({ data: arrayBuffer }).promise;
    const pages: PageData[] = [];
    
    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const textContent = await page.getTextContent();
      const pageText = textContent.items.map((item: any) => item.str).join(' ');
      
      pages.push({
        text: pageText,
        pageNumber: i
      });
      
      const progress = 10 + Math.floor((i / pdf.numPages) * 50);
      setUploadProgress(progress);
    }
    
    return pages;
  };

  const readFileContent = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => resolve(e.target?.result as string);
      reader.onerror = reject;
      reader.readAsText(file);
    });
  };

  const createChunksFromPages = (pages: PageData[], fileName: string, docId: string): DocumentChunk[] => {
    const chunkSize = 700;
    const overlap = 100;
    const allChunks: DocumentChunk[] = [];
    
    for (const page of pages) {
      const cleanText = page.text.replace(/\s+/g, ' ').trim();
      if (cleanText.length < 10) continue;

      for (let i = 0; i < cleanText.length; i += (chunkSize - overlap)) {
        const chunkText = cleanText.slice(i, i + chunkSize);
        if (chunkText.length < 40 && allChunks.length > 0) continue; 
        
        allChunks.push({
          id: crypto.randomUUID(),
          docId,
          text: chunkText,
          metadata: { 
            fileName,
            pageNumber: page.pageNumber
          }
        });
        if (i + chunkSize >= cleanText.length) break;
      }
    }
    
    return allChunks;
  };

  return (
    <div className="p-8 max-w-5xl mx-auto w-full flex-1 overflow-y-auto">
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center space-x-3">
          <div className="w-12 h-12 bg-blue-600/20 rounded-xl flex items-center justify-center text-blue-500">
            <i className="fas fa-folder-open text-2xl"></i>
          </div>
          <div>
            <h2 className="text-2xl font-bold text-white">Document Library</h2>
            <p className="text-xs text-[#8b949e]">PDF (with page tracking), TXT, MD</p>
          </div>
        </div>
        
        <label className="flex items-center space-x-2 bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-xl cursor-pointer transition-all shadow-lg shadow-blue-600/20 active:scale-95">
          <i className="fas fa-plus text-sm"></i>
          <span className="text-sm font-bold">Add Document</span>
          <input type="file" className="hidden" onChange={handleFileUpload} accept=".pdf,.txt,.md,.json" />
        </label>
      </div>

      {isUploading && (
        <div className="mb-6 bg-[#161b22] border border-[#30363d] rounded-xl p-5 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center space-x-3">
              <i className="fas fa-circle-notch fa-spin text-blue-500"></i>
              <span className="text-xs font-bold text-white uppercase tracking-widest">Processing Pages...</span>
            </div>
            <span className="text-xs font-mono text-blue-400">{uploadProgress}%</span>
          </div>
          <div className="w-full bg-[#0d1117] h-2 rounded-full overflow-hidden border border-[#30363d]">
            <div 
              className="bg-blue-500 h-full transition-all duration-300 ease-out shadow-[0_0_10px_rgba(59,130,246,0.5)]"
              style={{ width: `${uploadProgress}%` }}
            ></div>
          </div>
          <p className="mt-2 text-[10px] text-[#484f58]">Mapping text to individual pages for precise referencing.</p>
        </div>
      )}

      {documents.length === 0 ? (
        <div className="border-2 border-dashed border-[#30363d] rounded-2xl p-20 flex flex-col items-center justify-center text-center bg-[#161b22]/30">
          <div className="w-20 h-20 bg-[#161b22] rounded-3xl flex items-center justify-center text-[#30363d] mb-6 border border-[#30363d]">
            <i className="fas fa-cloud-arrow-up text-4xl"></i>
          </div>
          <h3 className="text-xl font-bold text-white mb-2">Knowledge Base Empty</h3>
          <p className="text-[#8b949e] text-sm max-w-sm mb-8 leading-relaxed">
            Upload files to begin. Our engine now tracks page numbers automatically for PDF citations.
          </p>
          <label className="bg-white text-black px-8 py-3 rounded-xl cursor-pointer font-bold text-sm hover:bg-gray-200 transition-colors shadow-xl">
            Choose Files
            <input type="file" className="hidden" onChange={handleFileUpload} accept=".pdf,.txt,.md,.json" />
          </label>
        </div>
      ) : (
        <div className="grid gap-4">
          {documents.map((doc) => (
            <div 
              key={doc.id} 
              className="bg-[#161b22] border border-[#30363d] rounded-2xl p-5 flex items-center justify-between hover:border-blue-500/50 hover:bg-[#1c2128] transition-all group shadow-sm"
            >
              <div className="flex items-center space-x-4">
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center transition-colors ${doc.name.endsWith('.pdf') ? 'bg-red-500/10 text-red-400' : 'bg-blue-500/10 text-blue-400'}`}>
                  <i className={`fas ${doc.name.endsWith('.pdf') ? 'fa-file-pdf' : 'fa-file-lines'} text-xl`}></i>
                </div>
                <div>
                  <h4 className="text-sm font-bold text-white group-hover:text-blue-400 transition-colors">{doc.name}</h4>
                  <div className="flex items-center space-x-4 mt-1.5">
                    <span className="text-[10px] text-[#8b949e] flex items-center bg-[#0d1117] px-2 py-0.5 rounded border border-[#30363d]">
                      <i className="fas fa-database mr-1.5 opacity-50"></i> {doc.size}
                    </span>
                    <span className="text-[10px] text-[#8b949e] flex items-center bg-[#0d1117] px-2 py-0.5 rounded border border-[#30363d]">
                      <i className="fas fa-copy mr-1.5 opacity-50"></i> {doc.chunkCount} references
                    </span>
                    <span className="text-[10px] text-[#8b949e] flex items-center">
                      <i className="fas fa-clock mr-1.5 opacity-50"></i> {doc.uploadedAt}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center space-x-4">
                <button 
                  onClick={() => onDeleteDoc(doc.id)}
                  className="w-10 h-10 rounded-xl flex items-center justify-center text-[#484f58] hover:text-red-400 hover:bg-red-400/10 transition-all"
                  title="Delete Document"
                >
                  <i className="fas fa-trash-alt text-sm"></i>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default DocumentLibrary;
