import { env } from "../config/env";
import { prisma } from "../lib/prisma";

type AiFeature =
  | "portfolio-description"
  | "report-summary"
  | "task-helper"
  | "project-breakdown";

const mockResponses: Record<AiFeature, (prompt: string) => string> = {
  "portfolio-description": (prompt) =>
    `Polished portfolio draft: ${prompt.trim()} This work can be presented with clear scope, tools used, business outcome, and mentor verification.`,
  "report-summary": (prompt) =>
    `Weekly summary: The student made measurable progress, completed assigned work, noted blockers, and set a practical next-week goal. Source notes: ${prompt.slice(0, 180)}`,
  "task-helper": (prompt) =>
    `Guidance: Break the task into small steps, confirm the expected output, create a first draft, test it, and share questions with your mentor. Question: ${prompt.slice(0, 180)}`,
  "project-breakdown": (prompt) =>
    `Suggested task breakdown: 1. Collect requirements. 2. Create wireframe/content plan. 3. Build first deliverable. 4. Review with mentor. 5. Apply corrections. 6. Prepare client handoff. Requirement: ${prompt.slice(0, 180)}`
};

const systemPrompts: Record<AiFeature, string> = {
  "portfolio-description":
    "Rewrite rough student work into a concise professional portfolio description. Do not exaggerate, do not claim approval.",
  "report-summary":
    "Summarize a weekly student or mentor report for admin review. Keep it short, practical, and neutral.",
  "task-helper":
    "Give student-safe guidance for completing a task. Do not do the full task for them and do not mark anything approved.",
  "project-breakdown":
    "Break a client requirement into small mentor-reviewable student tasks with safe scope and deliverables."
};

async function callOpenAi(feature: AiFeature, prompt: string) {
  if (!env.OPENAI_API_KEY) {
    return null;
  }

  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    signal: AbortSignal.timeout(15_000),
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${env.OPENAI_API_KEY}`
    },
    body: JSON.stringify({
      model: "gpt-4o-mini",
      messages: [
        { role: "system", content: systemPrompts[feature] },
        { role: "user", content: prompt }
      ],
      temperature: 0.4
    })
  });

  if (!response.ok) {
    throw new Error(`OpenAI request failed with ${response.status}`);
  }

  const json = (await response.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };

  return json.choices?.[0]?.message?.content?.trim() || null;
}

async function callGemini(feature: AiFeature, prompt: string) {
  if (!env.GEMINI_API_KEY) {
    return null;
  }

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${env.GEMINI_API_KEY}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [
          {
            parts: [{ text: `${systemPrompts[feature]}\n\nInput:\n${prompt}` }]
          }
        ]
      })
    }
  );

  if (!response.ok) {
    throw new Error(`Gemini request failed with ${response.status}`);
  }

  const json = (await response.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };

  return json.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || null;
}

export async function runAiFeature(feature: AiFeature, prompt: string, userId?: string) {
  let provider = "mock";
  let usedMock = true;
  let response = mockResponses[feature](prompt);

  try {
    if (env.AI_PROVIDER === "gemini" || env.AI_PROVIDER === "openai") {
      const output = await (env.AI_PROVIDER === "gemini" ? callGemini : callOpenAi)(feature, prompt);
      if (output) {
        response = output;
        provider = env.AI_PROVIDER;
        usedMock = false;
      }
    }
  } catch (error) {
    provider = `${provider}:fallback`;
    usedMock = true;
    response = `${mockResponses[feature](prompt)}\n\nAI provider was unavailable, so Crewlio returned a safe mock response.`;
  }

  await prisma.aIRequestLog.create({
    data: {
      userId,
      feature,
      prompt,
      response,
      provider,
      usedMock
    }
  });

  return {
    provider,
    usedMock,
    output: response,
    editable: true
  };
}
