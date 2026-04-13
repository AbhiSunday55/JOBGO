import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export async function checkATS(resumeText: string, jobDescription: string) {
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: `Analyze this resume against the job description for ATS compatibility. 
    Resume: ${resumeText}
    Job Description: ${jobDescription}`,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          score: { type: Type.NUMBER, description: "ATS score from 0 to 100" },
          feedback: { type: Type.STRING, description: "Detailed feedback for improvement" },
          missingKeywords: { 
            type: Type.ARRAY, 
            items: { type: Type.STRING },
            description: "Keywords missing in the resume"
          }
        },
        required: ["score", "feedback", "missingKeywords"]
      }
    }
  });

  return JSON.parse(response.text);
}

export async function suggestWords(context: string, career: string) {
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: `Suggest professional action verbs and keywords for a ${career} resume based on this context: ${context}`,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            word: { type: Type.STRING },
            reason: { type: Type.STRING }
          }
        }
      }
    }
  });

  return JSON.parse(response.text);
}
