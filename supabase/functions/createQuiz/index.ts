import { serve } from "https://deno.land/std@0.177.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { GoogleGenerativeAI } from "https://esm.sh/@google/generative-ai";

// Define the expected structure of the request body
interface TopicRequest {
  topic_id: string;
  numQuestions: number;
  difficulty: string;
}

interface RequestBody {
  subject_id: string;
  title: string;
  topics: TopicRequest[];
}

// Define the structure of the JSON we expect from Gemini
interface GeminiQuestion {
  question_text: string;
  options: string[];
  correct_answer: string;
}

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    // 1. Get environment variables and new request body
    const { subject_id, title, topics }: RequestBody = await req.json();
    const GEMINI_API_KEY = Deno.env.get("GEMINI_API_KEY");
    const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
    const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPA_SERVICE_ROLE_KEY"); // Use Service Key for admin tasks

    if (!GEMINI_API_KEY) throw new Error("GEMINI_API_KEY not set");
    if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
      throw new Error("Supabase env vars not set");
    }

    // 2. Initialize clients
    // Use Service Role Key to bypass RLS for inserting questions/quizzes
    const supabaseAdmin = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

    // Get user from the request's auth header
    const supabaseUserClient = createClient(
      SUPABASE_URL,
      Deno.env.get("SUPABASE_ANON_KEY") ?? "",
      {
        global: {
          headers: { Authorization: req.headers.get("Authorization")! },
        },
      }
    );
    const {
      data: { user },
    } = await supabaseUserClient.auth.getUser();
    if (!user) throw new Error("User not authenticated.");

    const genAI = new GoogleGenerativeAI(GEMINI_API_KEY);
    const model = genAI.getGenerativeModel({
      model: "gemini-1.5-flash",
      generationConfig: { response_mime_type: "application/json" },
    });

    const allNewQuestions = []; // To store questions from all topics

    // 3. Loop over each topic and generate questions
    for (const item of topics) {
      if (item.numQuestions <= 0) continue;

      const { topic_id, numQuestions, difficulty } = item;

      // Get topic name for a better prompt
      const { data: topicData, error: topicErr } = await supabaseAdmin
        .from("topics")
        .select("name, subjects(name)")
        .eq("id", topic_id)
        .single();
      if (topicErr)
        throw new Error(`Could not find topic: ${topicErr.message}`);

      const prompt = `
        Generate ${numQuestions} quiz questions.
        Subject: ${topicData.subjects.name}
        Topic: ${topicData.name}
        Difficulty: ${difficulty}
        
        The JSON output must be an array of objects following this schema:
        [
          {
            "question_text": "A clear and concise question",
            "options": ["Option A", "Option B", "Option C", "Option D"],
            "correct_answer": "The text of the correct option"
          }
        ]
      `;

      const result = await model.generateContent(prompt);
      const response = await result.response;
      const generatedQuestions: GeminiQuestion[] = JSON.parse(response.text());

      // Prepare questions for insertion
      const questionsToInsert = generatedQuestions.map((q) => ({
        question_text: q.question_text,
        options: JSON.stringify(q.options), // Store options as JSON string
        correct_answer: q.correct_answer,
        topic_id: topic_id,
        created_by: user.id,
      }));

      allNewQuestions.push(...questionsToInsert);
    }

    if (allNewQuestions.length === 0) {
      throw new Error("No questions were generated.");
    }

    // 4. Batch-insert all new questions
    const { data: newQuestions, error: insertErr } = await supabaseAdmin
      .from("questions")
      .insert(allNewQuestions)
      .select("id");

    if (insertErr)
      throw new Error(`Failed to insert questions: ${insertErr.message}`);

    // 5. Create the new quiz
    const { data: newQuiz, error: quizErr } = await supabaseAdmin
      .from("quizzes")
      .insert({
        subject_id: subject_id,
        title: title,
        created_by: user.id,
        difficulty: "mixed", // Or get from request
      })
      .select("id")
      .single();

    if (quizErr) throw new Error(`Failed to create quiz: ${quizErr.message}`);

    // 6. Link questions to the quiz in 'quiz_questions'
    const linksToInsert = newQuestions.map((q) => ({
      quiz_id: newQuiz.id,
      question_id: q.id,
    }));

    const { error: linksErr } = await supabaseAdmin
      .from("quiz_questions")
      .insert(linksToInsert);

    if (linksErr)
      throw new Error(`Failed to link quiz to questions: ${linksErr.message}`);

    // 7. Return success
    return new Response(
      JSON.stringify({
        quizId: newQuiz.id,
        message: `Quiz created with ${newQuestions.length} questions.`,
      }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      }
    );
  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 400,
    });
  }
});
