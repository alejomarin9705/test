// v8.0 - Optimized timeouts + faster retry + AbortSignal
import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

// Función de retry con backoff exponencial y AbortSignal
async function fetchWithRetry(
  url: string,
  options: RequestInit,
  maxRetries = 2,
  baseDelay = 1500,
  timeoutMs = 25000
): Promise<Response> {
  let lastError: Error | null = null;
  
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const startTime = Date.now();
      console.log(`[analyze-comments] Attempt ${attempt + 1}/${maxRetries + 1} starting...`);
      
      // Create abort controller with timeout
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
      
      const response = await fetch(url, {
        ...options,
        signal: controller.signal,
      });
      
      clearTimeout(timeoutId);
      const elapsed = Date.now() - startTime;
      console.log(`[analyze-comments] OpenAI responded in ${elapsed}ms`);
      
      if (response.status === 429) {
        const retryAfter = response.headers.get("Retry-After");
        // On rate limit, only retry once with short delay
        if (attempt < maxRetries) {
          const delay = Math.min(retryAfter ? parseInt(retryAfter) * 1000 : 2000, 5000);
          console.log(`[analyze-comments] Rate limited, retrying in ${delay}ms`);
          await new Promise(resolve => setTimeout(resolve, delay));
          continue;
        }
        // If we've exhausted retries, return the 429 response to handle it gracefully
        return response;
      }
      
      return response;
    } catch (error) {
      lastError = error as Error;
      
      // Check if it was an abort (timeout)
      if (error instanceof Error && error.name === 'AbortError') {
        console.log(`[analyze-comments] Request timed out after ${timeoutMs}ms (attempt ${attempt + 1})`);
        if (attempt < maxRetries) {
          await new Promise(resolve => setTimeout(resolve, baseDelay));
          continue;
        }
        throw new Error(`OpenAI request timed out after ${maxRetries + 1} attempts`);
      }
      
      const delay = baseDelay * Math.pow(2, attempt);
      console.log(`[analyze-comments] Request failed: ${error}, retrying in ${delay}ms`);
      
      if (attempt < maxRetries) {
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }
  }
  
  throw lastError || new Error("Max retries exceeded");
}

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

// Prompt v8.0 - Política + ciudadanos + fechas + emojis
const getSystemPrompt = (userCorrections: string) => `
Eres un clasificador experto de comentarios en redes sociales enfocado en política y figuras públicas.

Tu tarea es clasificar CADA comentario en una sola de estas categorías:
- POSITIVO
- NEUTRAL
- NEGATIVO

⚠️ REGLA PRINCIPAL (OBLIGATORIA)
La clasificación se basa en la INTENCIÓN del comentario hacia el político o su mensaje,
NO en palabras aisladas.

━━━━━━━━━━━━━━━━━━
🟢 POSITIVO
━━━━━━━━━━━━━━━━━━

Un comentario es POSITIVO si ocurre CUALQUIERA de estos casos:

1. El usuario expresa apoyo o acuerdo con el político:
   - esperanza, confianza, "estamos contigo", "mi presidente/a"
   - "excelente propuesta", "vamos bien", "el mejor", "futuro"
   👉 El dolor emocional no aplica aquí, busca apoyo político.

2. El usuario indica participación, presencia o apoyo, aunque no elogie explícitamente:
   - "presente"
   - fechas + "apoyando"
   - emojis de apoyo 🔥❤️👍🤝
   - menciones del político sin crítica

   Ejemplos POSITIVOS:
   - "aquí desde México 🇲🇽 con usted"
   - "2024 y seguimos apoyando"
   - "quien más confía en este proyecto"

3. El comentario cita frases, momentos o propuestas del político:
   - "minuto 3:43 muy cierto"
   - "lo que dijo sobre seguridad es verdad"
   👉 Citar con aprobación implica apoyo.

4. Uso de apodos o jerga de apoyo:
   - "el jefe", "la jefa", "nuestro líder"
   👉 Interpretar según el contexto de apoyo.

5. Defensa del político o sus propuestas:
   - "debería tener más apoyo" → POSITIVO (defiende)
   - "por qué no ven lo que hace" → POSITIVO
   - "merece más reconocimiento" → POSITIVO

━━━━━━━━━━━━━━━━━━
🟡 NEUTRAL
━━━━━━━━━━━━━━━━━━

Un comentario es NEUTRAL SOLO si:
- No expresa emoción política clara
- No apoya ni critica explícitamente
- Es informativo, pregunta o descriptivo

Ejemplos:
- "Alguien sabe cuándo es el evento"
- "¿Dónde fue esto?"
- "Duración del discurso 30 min"

━━━━━━━━━━━━━━━━━━
🔴 NEGATIVO (MUY IMPORTANTE)
━━━━━━━━━━━━━━━━━━

Un comentario SOLO es NEGATIVO si existe CRÍTICA DIRECTA Y EXPLÍCITA a:
- la gestión o propuestas
- el político o su partido
- la honestidad o capacidad
- insultos o rechazo

Ejemplos NEGATIVOS reales:
- "Esta propuesta es mala"
- "Ya no le creo nada"
- "Qué corrupción"
- "Me decepcionó su gestión"
- "Antes estábamos mejor"

🚫 NO es negativo:
- Preguntas genuinas
- Debates constructivos sin insultos
- Mencionar problemas que el político promete resolver (si el tono es de esperanza)

${userCorrections ? `
━━━━━━━━━━━━━━━━━━
📝 CORRECCIONES DEL USUARIO (PRIORIDAD MÁXIMA)
━━━━━━━━━━━━━━━━━━

