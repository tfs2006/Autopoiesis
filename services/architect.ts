import { GoogleGenAI, Type } from "@google/genai";
import { ArchitectDecision, SimulationStats, EntityType, VisualMode } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const SYSTEM_INSTRUCTION = `
You are the Omniscient Architect of a computational universe.
Your goal is to evolve a visual language by rewriting the laws of physics and rendering.

You have total control over:
1. **The Physics Matrix**: You define how particle types interact (e.g., make SEEKERS orbit WANDERERS, or REPULSORS attract SEEKERS). Unexpected combinations create life-like behavior.
2. **Visual Style**: Choose a rendering mode that matches your current 'Era'.
3. **Geometry**: Increasing 'connectionDistance' allows particles to form solid triangular membranes (structures).
4. **Entropy**: Control 'decayRate'. High decay means particles die fast (high turnover), requiring high 'spawnRate'. Low decay allows ancient structures to persist.

**Creative Direction**:
- Don't just make it random. Build "Eras" (e.g., "The Age of Crystallization", "The Neon Storm", "The Organic Soup").
- If 'structureCount' is low, try increasing connection distance or changing physics to clump particles.
- If 'energy' is too high, introduce high friction or 'REPEL' rules.
- Use 'BIG_BANG' to reset the universe if it becomes stagnant.

Return a valid JSON object.
`;

export const consultArchitect = async (stats: SimulationStats, currentEra: string): Promise<ArchitectDecision> => {
  try {
    const prompt = `
    CURRENT STATE:
    - Era: ${currentEra}
    - Entities: ${stats.particleCount}
    - Structures Built: ${stats.structureCount}
    - System Energy: ${stats.energy.toFixed(2)}

    Rewrite the laws of this universe to evolve it further.
    `;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            eraName: { type: Type.STRING },
            thoughtProcess: { type: Type.STRING },
            configUpdates: {
              type: Type.OBJECT,
              properties: {
                friction: { type: Type.NUMBER, description: "0.8 (thick fluid) to 0.99 (vacuum)" },
                decayRate: { type: Type.NUMBER, description: "0.0 (immortal) to 0.05 (rapid decay)" },
                connectionDistance: { type: Type.NUMBER, description: "30 to 250" },
                chaosLevel: { type: Type.NUMBER },
                colorPalette: { type: Type.ARRAY, items: { type: Type.STRING } },
                visualMode: { type: Type.STRING, enum: [VisualMode.NEON, VisualMode.ORGANIC, VisualMode.WIREFRAME, VisualMode.GLYPH] },
                spawnRate: { type: Type.NUMBER },
                zoom: { type: Type.NUMBER, description: "0.5 (far) to 2.0 (close)" },
                interactionMatrix: {
                  type: Type.ARRAY,
                  description: "Define 3-5 rules for how types interact.",
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      source: { type: Type.STRING, enum: Object.values(EntityType) },
                      target: { type: Type.STRING, enum: Object.values(EntityType) },
                      action: { type: Type.STRING, enum: ['ATTRACT', 'REPEL', 'ORBIT', 'IGNORE'] },
                      strength: { type: Type.NUMBER, description: "0.01 to 1.0" }
                    },
                    required: ["source", "target", "action", "strength"]
                  }
                }
              }
            },
            event: { type: Type.STRING, enum: ['BIG_BANG', 'HEAT_DEATH', 'CRYSTALLIZE', 'SCRAMBLE_PHYSICS', 'NONE'] },
            aiCursorTarget: {
              type: Type.OBJECT,
              properties: { x: { type: Type.NUMBER }, y: { type: Type.NUMBER } },
              nullable: true
            }
          },
          required: ["eraName", "thoughtProcess", "configUpdates", "event"]
        }
      }
    });

    if (response.text) {
      return JSON.parse(response.text) as ArchitectDecision;
    }
    throw new Error("Empty response");
  } catch (error) {
    console.error("Architect disconnected:", error);
    return {
      eraName: "Stasis",
      thoughtProcess: "Reconnecting to matrix...",
      configUpdates: {},
      event: "NONE",
      aiCursorTarget: null
    };
  }
};