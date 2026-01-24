
import { GoogleGenAI, Type } from "@google/genai";
import { APP_CONFIG } from "../constants";

export class GeminiService {
  /**
   * Analyzes an image frame for license plate information.
   */
  async analyzeFrame(base64Image: string) {
    try {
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
              detections: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    plate: {
                      type: Type.STRING,
                      description: "The alphanumeric text of the license plate.",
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
                }
              }
            },
            required: ["detections"],
          },
          temperature: 0.1
        }
      });

      const result = JSON.parse(response.text || '{"detections": []}');
      return result;
    } catch (error) {
      console.error("Analysis Error:", error);
      return { detections: [] };
    }
  }

  /**
   * Performs general OCR on an image to extract all visible text.
   */
  async performGeneralOCR(base64Image: string) {
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      
      const response = await ai.models.generateContent({
        model: APP_CONFIG.MODEL_NAME,
        contents: {
          parts: [
            { text: "Act as a high-precision OCR engine. Extract all visible text from this image and format it clearly. Ignore blurred background noise." },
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
              text: {
                type: Type.STRING,
                description: "All the extracted text found in the image, joined by newlines.",
              }
            },
            required: ["text"],
          },
          temperature: 0.1
        }
      });

      const result = JSON.parse(response.text || '{}');
      return result.text || "No text detected.";
    } catch (error) {
      console.error("OCR Error:", error);
      return "Error during OCR processing.";
    }
  }
}
