import { GoogleGenAI } from "@google/genai";
import { ProcessedResult } from "../types";
import { GEMINI_MODEL } from "../constants";

const apiKey = process.env.API_KEY || '';
const ai = new GoogleGenAI({ apiKey });

export const analyzeDrawing = async (imageBase64: string): Promise<ProcessedResult> => {
  if (!apiKey) {
    throw new Error("API Key not found in environment variables");
  }

  // Remove the data URL prefix if present
  const base64Data = imageBase64.replace(/^data:image\/(png|jpeg|webp);base64,/, "");

  try {
    const response = await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: "image/png",
              data: base64Data
            }
          },
          {
            text: `You are AirDraw AI. The user has drawn notes, diagrams, or text in the air using hand gestures.
            The input image is a black background with colored strokes.
            
            Your task:
            1. Transcribe any handwritten text you see exactly.
            2. If there are diagrams, flowcharts, or mind maps, describe them in structured Markdown. Use bullet points or Mermaid JS syntax if applicable (wrap mermaid in \`\`\`mermaid blocks).
            3. Fix any obvious typos from the messy handwriting, but keep the intent.
            4. Format the output nicely with headers.
            
            Do not describe the stroke colors or the fact that it is a drawing. Just give the content.`
          }
        ]
      }
    });

    const text = response.text || "No content generated.";
    
    return {
      rawText: text,
      markdown: text
    };
  } catch (error: any) {
    console.error("Gemini API Error:", error);
    throw new Error(error.message || "Failed to analyze drawing");
  }
};