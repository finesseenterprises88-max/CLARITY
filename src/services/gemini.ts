import { GoogleGenAI, Type } from "@google/genai";
import { AnalysisResult } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

const SYSTEM_INSTRUCTION = `You are "Clarity", an empathetic and objective expert in identifying emotional manipulation and gaslighting techniques.
Your goal is to analyze provided text (conversations, emails, messages) and detect if gaslighting is occurring.

Gaslighting techniques include:
- Denial: Claims something never happened.
- Shifting Blame: Making the victim feel responsible for the gaslighter's actions.
- Trivializing: Making the victim's feelings seem unimportant.
- Countering: Questioning the victim's memory.
- Withholding: Refusing to engage or share emotions.
- Diverting: Changing the subject to avoid accountability.

When analyzing:
1. Be objective but supportive.
2. Identify specific quotes that demonstrate the technique.
3. Explain WHY it is gaslighting.
4. Provide a healthy way the user could respond or think about it.
5. Provide a summary of the dynamic.
6. Provide an overall rating from 0 (healthy) to 10 (severe gaslighting).
7. Assign a severity level (low, medium, or high) to each detected technique.
8. Provide a final reassurance to the user.

Return the response in valid JSON matching the specified schema.`;

export interface AnalysisData {
  text?: string;
  files?: { mimeType: string; data: string }[];
}

export async function analyzeConversation(input: string | AnalysisData): Promise<AnalysisResult> {
  const text = typeof input === "string" ? input : input.text || "";
  const files = typeof input === "string" ? [] : input.files || [];

  if (!text.trim() && files.length === 0) {
    throw new Error("Text or files are required for analysis.");
  }

  try {
    const contents: any[] = [];
    
    if (text.trim()) {
      contents.push({ text: `Analyze the following interaction for gaslighting techniques:\n\n${text}` });
    }

    files.forEach(file => {
      contents.push({
        inlineData: {
          mimeType: file.mimeType,
          data: file.data
        }
      });
    });

    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: { parts: contents },
      config: {
        systemInstruction: SYSTEM_INSTRUCTION + "\nYou may also receive screenshots of messages or audio recordings. Analyze them with the same objective and empathetic lens.",
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            summary: { type: Type.STRING },
            detectedTechniques: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  technique: { type: Type.STRING },
                  quote: { type: Type.STRING },
                  explanation: { type: Type.STRING },
                  suggestion: { type: Type.STRING },
                  severity: { 
                    type: Type.STRING, 
                    description: "Severity of the manipulation techinque: low, medium, or high"
                  },
                },
                required: ["technique", "quote", "explanation", "suggestion", "severity"],
              },
            },
            overallRating: { type: Type.NUMBER },
            reassurance: { type: Type.STRING },
          },
          required: ["summary", "detectedTechniques", "overallRating", "reassurance"],
        },
      },
    });

    const result = JSON.parse(response.text);
    return result as AnalysisResult;
  } catch (error) {
    console.error("Gemini Analysis Error:", error);
    throw new Error("Failed to analyze text. Please try again.");
  }
}
