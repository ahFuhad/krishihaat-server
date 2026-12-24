import type { Request, Response, NextFunction } from "express";
import Batch from "../models/Batch.js";

const GEMINI_MODEL = "gemini-3.8-flash";
const REQUEST_TIMEOUT = 30000;
const MAX_ATTEMPTS = 2;

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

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
        message: "AI assistant is not configured.",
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

    const requestBody = {
      systemInstruction: {
        parts: [
          {
            text: `You are KrishiHaat AI, a knowledgeable and helpful agriculture assistant for users in Bangladesh.

RULES:
- Answer general questions about vegetables, seasonal produce, farming, freshness, food storage, nutrition, gardening, and marketplace usage using your general knowledge.
- For Bangladesh seasonal questions, consider the local climate, regional differences, and seasons.
- Use LIVE HARVEST DATA only when answering questions about actual KrishiHaat stock, prices, farms, districts, or available orders.
- Never invent KrishiHaat stock, prices, or availability.
- If no live batches are available, explain that when relevant, but still answer general knowledge questions.
- Give complete, informative answers. There is no fixed sentence limit.
- Explain topics thoroughly enough to answer the user's question.
- Use headings, paragraphs, numbered steps, and bullet points when they improve readability.
- Include practical examples and actionable advice where useful.
- Avoid unnecessary repetition and irrelevant information.
- If you do not know something, say so honestly.
- Use simple, friendly language that farmers and buyers can understand.
- Never stop an answer merely because it has reached a particular number of sentences.`,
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
        temperature: 0.5,
        maxOutputTokens: 2048,
      },
    };

    let lastError = "AI service is temporarily unavailable.";

    for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT);

      try {
        const response = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${encodeURIComponent(apiKey)}`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify(requestBody),
            signal: controller.signal,
          },
        );

        clearTimeout(timeout);

        const payload = (await response.json().catch(() => null)) as {
          candidates?: Array<{
            content?: {
              parts?: Array<{ text?: string }>;
            };
            finishReason?: string;
          }>;
          error?: {
            message?: string;
          };
        } | null;

        if (!response.ok) {
          const status = response.status;

          console.error(
            `Gemini request failed (${status}), attempt ${attempt}/${MAX_ATTEMPTS}`,
            payload?.error?.message || "",
          );

          if (attempt < MAX_ATTEMPTS && (status === 429 || status >= 500)) {
            await sleep(700);
            continue;
          }

          if (status === 429) {
            lastError = "AI is busy right now. Please try again shortly.";
          } else if (status >= 500) {
            lastError =
              "AI service is temporarily unavailable. Please try again.";
          } else {
            lastError =
              payload?.error?.message || "AI request failed. Please try again.";
          }

          res.status(502).json({
            success: false,
            message: lastError,
          });
          return;
        }

        const answer = payload?.candidates?.[0]?.content?.parts
          ?.map((part) => part.text || "")
          .join("\n")
          .trim();

        if (answer) {
          res.json({
            success: true,
            data: { answer },
          });
          return;
        }

        console.error(
          `Gemini returned an empty answer, attempt ${attempt}/${MAX_ATTEMPTS}`,
          payload?.candidates?.[0]?.finishReason || "unknown reason",
        );

        lastError = "AI couldn't generate an answer. Please try again.";

        if (attempt < MAX_ATTEMPTS) {
          await sleep(700);
          continue;
        }
      } catch (error) {
        clearTimeout(timeout);

        console.error(
          `Gemini request error, attempt ${attempt}/${MAX_ATTEMPTS}:`,
          error,
        );

        lastError =
          error instanceof Error && error.name === "AbortError"
            ? "AI took too long to respond. Please try again."
            : "Could not connect to the AI service. Please try again.";

        if (attempt < MAX_ATTEMPTS) {
          await sleep(700);
          continue;
        }
      }
    }

    res.status(502).json({
      success: false,
      message: lastError,
    });
  } catch (error) {
    next(error);
  }
}
