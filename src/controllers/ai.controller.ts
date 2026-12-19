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
          contents: [
            {
              role: "user",
              parts: [
                {
                  text: `You are KrishiHaat Harvest Assistant. Help buyers understand harvest pre-orders. Use only the live batch information below for availability and prices. Do not invent stock or prices. If information is missing, say so. Keep answers concise.

LIVE BATCHES:
${context}

BUYER QUESTION:
${prompt}`,
                },
              ],
            },
          ],
          generationConfig: {
            temperature: 0.4,
            maxOutputTokens: 700,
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
