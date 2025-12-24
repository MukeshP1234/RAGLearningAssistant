
import { GoogleGenAI } from "@google/genai";
import { DifficultyLevel } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || "" });

export const generateRAGResponse = async (
  query: string,
  context: string,
  difficulty: DifficultyLevel
) => {
  const systemInstructions = `
    You are an AI Learning Assistant. You must answer questions based SOLELY on the provided document context.
    
    CRITICAL RULES:
    1. Do not use external knowledge. If the answer isn't in the text, say: "This information is not available in the uploaded document."
    2. Be thorough and provide COMPLETE answers. 
    3. CITATIONS: You MUST cite your sources for every major claim. Use the format [DocumentName, pg. X] at the end of the relevant sentence or paragraph.
    4. If the context provided does not contain a page number, just cite the document name.
    
    Difficulty Level Style Constraints:
    - ${DifficultyLevel.EASY}: Simplified language, bullet points, and basic definitions.
    - ${DifficultyLevel.MEDIUM}: Professional tone, explains cause-and-effect, uses standard technical terms.
    - ${DifficultyLevel.HARD}: Deep technical depth, covers edge cases, uses precise industry terminology.
  `;

  const prompt = `
    Difficulty Level Requested: ${difficulty}
    
    [DOCUMENT CONTEXT WITH PAGE NUMBERS]
    ${context}
    [END OF CONTEXT]
    
    [USER QUESTION]
    ${query}
    
    Provide a comprehensive response and REMEMBER TO CITE THE PAGE NUMBERS provided in the context:
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      config: {
        systemInstruction: systemInstructions,
        temperature: 0.1,
      }
    });

    return response.text || "I'm sorry, I couldn't generate a response.";
  } catch (error) {
    console.error("Gemini RAG Error:", error);
    return "Error: There was an issue connecting to the AI service or the document context was too complex.";
  }
};
