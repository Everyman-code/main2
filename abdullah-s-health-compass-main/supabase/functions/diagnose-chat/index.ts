// Edge function: AI diagnosis using Google Gemini API directly with user-provided GEMINI_API_KEY.
// Cheapest reliable Gemini model: gemini-2.0-flash (free tier friendly).
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const MODEL = "gemini-2.0-flash-lite";
const GEMINI_URL = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`;

type QA = { question: string; answer: string; type: "text" | "scale" | "yesno" };

const SYSTEM = `You are a careful but blunt medical reasoning assistant. You help users explore possible explanations for their symptoms. You are NOT a doctor and your output is not a medical diagnosis. Always be direct, plain-language, and concise. Do not sugar-coat. Do not refuse to give probability estimates — the user understands these are estimates, not a clinical diagnosis.`;

async function callGemini(apiKey: string, body: unknown, retries = 3) {
  try {
    const resp = await fetch(`${GEMINI_URL}?key=${apiKey}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });

    const text = await resp.text();

    if (!resp.ok) {
      if (resp.status === 429 && retries > 0) {
        await new Promise(r => setTimeout(r, 1000));
        return callGemini(apiKey, body, retries - 1);
      }
      throw new Error(`Gemini error (${resp.status})`);
    }

    const data = JSON.parse(text);
    return data?.candidates?.[0]?.content?.parts?.[0]?.text || "No response";

  } catch (err) {
    if (retries > 0) {
      await new Promise(r => setTimeout(r, 1000));
      return callGemini(apiKey, body, retries - 1);
    }
    throw err;
  }
}


function transcriptToText(symptoms: string, qa: QA[]) {
  let s = `User's initial symptoms description:\n"${symptoms}"\n`;
  if (qa.length) {
    s += `\nFollow-up Q&A:\n`;
    qa.forEach((x, i) => {
      s += `${i + 1}. Q: ${x.question}\n   A: ${x.answer}\n`;
    });
  }
  return s;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const apiKey = Deno.env.get("GEMINI_API_KEY");
    if (!apiKey) throw new Error("GEMINI_API_KEY is not configured");

    const { action, symptoms, transcript, minQ = 3, maxQ = 7 } = await req.json();

    if (typeof symptoms !== "string" || symptoms.length < 3 || symptoms.length > 4000) {
      return new Response(JSON.stringify({ error: "Invalid symptoms input" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    if (!Array.isArray(transcript)) {
      return new Response(JSON.stringify({ error: "Invalid transcript" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (action === "next_question") {
      const askedCount = transcript.length;
      const prompt = `${SYSTEM}

Your job: decide the SINGLE NEXT follow-up question (or stop) to better narrow down likely conditions.

Rules:
- Already asked: ${askedCount} question(s).
- Minimum total questions: ${minQ}. Maximum: ${maxQ}.
- If asked < ${minQ}: you MUST ask another question.
- If asked >= ${minQ} and you have enough information for a reasonable differential, set "done": true.
- If asked >= ${maxQ}: set "done": true.
- Each question must be ONE focused, plain-language clinical question.
- Choose the type that best fits:
  * "yesno" for binary clinical facts (fever? chronic conditions? medications?)
  * "scale" for severity/intensity on a 1-10 scale
  * "text" for open answers (when did it start? where exactly? what makes it worse?)
- Do not repeat anything already asked.

${transcriptToText(symptoms, transcript)}

Respond with STRICT JSON only, no prose, no markdown:
{"done": false, "question": "…", "type": "text" | "scale" | "yesno"}
or
{"done": true}`;

      const text = await callGemini(apiKey, {
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.4,
          responseMimeType: "application/json",
          maxOutputTokens: 200,
        },
      });

      let parsed: any;
      try { parsed = JSON.parse(text); } catch {
        const m = text.match(/\{[\s\S]*\}/);
        parsed = m ? JSON.parse(m[0]) : { done: true };
      }
      if (parsed.done) {
        return new Response(JSON.stringify({ done: true }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const out = {
        done: false,
        question: String(parsed.question || "").slice(0, 300),
        type: ["text", "scale", "yesno"].includes(parsed.type) ? parsed.type : "text",
      };
      return new Response(JSON.stringify(out), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (action === "diagnose") {
      const prompt = `${SYSTEM}

Based on the patient's description and follow-up answers below, produce the TOP 10 most likely conditions, ranked from most to least probable.

Hard requirements:
- Exactly 10 entries, ordered by probability (highest first).
- Probabilities are integers 0-100 representing the relative likelihood among these 10. The 10 numbers should sum to ~100 (within ±2). Be honest — if the top condition is dominant give it a high number; if it's truly ambiguous, distribute more evenly.
- "name" must be the medical condition's common name (English).
- "explanation" must be 1-2 sentences, blunt, plain-language, explaining WHY this condition is on the list given the symptoms. No hedging filler. Do not add disclaimers (the UI shows them).

${transcriptToText(symptoms, transcript)}

Respond with STRICT JSON only, no markdown, no prose:
{"conditions":[{"name":"…","probability":N,"explanation":"…"}, … exactly 10 items]}`;

      const text = await callGemini(apiKey, {
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.5,
          responseMimeType: "application/json",
          maxOutputTokens: 1500,
        },
      });

      let parsed: any;
      try { parsed = JSON.parse(text); } catch {
        const m = text.match(/\{[\s\S]*\}/);
        if (!m) throw new Error("Could not parse diagnosis JSON");
        parsed = JSON.parse(m[0]);
      }
      let conditions = Array.isArray(parsed.conditions) ? parsed.conditions : [];
      conditions = conditions
        .filter((c: any) => c && c.name)
        .slice(0, 10)
        .map((c: any) => ({
          name: String(c.name).slice(0, 200),
          probability: Math.max(0, Math.min(100, Number(c.probability) || 0)),
          explanation: String(c.explanation || "").slice(0, 600),
        }));
      if (conditions.length === 0) throw new Error("AI returned no conditions");

      return new Response(JSON.stringify({ conditions }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ error: "Unknown action" }), {
      status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e: any) {
    console.error("diagnose-chat error:", e);
    return new Response(JSON.stringify({ error: e?.message || "Server error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
