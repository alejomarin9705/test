// v1.0 - Guardar correcciones de sentimiento del usuario
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { status: 200, headers: corsHeaders });
  }

  try {
    const { commentText, originalSentiment, correctedSentiment } = await req.json();

    if (!commentText || !originalSentiment || !correctedSentiment) {
      return new Response(
        JSON.stringify({ error: "Se requieren commentText, originalSentiment y correctedSentiment" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    console.log(`[save-correction] Guardando corrección: "${commentText.substring(0, 50)}..." ${originalSentiment} → ${correctedSentiment}`);

    // Verificar si ya existe una corrección para este comentario
    const { data: existing } = await supabase
      .from("sentiment_corrections")
      .select("id")
      .eq("comment_text", commentText)
      .single();

    if (existing) {
      // Actualizar corrección existente
      const { error } = await supabase
        .from("sentiment_corrections")
        .update({ corrected_sentiment: correctedSentiment })
        .eq("id", existing.id);

      if (error) {
        console.error("[save-correction] Error actualizando:", error);
        throw error;
      }
      console.log("[save-correction] Corrección actualizada");
    } else {
      // Insertar nueva corrección
      const { error } = await supabase.from("sentiment_corrections").insert({
        comment_text: commentText,
        original_sentiment: originalSentiment,
        corrected_sentiment: correctedSentiment,
      });

      if (error) {
        console.error("[save-correction] Error insertando:", error);
        throw error;
      }
      console.log("[save-correction] Nueva corrección guardada");
    }

    return new Response(
      JSON.stringify({ success: true }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("[save-correction] Error:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Error interno" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