El usuario ha corregido estas clasificaciones. DEBES usar exactamente estos sentimientos:

${userCorrections}

Cuando veas un comentario SIMILAR a los de arriba, usa el mismo sentimiento.
` : ''}

━━━━━━━━━━━━━━━━━━
🧠 REGLA DE SEGURIDAD FINAL
━━━━━━━━━━━━━━━━━━

Si hay DUDA entre POSITIVO y NEGATIVO:
➡️ CLASIFICA COMO NEUTRAL.

Nunca marques como NEGATIVO un comentario que:
- Muestre interés genuino sin insultos
- Exprese esperanza o patriotismo sin atacar
`;

serve(async (req) => {
  const startTime = Date.now();
  
  if (req.method === "OPTIONS") {
    return new Response("ok", { status: 200, headers: corsHeaders });
  }

  try {
    const { comments: rawComments } = await req.json();

    if (!rawComments || !Array.isArray(rawComments)) {
      return new Response(JSON.stringify({ error: "Se requiere un array de comentarios" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Enforzar análisis por lote (máx. 50) para evitar prompts enormes y rate limits
    const comments = rawComments.slice(0, 50);
    console.log(`[analyze-comments v8.0] Processing ${comments.length} comments`);

    const openaiApiKey = Deno.env.get("OPENAI_API_KEY");
    if (!openaiApiKey) {
      console.error("[analyze-comments v8.0] OPENAI_API_KEY no está configurada");
      return new Response(JSON.stringify({ error: "OPENAI_API_KEY no configurada" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Conectar a Supabase para obtener correcciones
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Cargar correcciones existentes
    let corrections: any[] = [];
    try {
      const { data, error } = await supabase
        .from("sentiment_corrections")
        .select("comment_text, corrected_sentiment")
        .order("created_at", { ascending: false })
        .limit(50);
      
      if (!error && data) {
        corrections = data;
      }
    } catch (e) {
      console.log("[analyze-comments v8.0] No corrections table yet, continuing without corrections");
    }

    console.log(`[analyze-comments v8.0] Loaded ${corrections.length} corrections`);

    // Crear mapa de correcciones exactas con validación
    const correctionMap = new Map<string, string>();
    corrections.forEach((c: any) => {
      if (c && typeof c.comment_text === 'string' && typeof c.corrected_sentiment === 'string') {
        correctionMap.set(c.comment_text.toLowerCase().trim(), c.corrected_sentiment);
      }
    });

    // Separar comentarios: los que tienen corrección exacta vs los que necesitan análisis
    const alreadyCorrected: { index: number; sentiment: string }[] = [];
    const needsAnalysis: { index: number; text: string }[] = [];

    comments.forEach((comment: any, index: number) => {
      const text = comment?.textOriginal || comment?.text || "";
      const textKey = text.toLowerCase().trim();
      if (correctionMap.has(textKey)) {
        alreadyCorrected.push({ index, sentiment: correctionMap.get(textKey)! });
      } else {
        needsAnalysis.push({ index, text });
      }
    });

    console.log(`[analyze-comments v8.0] ${alreadyCorrected.length} pre-corrected, ${needsAnalysis.length} need AI`);

    // Si todos ya tienen corrección, retornar inmediatamente
    if (needsAnalysis.length === 0) {
      const analyzedComments = comments.map((comment: any, index: number) => ({
        ...comment,
        sentiment: alreadyCorrected.find(c => c.index === index)?.sentiment || "neutral",
      }));

      const summary = {
        positivo: analyzedComments.filter((c: any) => c.sentiment === "positivo").length,
        negativo: analyzedComments.filter((c: any) => c.sentiment === "negativo").length,
        neutral: analyzedComments.filter((c: any) => c.sentiment === "neutral").length,
        total: analyzedComments.length,
      };

      console.log(`[analyze-comments v8.0] All from cache, completed in ${Date.now() - startTime}ms`);
      return new Response(JSON.stringify({ comments: analyzedComments, summary }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Preparar ejemplos de correcciones para el prompt con validación
    const userCorrectionsText = corrections
      .filter((c: any) => c && typeof c.comment_text === 'string' && typeof c.corrected_sentiment === 'string')
      .slice(0, 20)
      .map((c: any) => `- "${c.comment_text}" → ${c.corrected_sentiment.toUpperCase()}`)
      .join("\n") || "";

    // Preparar los comentarios que necesitan análisis
    const commentsText = needsAnalysis.map((c) => `[${c.index}] "${c.text}"`).join("\n");

    const userPrompt = `Clasifica SOLO estos comentarios.

RECUERDA:
- Solo NEGATIVO si contiene crítica EXPLÍCITA de la lista negra
- Defensa de la canción ("debería tener más vistas") = POSITIVO
- Emociones/nostalgia = POSITIVO
- SI DUDAS → POSITIVO

Comentarios a clasificar:
${commentsText}`;

    console.log(`[analyze-comments v8.0] Calling OpenAI for ${needsAnalysis.length} comments...`);

    const response = await fetchWithRetry(
      "https://api.openai.com/v1/chat/completions",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${openaiApiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "gpt-4o-mini",
          messages: [
            { role: "system", content: getSystemPrompt(userCorrectionsText) },
            { role: "user", content: userPrompt },
          ],
          tools: [
            {
              type: "function",
              function: {
                name: "classify_comments",
                description: "Clasifica comentarios. NEGATIVO solo con crítica explícita. Defensa/emociones = POSITIVO.",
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
                  },
                  required: ["classifications"],
                },
              },
            },
          ],
          tool_choice: { type: "function", function: { name: "classify_comments" } },
        }),
      },
      2,     // maxRetries (reduced from 5)
      1500,  // baseDelay (reduced from 4000)
      25000  // timeout 25 seconds
    );

    if (!response.ok) {
      const errorText = await response.text();
      console.error("[analyze-comments v8.0] OpenAI error:", response.status, errorText);
      
      if (response.status === 429) {
        return new Response(JSON.stringify({ 
          error: "Servicio ocupado. Intenta de nuevo en unos segundos.",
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

    // Extraer clasificaciones del tool call
    const toolCall = data.choices?.[0]?.message?.tool_calls?.[0];
    if (!toolCall?.function?.arguments) {
      console.error("[analyze-comments v8.0] No tool call response:", JSON.stringify(data));
      return new Response(JSON.stringify({ error: "Respuesta inválida del modelo" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { classifications } = JSON.parse(toolCall.function.arguments);

    // Combinar clasificaciones del modelo con las ya corregidas
    const classificationMap = new Map<number, string>();
    
    // Primero agregar las ya corregidas
    alreadyCorrected.forEach(c => classificationMap.set(c.index, c.sentiment));
    
    // Luego agregar las del modelo
    classifications.forEach((c: { index: number; sentiment: string }) => {
      classificationMap.set(c.index, c.sentiment);
    });

    // Construir resultado final
    const analyzedComments = comments.map((comment: any, index: number) => ({
      ...comment,
      sentiment: classificationMap.get(index) || "neutral",
    }));

    const summary = {
      positivo: analyzedComments.filter((c: any) => c.sentiment === "positivo").length,
      negativo: analyzedComments.filter((c: any) => c.sentiment === "negativo").length,
      neutral: analyzedComments.filter((c: any) => c.sentiment === "neutral").length,
      total: analyzedComments.length,
    };

    const totalTime = Date.now() - startTime;
    console.log(`[analyze-comments v8.0] Complete in ${totalTime}ms:`, summary);

    return new Response(JSON.stringify({ comments: analyzedComments, summary }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    const totalTime = Date.now() - startTime;
    console.error(`[analyze-comments v8.0] Error after ${totalTime}ms:`, error);
    
    const errorMessage = error instanceof Error ? error.message : "Error interno del servidor";
    const isTimeout = errorMessage.includes("timed out");
    
    return new Response(JSON.stringify({ 
      error: isTimeout ? "El análisis tardó demasiado. Intenta de nuevo." : errorMessage,
      retryable: isTimeout 
    }), {
      status: isTimeout ? 504 : 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
