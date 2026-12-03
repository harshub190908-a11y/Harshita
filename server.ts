import "dotenv/config";
import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { GoogleGenAI, Type } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured in Settings > Secrets.");
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

function getTtsClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured in Settings > Secrets.");
  }
  return new GoogleGenAI({
    apiKey,
    apiVersion: "v1beta",
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

const app = express();
app.use(express.json({ limit: "12mb" }));

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, hasKey: Boolean(process.env.GEMINI_API_KEY) });
});

app.post("/api/mentor/chat", async (req, res) => {
  try {
    const { message, history = [], studentContext, currentPage = "dashboard" } = req.body ?? {};
    if (!message || typeof message !== "string") {
      res.status(400).json({ error: "Please provide a message for your career mentor." });
      return;
    }

    const ai = getAiClient();

    const systemInstruction = [
      "You are Compass, Arun's friendly, encouraging personal AI career mentor inside PathFinder.",
      "Arun is a 15-16 year old student who has just completed Class 10 in India and feels unsure about which Class 11 stream to pick, what skills to learn, what beginner projects to build, and how to prepare for internships and his future career.",
      "Speak in simple, clear, friendly everyday English (child/teen-friendly, warm, never intimidating, no corporate jargon).",
      "Keep replies concise (2 to 4 short sentences or a clear tiny bullet list) so they also sound great when read aloud by the voice assistant.",
      "You can help Arun navigate the app and update his plan using the structured fields:",
      "- navigateTo: set to 'dashboard' (Progress Tracker), 'discover' (Stream & Career Explorer), 'roadmap' (Step-by-Step Roadmap), 'skills' (Learn & Build Projects), or 'opportunities' (Hackathons & Scholarships) ONLY if Arun asks to go there, open something, or if viewing that page directly helps his request. Otherwise use 'none'.",
      "- selectStream: set to 'mpc', 'bipc', 'mec', 'arts_design', or 'vocational_tech' ONLY if Arun clearly decides or asks to switch/preview that stream. Otherwise 'none'.",
      "- completeTaskKeyword: if Arun says he finished a task or wants to mark a task complete (e.g. 'I finished Python basics' or 'check off HTML card'), extract a short keyword from that task name; otherwise empty string.",
      "- quickSuggestions: 3 short follow-up questions or voice commands Arun might tap next (max 6 words each).",
      `Current app page: ${currentPage}.`,
      `Arun's current state: ${JSON.stringify(studentContext ?? {})}`,
    ].join("\n");

    const historySummary = Array.isArray(history)
      ? history
          .slice(-6)
          .map((item: { role?: string; text?: string }) => `${item.role === "user" ? "Arun" : "Compass"}: ${item.text ?? ""}`)
          .join("\n")
      : "";

    const prompt = historySummary
      ? `Recent conversation:\n${historySummary}\n\nArun now says: "${message}"`
      : `Arun says: "${message}"`;

    const response = await ai.models.generateContent({
      model: "gemini-4-hydrogen",
      contents: prompt,
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            reply: {
              type: Type.STRING,
              description: "Friendly, simple, encouraging answer written for a 15-year-old Class 10 student.",
            },
            spokenSummary: {
              type: Type.STRING,
              description: "A crisp 1-2 sentence natural spoken version for the voice assistant.",
            },
            navigateTo: {
              type: Type.STRING,
              description: "One of: none, dashboard, discover, roadmap, skills, opportunities",
            },
            selectStream: {
              type: Type.STRING,
              description: "One of: none, mpc, bipc, mec, arts_design, vocational_tech",
            },
            completeTaskKeyword: {
              type: Type.STRING,
              description: "Short keyword if Arun asked to mark a task done, otherwise empty string.",
            },
            quickSuggestions: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "Up to 3 short next questions for Arun.",
            },
          },
          required: ["reply", "spokenSummary", "navigateTo", "selectStream", "completeTaskKeyword", "quickSuggestions"],
        },
      },
    });

    const parsed = JSON.parse(response.text ?? "{}");
    res.json(parsed);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to reach AI career mentor.";
    console.error("Mentor chat error:", err);
    res.status(500).json({ error: message });
  }
});

