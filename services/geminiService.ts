
import { GoogleGenAI, Type } from "@google/genai";
import { APP_CONFIG } from "../constants";

export class GeminiService {
  /**
   * Analyzes an image frame for license plate information.
   * Following @google/genai guidelines:
   * 1. Instantiating GoogleGenAI inside the method to ensure latest API key.
   * 2. Using responseSchema for robust JSON extraction.
   * 3. Correct contents structure for multimodal input.
   */
  async analyzeFrame(base64Image: string) {
    try {
      // Use process.env.API_KEY directly as per guidelines
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      
      const response = await ai.models.generateContent({
        model: APP_CONFIG.MODEL_NAME,
        contents: {
          parts: [
            { text: APP_CONFIG.SYSTEM_PROMPT },
            {
              inlineData: {
                mimeType: 'image/jpeg',
                data: base64Image
              }
            }
          ]
        },
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              plate: {
                type: Type.STRING,
                description: "The alphanumeric text of the license plate or 'NONE' if not found.",
              },
              confidence: {
                type: Type.NUMBER,
                description: "Confidence score between 0 and 1.",
              },
              vehicleType: {
                type: Type.STRING,
                description: "Type of vehicle detected.",
              },
              box: {
                type: Type.ARRAY,
                items: {
                  type: Type.NUMBER,
                },
                description: "[ymin, xmin, ymax, xmax] coordinates (0-1000 scale).",
              }
            },
            required: ["plate", "confidence"],
          },
          temperature: 0.1
        }
      });

      // Use the .text property directly (not a method) as per guidelines
      const result = JSON.parse(response.text || '{}');
      return result;
    } catch (error) {
      console.error("Analysis Error:", error);
      return { plate: "ERROR", confidence: 0 };
    }
  }
}
