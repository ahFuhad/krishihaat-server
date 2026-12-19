import type { Request, Response, NextFunction } from "express";
import Batch from "../models/Batch.js";

export async function askHarvestAssistant(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const prompt =
      typeof req.body?.message === "string" ? req.body.message.trim() : "";

    if (!prompt || prompt.length > 2000) {
      res.status(400).json({
        success: false,
        message: "Enter a message up to 2000 characters",
      });
      return;
    }

    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      res.status(503).json({
        success: false,
        message:
          "AI assistant is not configured. Add GEMINI_API_KEY to the server environment.",
      });
      return;
    }

    const batches = await Batch.find({
      status: "open",
      availableKg: { $gt: 0 },
      harvestDate: { $gt: new Date() },
    })
      .select(
        "cropName category title district harvestDate availableKg pricePerKg minOrderKg farmName",
      )
      .limit(30)
      .lean();

    const context =
      batches
        .map(
          (batch) =>
            `${batch.cropName} | ${batch.title} | ${batch.district} | ${batch.availableKg} kg available | ${batch.pricePerKg} BDT/kg | minimum ${batch.minOrderKg} kg | harvest ${batch.harvestDate.toISOString().slice(0, 10)} | ${batch.farmName}`,
        )
        .join("\n") || "No open harvest batches currently available.";

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          systemInstruction: {
            parts: [
              {
                text: `You are KrishiHaat AI, a helpful harvest and agriculture assistant for users in Bangladesh.

RULES:
- Answer general questions about vegetables, seasonal produce, farming, freshness, food storage, nutrition, and marketplace usage using your general knowledge.
- For Bangladesh seasonal questions, consider the local climate and seasons.
- Use the LIVE HARVEST DATA only when answering questions about actual KrishiHaat stock, prices, farms, districts, or available orders.
- Never invent KrishiHaat stock, prices, or availability.
- If no live batches are available, explain that briefly when relevant, but still answer general knowledge questions.
- Keep answers friendly, clear, practical, and concise.
- Prefer short answers with useful bullet points when appropriate.
- If you do not know something, say so honestly.`,
              },
            ],
          },
          contents: [
            {
              role: "user",
              parts: [
                {
                  text: `LIVE HARVEST DATA:
${context}

USER QUESTION:
${prompt}`,
                },
              ],
            },
          ],
          generationConfig: {
            temperature: 0.4,
            maxOutputTokens: 400,
          },
        }),
      },
    );

    const payload = (await response.json()) as {
      candidates?: Array<{
        content?: {
          parts?: Array<{ text?: string }>;
        };
      }>;
      error?: {
        message?: string;
      };
    };

    if (!response.ok) {
      res.status(502).json({
        success: false,
        message: payload.error?.message || "AI provider request failed",
      });
      return;
    }

    const answer = payload.candidates?.[0]?.content?.parts
      ?.map((part) => part.text || "")
      .join("\n")
      .trim();

    res.json({
      success: true,
      data: {
        answer: answer || "I couldn't generate an answer. Please try again.",
      },
    });
  } catch (error) {
    next(error);
  }
}