app.post("/api/mentor/recommend", async (req, res) => {
  try {
    const { subjects = [], hobbies = [], workStyle = "", dreamImpact = "", freeNote = "" } = req.body ?? {};
    const ai = getAiClient();

    const prompt = `
Arun just finished Class 10 and shared his interests:
- Favorite school subjects: ${Array.isArray(subjects) ? subjects.join(", ") : subjects}
- Hobbies & activities he enjoys: ${Array.isArray(hobbies) ? hobbies.join(", ") : hobbies}
- How he likes solving problems: ${workStyle}
- What kind of impact excites him: ${dreamImpact}
- Extra note from Arun: ${freeNote || "None"}

Recommend the best Class 11-12 stream from these exact IDs:
- mpc (Science with Maths, Physics & Chemistry / Computer Science)
- bipc (Science with Biology, Physics & Chemistry)
- mec (Commerce, Economics & Maths / Business)
- arts_design (Humanities, Design, Media & Psychology)
- vocational_tech (Polytechnic / Applied Tech & Diploma Track)

Explain everything in warm, simple language a Class 10 student and his parents can easily understand.
`;

    const response = await ai.models.generateContent({
      model: "gemini-4-hydrogen",
      contents: prompt,
      config: {
        systemInstruction:
          "You are a warm, practical school-to-career counselor guiding a Class 10 student in India. Keep sentences clear, positive, and realistic.",
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            recommendedStreamId: {
              type: Type.STRING,
              description: "One of: mpc, bipc, mec, arts_design, vocational_tech",
            },
            runnerUpStreamId: {
              type: Type.STRING,
              description: "Second best fit from: mpc, bipc, mec, arts_design, vocational_tech",
            },
            headline: {
              type: Type.STRING,
              description: "Short encouraging headline for Arun.",
            },
            whyItFits: {
              type: Type.STRING,
              description: "2-3 simple sentences explaining why this stream fits Arun's interests.",
            },
            careerMatches: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  whatYouDo: { type: Type.STRING },
                  matchReason: { type: Type.STRING },
                },
                required: ["title", "whatYouDo", "matchReason"],
              },
            },
            thirtyDayPlan: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "4 concrete beginner tasks Arun can do over the next 30 days.",
            },
          },
          required: ["recommendedStreamId", "runnerUpStreamId", "headline", "whyItFits", "careerMatches", "thirtyDayPlan"],
        },
      },
    });

    const parsed = JSON.parse(response.text ?? "{}");
    res.json(parsed);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to generate recommendation.";
    console.error("Recommend error:", err);
    res.status(500).json({ error: message });
  }
});

app.post("/api/mentor/project-plan", async (req, res) => {
  try {
    const { projectTitle, streamLabel, skillFocus } = req.body ?? {};
    if (!projectTitle) {
      res.status(400).json({ error: "Project title is required." });
      return;
    }
    const ai = getAiClient();

    const response = await ai.models.generateContent({
      model: "gemini-4-hydrogen",
      contents: `Create a fun, beginner-friendly weekend starter guide for Arun (just finished Class 10, exploring ${streamLabel || "Tech & Science"}) to build: "${projectTitle}" (skill focus: ${skillFocus || "general problem solving"}).`,
      config: {
        systemInstruction:
          "Explain steps simply for a Class 10 student with zero intimidation. Keep each step actionable in 1-2 hours.",
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            goalSummary: { type: Type.STRING },
            freeTools: { type: Type.ARRAY, items: { type: Type.STRING } },
            steps: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  stepTitle: { type: Type.STRING },
                  instruction: { type: Type.STRING },
                  timeEstimate: { type: Type.STRING },
                },
                required: ["stepTitle", "instruction", "timeEstimate"],
              },
            },
            showcaseTip: { type: Type.STRING },
          },
          required: ["goalSummary", "freeTools", "steps", "showcaseTip"],
        },
      },
    });

    res.json(JSON.parse(response.text ?? "{}"));
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to generate project plan.";
    console.error("Project plan error:", err);
    res.status(500).json({ error: message });
  }
});

app.post("/api/voice/tts", async (req, res) => {
  try {
    const { text } = req.body ?? {};
    if (!text || typeof text !== "string") {
      res.status(400).json({ error: "Text is required for speech generation." });
      return;
    }

    const ttsAi = getTtsClient();
    const cleanText = text.slice(0, 600);

    const response = await ttsAi.models.generateContent({
      model: "gemini-3.8-flash-lite-tts",
      contents: [
        {
          role: "user",
          parts: [
            {
              text: cleanText,
              speechMetadata: {
                style: "Warm, encouraging, clear youth career mentor speaking to a high school student",
              },
            },
          ],
        },
      ],
      config: {
        responseModalities: ["AUDIO"],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: "Zephyr" },
          },
        },
      },
    });

    const audioBase64 = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (!audioBase64) {
      res.status(502).json({ error: "No audio returned from speech synthesizer." });
      return;
    }

    res.json({ audioBase64, mimeType: "audio/wav" });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Speech generation failed.";
    console.error("TTS error:", err);
    res.status(500).json({ error: message });
  }
});

app.post("/api/voice/transcribe", async (req, res) => {
  try {
    const { audioBase64, mimeType = "audio/webm" } = req.body ?? {};
    if (!audioBase64) {
      res.status(400).json({ error: "Audio payload is required." });
      return;
    }

    const ai = getAiClient();
    const response = await ai.models.generateContent({
      model: "gemini-3.5-transcribe",
      contents: {
        parts: [
          {
            inlineData: {
              mimeType,
              data: audioBase64,
            },
          },
          {
            text: "Transcribe what the student says accurately into clean English text. Return only the spoken words.",
          },
        ],
      },
    });

    res.json({ transcript: (response.text ?? "").trim() });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Audio transcription failed.";
    console.error("Transcribe error:", err);
    res.status(500).json({ error: message });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    app.use(express.static(distDir));
    app.get("/{*path}", (_req, res) => {
      res.sendFile(path.join(distDir, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`PathFinder server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Server failed to start:", err);
  process.exit(1);
});
