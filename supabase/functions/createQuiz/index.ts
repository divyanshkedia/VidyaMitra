import { serve } from "https://deno.land/std@0.177.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
serve(async (req)=>{
  try {
    const body = await req.json();
    const { subject_id, difficulty, numQuestions, created_by } = body;
    const GEMINI_API_KEY = Deno.env.get("GEMINI_API_KEY");
    const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
    const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPA_SERVICE_ROLE_KEY");
    if (!GEMINI_API_KEY) throw new Error("GEMINI_API_KEY not set");
    if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) throw new Error("Supabase env vars not set");
    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);
    const promptText = `Generate ${numQuestions} quiz questions for subject ${subject_id} at ${difficulty} difficulty. Include each question and multiple choice options if applicable.`;
    const geminiResponse = await fetch("https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent", {
      method: "POST",
      headers: {
        "x-goog-api-key": GEMINI_API_KEY,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              {
                text: promptText
              }
            ]
          }
        ]
      })
    });
    if (!geminiResponse.ok) {
      const errText = await geminiResponse.text();
      throw new Error(`Gemini API error: ${errText}`);
    }
    const quizData = await geminiResponse.json();
    const { data, error } = await supabase.from("quizzes").insert([
      {
        subject_id,
        title: `Quiz for ${subject_id}`,
        prompt: promptText,
        questions: quizData.candidates?.[0]?.content || [],
        created_by,
        published: true
      }
    ]);
    if (error) throw error;
    return new Response(JSON.stringify({
      success: true,
      quiz: quizData,
      inserted: data
    }), {
      status: 200
    });
  } catch (err) {
    console.error("Edge Function error:", err);
    return new Response(JSON.stringify({
      error: err.message
    }), {
      status: 500
    });
  }
});
