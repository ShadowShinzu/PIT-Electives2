import { serve } from "https://deno.land/std@0.216.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
const supabaseServiceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
const openAiKey = Deno.env.get("OPENAI_API_KEY") ?? "";

const supabase = createClient(supabaseUrl, supabaseServiceRoleKey);

const buildChatPrompt = (text: string) => {
  return [
    {
      role: "system",
      content:
        "You are BrewScape AI, a friendly assistant for recommending coffee shops, analyzing review sentiment, and helping users choose the right cafe for their needs.",
    },
    {
      role: "user",
      content: text,
    },
  ];
};

const analyzeSentiment = async (text: string) => {
  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${openAiKey}`,
    },
    body: JSON.stringify({
      model: "gpt-3.5-turbo",
      messages: [
        {
          role: "system",
          content:
            "Classify the sentiment of the user review. Return only one word: Positive, Neutral, or Negative.",
        },
        {
          role: "user",
          content: `Review: ${text}`,
        },
      ],
      max_tokens: 32,
      temperature: 0.2,
    }),
  });

  const data = await response.json();
  return data?.choices?.[0]?.message?.content?.trim() ?? "Neutral";
};

const askOpenAI = async (messages: Array<{ role: string; content: string }>) => {
  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${openAiKey}`,
    },
    body: JSON.stringify({
      model: "gpt-3.5-turbo",
      messages,
      max_tokens: 250,
      temperature: 0.8,
    }),
  });

  const data = await response.json();
  return data?.choices?.[0]?.message?.content?.trim() ?? "I'm having trouble answering right now.";
};

serve(async (req) => {
  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed." }), {
      status: 405,
      headers: { "Content-Type": "application/json" },
    });
  }

  if (!openAiKey) {
    return new Response(JSON.stringify({ error: "Missing OPENAI_API_KEY." }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }

  const body = await req.json();
  const { type, text, history, userId } = body;

  if (type === "sentiment") {
    const sentiment = await analyzeSentiment(text);
    return new Response(JSON.stringify({ sentiment }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  }

  if (type === "chat") {
    const promptMessages = [
      {
        role: "system",
        content:
          "You are BrewScape AI, an assistant that helps users find the best coffee shops, answer questions about cafes, and suggest study/work/relax spaces.",
      },
      ...(history ?? []),
      { role: "user", content: text },
    ];

    const answer = await askOpenAI(promptMessages);

    if (userId) {
      await supabase.from("conversations").insert([
        { user_id: userId, role: "user", message: text },
        { user_id: userId, role: "assistant", message: answer },
      ]);
    }

    return new Response(JSON.stringify({ answer }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  }

  return new Response(JSON.stringify({ error: "Invalid request type." }), {
    status: 400,
    headers: { "Content-Type": "application/json" },
  });
});
