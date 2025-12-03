import { GoogleGenAI, Type, Schema } from "@google/genai";
import { GameContextType, StoryResponse } from "../types";

// Schema for the structured JSON response from the Story Engine
const storySchema: Schema = {
  type: Type.OBJECT,
  properties: {
    narrative: { type: Type.STRING, description: "The story text for the current turn." },
    choices: { 
      type: Type.ARRAY, 
      items: { type: Type.STRING },
      description: "2-4 meaningful choices for the player." 
    },
    inventoryUpdate: {
      type: Type.OBJECT,
      properties: {
        add: { 
          type: Type.ARRAY, 
          items: { 
            type: Type.OBJECT,
            properties: {
              name: { type: Type.STRING },
              description: { type: Type.STRING }
            }
          } 
        },
        remove: { type: Type.ARRAY, items: { type: Type.STRING } }
      }
    },
    hpChange: { type: Type.NUMBER, description: "Negative for damage, positive for healing. 0 if none." },
    questUpdate: { type: Type.STRING, description: "New objective if changed, otherwise null." },
    locationUpdate: { type: Type.STRING, description: "Current location name." },
    isCombat: { type: Type.BOOLEAN, description: "True if a fight starts." },
    enemyName: { type: Type.STRING, description: "Name of enemy if combat starts." },
    enemyHp: { type: Type.NUMBER, description: "HP of enemy if combat starts." },
    isGameOver: { type: Type.BOOLEAN, description: "True if the player dies or wins substantially." }
  },
  required: ["narrative", "choices", "isCombat", "isGameOver"]
};

// Helper to get the API key, handling the specific requirement for Pro Image usage
const getClient = async (forceSelector: boolean = false): Promise<GoogleGenAI> => {
  if (forceSelector || !process.env.API_KEY) {
     const aiStudio = (window as any).aistudio;
     if (aiStudio && typeof aiStudio.openSelectKey === 'function') {
        const hasKey = await aiStudio.hasSelectedApiKey();
        if (!hasKey || forceSelector) {
           await aiStudio.openSelectKey();
        }
     }
  }
  return new GoogleGenAI({ apiKey: process.env.API_KEY });
};

// --- Story Engine (Flash Lite for Speed) ---
export const generateStoryStep = async (
  input: string,
  context: GameContextType,
  previousNarrative: string
): Promise<StoryResponse> => {
  const ai = await getClient();

  // Create a compact context summary to save tokens while maintaining continuity
  const contextPrompt = `
    Current Status:
    HP: ${context.hp}/${context.maxHp}
    Inventory: ${context.inventory.map(i => i.name).join(', ') || 'None'}
    Quest: ${context.currentQuest}
    Location: ${context.location}
    Previous Story: ${previousNarrative.slice(-1000)}
  `;

  const prompt = `
    You are the dungeon master of a high-fantasy RPG. 
    The player just did: "${input}".
    
    Advance the story. 
    If the player is in combat, describe the exchange.
    If the player finds an item, add it.
    If the player takes damage, reflect it in hpChange.
    Maintain a serious, immersive tone.
    
    ${contextPrompt}
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-lite-latest', // Fast AI responses
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: storySchema,
        systemInstruction: "You are a text-adventure engine. Always reply in JSON.",
      },
    });

    if (response.text) {
      return JSON.parse(response.text) as StoryResponse;
    }
    throw new Error("No text response");
  } catch (error) {
    console.error("Story Gen Error:", error);
    // Fallback safe response
    return {
      narrative: "A mysterious force prevents you from seeing clearly. (API Error - try again)",
      choices: ["Try again"],
      isCombat: false,
      isGameOver: false
    };
  }
};

// --- Image Generation (Pro Image Preview) ---
export const generateSceneImage = async (
  sceneDescription: string, 
  size: '1K' | '2K' | '4K'
): Promise<string | null> => {
  // Ensure user has selected a key for paid features if needed
  const ai = await getClient(true); 

  // Art style enforcement
  const artStyle = "digital fantasy art, highly detailed, dramatic lighting, oil painting style, cinematic composition, masterpiece, 8k resolution";
  const prompt = `Scene: ${sceneDescription}. Style: ${artStyle}`;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-image-preview', // Nano Banana Pro
      contents: prompt,
      config: {
        imageConfig: {
          aspectRatio: "16:9",
          imageSize: size
        }
      }
    });

    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        return `data:image/png;base64,${part.inlineData.data}`;
      }
    }
    return null;
  } catch (error) {
    console.error("Image Gen Error:", error);
    return null;
  }
};

// --- Chatbot (Pro Preview) ---
export const chatWithContext = async (
  message: string,
  gameContext: GameContextType
): Promise<string> => {
  const ai = await getClient();

  const systemCtx = `
    You are a helpful AI guide for the game "Chronicles of Aethelgard".
    The player is currently at: ${gameContext.location}.
    Quest: ${gameContext.currentQuest}.
    Inventory: ${gameContext.inventory.map(i => i.name).join(', ')}.
    Answer their questions about the lore, mechanics, or give subtle hints.
    Do not spoil the story.
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-preview', // AI powered chatbot
      contents: message,
      config: {
        systemInstruction: systemCtx
      }
    });
    return response.text || "The spirits are silent.";
  } catch (error) {
    return "I cannot connect to the astral plane right now.";
  }
};