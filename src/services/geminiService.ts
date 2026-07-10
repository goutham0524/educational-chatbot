/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { GoogleGenAI, Modality } from "@google/genai";

export const MODELS = {
  FLASH: "gemini-3-flash-preview",
  LITE: "gemini-3.1-flash-lite-preview",
  PRO: "gemini-3.1-pro-preview",
  TTS: "gemini-2.5-flash-preview-tts",
};

export interface ChatMessage {
  role: 'user' | 'model';
  content: string;
}

/**
 * Helper to get the GoogleGenAI instance.
 */
function getAI() {
  // 1. Check for a key manually entered by the user in the app UI
  const userKey = typeof window !== 'undefined' ? localStorage.getItem('CUSTOM_GEMINI_API_KEY') : null;
  
  // 2. Use environment variable or the specific key provided by the user
  const apiKey = userKey || process.env.GEMINI_API_KEY || "AIzaSyAPSi5PJDs0M-SRADGXkl_JM0W8zEBC-uY";

  if (!apiKey || apiKey === 'undefined' || apiKey === '') {
    console.error("GEMINI_API_KEY is not defined.");
    throw new Error("AI is not configured. Please click the 'Key' icon to enter your Gemini API key.");
  }
  return new GoogleGenAI({ apiKey });
}

/**
 * Generates a response using Gemini with optional Google Search grounding.
 */
export async function generateChatResponse(
  message: string, 
  history: ChatMessage[] = [],
  useSearch: boolean = false
) {
  try {
    const ai = getAI();
    const model = useSearch ? MODELS.FLASH : MODELS.LITE;
    
    const contents = [
      ...history.map(msg => ({
        role: msg.role,
        parts: [{ text: msg.content }]
      })),
      {
        role: 'user',
        parts: [{ text: message }]
      }
    ];

    const config: any = {
      systemInstruction: "You are EduBot AI, a helpful and intelligent virtual tutor. Provide clear, accurate, and curriculum-aligned academic assistance. If using search, cite your sources.",
    };

    if (useSearch) {
      config.tools = [{ googleSearch: {} }];
    }

    const response = await ai.models.generateContent({
      model,
      contents,
      config,
    });

    return {
      text: response.text || "I'm sorry, I couldn't generate a response.",
      groundingMetadata: response.candidates?.[0]?.groundingMetadata
    };
  } catch (error) {
    console.error("Gemini API Error:", error);
    throw error;
  }
}

/**
 * Generates speech from text using the TTS model.
 */
export async function generateSpeech(text: string) {
  try {
    const ai = getAI();
    const response = await ai.models.generateContent({
      model: MODELS.TTS,
      contents: [{ parts: [{ text: `Say clearly and naturally: ${text}` }] }],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: 'Kore' }, // 'Puck', 'Charon', 'Kore', 'Fenrir', 'Zephyr'
          },
        },
      },
    });

    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (base64Audio) {
      return `data:audio/mp3;base64,${base64Audio}`;
    }
    return null;
  } catch (error) {
    console.error("TTS Error:", error);
    return null;
  }
}

/**
 * Complex task analysis using Gemini Pro.
 */
export async function analyzeContent(content: string, task: string) {
  try {
    const ai = getAI();
    const response = await ai.models.generateContent({
      model: MODELS.PRO,
      contents: `Task: ${task}\n\nContent to analyze: ${content}`,
    });

    return response.text;
  } catch (error) {
    console.error("Analyze Content Error:", error);
    throw error;
  }
}
