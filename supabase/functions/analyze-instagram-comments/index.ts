import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

// Prompt for Instagram comment classification
const systemPrompt = `
Eres un clasificador experto de comentarios de Instagram enfocado en música y artistas.

Tu tarea es clasificar CADA comentario en una sola de estas categorías:
- POSITIVO
- NEUTRAL
- NEGATIVO

⚠️ REGLA PRINCIPAL
La clasificación se basa en la INTENCIÓN del comentario hacia el contenido o el artista.

━━━━━━━━━━━━━━━━━━
🟢 POSITIVO
━━━━━━━━━━━━━━━━━━
- Emojis de apoyo: 🔥❤️😍👏💯🙌
- Elogios: "increíble", "te amo", "lo mejor", "crack"
- Emoción positiva: "me encanta", "hermoso", "genial"
- Apoyo al artista o su música
- Menciones de escuchar/seguir

━━━━━━━━━━━━━━━━━━
🟡 NEUTRAL
━━━━━━━━━━━━━━━━━━
- Preguntas sin opinión: "¿cuándo sale?"
- Menciones o tags a otros usuarios
- Comentarios informativos sin emoción
- Solo emojis neutros o texto sin sentimiento

━━━━━━━━━━━━━━━━━━
🔴 NEGATIVO
━━━━━━━━━━━━━━━━━━
- Crítica directa: "malo", "no me gusta", "decepcionante"
- Insultos o hate
- Quejas sobre el artista o contenido

🧠 REGLA DE SEGURIDAD
Si hay DUDA entre POSITIVO y NEGATIVO → CLASIFICA COMO POSITIVO.
`;

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { status: 200, headers: corsHeaders });
  }

  try {
    const { comments } = await req.json();

    if (!comments || !Array.isArray(comments)) {
      return new Response(JSON.stringify({ error: "Se requiere un array de comentarios" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const commentsToAnalyze = comments.slice(0, 50);
    console.log(`[analyze-instagram-comments] Processing ${commentsToAnalyze.length} comments`);

    const openaiApiKey = Deno.env.get("OPENAI_API_KEY");
    if (!openaiApiKey) {
      console.error("[analyze-instagram-comments] OPENAI_API_KEY not configured");
      return new Response(JSON.stringify({ error: "OPENAI_API_KEY no configurada" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Prepare comments text
    const commentsText = commentsToAnalyze
      .map((c, i) => `[${i}] "${c.text || ''}"`)
      .join("\n");

    const userPrompt = `Clasifica estos comentarios de Instagram:

${commentsText}

Además, identifica los 5 TEMAS o CONCEPTOS más relevantes que mencionan los fans.
NO extraigas palabras sueltas sin contexto (ej: "queda", "tik", "arca", "que", "muy").
SÍ extrae temas significativos como:
- Nombres de canciones o álbumes mencionados
- Artistas mencionados (colaboraciones, comparaciones)
- Emociones predominantes (amor, admiración, nostalgia)
- Peticiones de los fans (gira, nuevo disco, colaboración)
- Referencias a eventos o tendencias

Cada tema debe ser descriptivo (2-4 palabras) y tener sentido por sí solo.`;

    console.log("[analyze-instagram-comments] Calling OpenAI...");

    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${openaiApiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
        tools: [
          {
            type: "function",
            function: {
              name: "classify_instagram_comments",
              description: "Clasifica comentarios de Instagram y extrae palabras clave",
              parameters: {
                type: "object",
                properties: {
                  classifications: {
                    type: "array",
                    items: {
                      type: "object",
                      properties: {
                        index: { type: "number", description: "Índice del comentario" },
                        sentiment: {
                          type: "string",
                          enum: ["positivo", "negativo", "neutral"],
                        },
                      },
                      required: ["index", "sentiment"],
                    },
                  },
                  keywords: {
                    type: "array",
                    items: {
                      type: "object",
                      properties: {
                        word: { 
                          type: "string",
                          description: "Tema o concepto relevante (2-4 palabras descriptivas)"
                        },
                        count: { 
                          type: "number",
                          description: "Cantidad aproximada de comentarios que mencionan este tema"
                        },
                      },
                      required: ["word", "count"],
                    },
                    description: "Top 5 temas/conceptos más relevantes mencionados por los fans",
                  },
                },
                required: ["classifications", "keywords"],
              },
            },
          },
        ],
        tool_choice: { type: "function", function: { name: "classify_instagram_comments" } },
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("[analyze-instagram-comments] OpenAI error:", response.status, errorText);
      
      if (response.status === 429) {
        return new Response(JSON.stringify({ 
          error: "Servicio ocupado. Intenta de nuevo.",
          retryable: true 
        }), {
          status: 429,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      
      return new Response(JSON.stringify({ error: "Error al comunicarse con OpenAI" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const data = await response.json();
    const toolCall = data.choices?.[0]?.message?.tool_calls?.[0];
    
    if (!toolCall?.function?.arguments) {
      console.error("[analyze-instagram-comments] No tool call response");
      return new Response(JSON.stringify({ error: "Respuesta inválida del modelo" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { classifications, keywords } = JSON.parse(toolCall.function.arguments);

    // Build result
    const analyzedComments = commentsToAnalyze.map((comment, index) => ({
      ...comment,
      sentiment: classifications.find((c: any) => c.index === index)?.sentiment || "neutral",
    }));

    const summary = {
      positivo: analyzedComments.filter(c => c.sentiment === "positivo").length,
      negativo: analyzedComments.filter(c => c.sentiment === "negativo").length,
      neutral: analyzedComments.filter(c => c.sentiment === "neutral").length,
      total: analyzedComments.length,
    };

    console.log("[analyze-instagram-comments] Complete:", summary);

    return new Response(JSON.stringify({ 
      comments: analyzedComments, 
      summary,
      keywords: keywords || []
    }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("[analyze-instagram-comments] Error:", error);
    return new Response(JSON.stringify({ 
      error: error instanceof Error ? error.message : "Error interno" 
    }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});