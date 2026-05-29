import { NextRequest, NextResponse } from "next/server";
import courses from "../../../src/lib/course.json";

const apiKey = process.env.GEMINI_API_KEY;
const MODEL_NAME = "gemini-2.5-flash";
const GEMINI_ENDPOINT = `https://generativelanguage.googleapis.com/v1/models/${MODEL_NAME}:generateContent`;

async function generateGeminiResponse(prompt: string) {
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is missing");
  }

  const response = await fetch(GEMINI_ENDPOINT, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": apiKey,
    },
    body: JSON.stringify({
      contents: [
        {
          role: "user",
          parts: [{ text: prompt }],
        },
      ],
      generationConfig: {
        temperature: 0.2,
        maxOutputTokens: 1024,
      },
    }),
  });

  const responseBody = await response.text();
  if (!response.ok) {
    throw new Error(
      `Gemini API error: ${response.status} ${response.statusText} - ${responseBody}`
    );
  }

  let json;
  try {
    json = JSON.parse(responseBody);
  } catch (parseError) {
    throw new Error(
      `Gemini API returned invalid JSON: ${parseError instanceof Error ? parseError.message : String(parseError)}`
    );
  }

  if (typeof json?.candidates?.[0]?.output === "string") {
    return json.candidates[0].output.trim();
  }

  if (typeof json?.output === "string") {
    return json.output.trim();
  }

  if (Array.isArray(json?.output) && typeof json.output[0]?.content === "string") {
    return json.output[0].content.trim();
  }

  const candidateContent = json?.candidates?.[0]?.content;
  if (candidateContent?.parts && Array.isArray(candidateContent.parts)) {
    return candidateContent.parts
      .map((part: any) => typeof part.text === "string" ? part.text : "")
      .join("")
      .trim();
  }

  throw new Error("Gemini returned an unexpected response format.");
}

export async function POST(req: NextRequest) {
  try {
    const { text } = await req.json();

    if (!text) {
      return NextResponse.json(
        { error: "No text provided" },
        { status: 400 }
      );
    }

    const prompt = `
You are a Job Description Analyzer.

Analyze the following job description and extract:

1. Job Title
2. Required Skills (array)
3. Experience Level (Fresher / Junior / Mid / Senior)
4. Key Responsibilities (max 5 items)
5. Nice To Have Skills (array)

Return ONLY valid JSON.

{
  "jobTitle": "",
  "requiredSkills": [],
  "experienceLevel": "",
  "responsibilities": [],
  "niceToHave": []
}

Job Description:
${text}
`;

    const rawText = (await generateGeminiResponse(prompt))
      .replace(/```json/g, "")
      .replace(/```/g, "")
      .trim();

    console.log("===== GEMINI RESPONSE =====");
    console.log(rawText);
    console.log("===========================");

    let parsed;

    try {
      parsed = JSON.parse(rawText);
    } catch (jsonError) {
      console.error("Invalid JSON returned by Gemini");

      return NextResponse.json(
        {
          error: "Gemini returned invalid JSON",
          rawResponse: rawText,
        },
        { status: 500 }
      );
    }

    const courseMap: Record<string, any[]> = {};

    if (Array.isArray(parsed.requiredSkills)) {
      parsed.requiredSkills.forEach((skill: string) => {
        const normalizedSkill = skill.toLowerCase();

        const matched = Object.entries(courses).find(([key]) => {
          const normalizedKey = key.toLowerCase();

          return (
            normalizedSkill.includes(normalizedKey) ||
            normalizedKey.includes(normalizedSkill)
          );
        });

        if (matched) {
          courseMap[skill] = matched[1] as any[];
        }
      });
    }

    return NextResponse.json({
      ...parsed,
      courseRecommendations: courseMap,
    });
  } catch (error) {
    console.error("===== ANALYZE API ERROR =====");
    console.error(error);
    console.error("============================");

    return NextResponse.json(
      {
        error: "Analysis failed",
        details:
          error instanceof Error
            ? error.message
            : String(error),
      },
      { status: 500 }
    );
  }
}