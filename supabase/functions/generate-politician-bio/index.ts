import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const openAIApiKey = Deno.env.get('OPENAI_API_KEY');

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { politicianName } = await req.json();

    if (!politicianName) {
      return new Response(
        JSON.stringify({ error: 'Politician name is required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log(`Generating biography for politician: ${politicianName}`);

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${openAIApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        messages: [
          { 
            role: 'system', 
            content: `Eres un experto en política y figuras públicas. Genera biografías cortas y profesionales para políticos.
            
Instrucciones:
- Escribe en español
- Máximo 3-4 oraciones
- Incluye: cargo actual o relevante, partido/movimiento (si es conocido), y enfoque principal
- Si no conoces al político, genera una biografía genérica pero profesional basada en el nombre
- Sé conciso pero informativo
- No uses comillas ni caracteres especiales innecesarios`
          },
          { 
            role: 'user', 
            content: `Genera una mini-biografía profesional para el político: "${politicianName}"`
          }
        ],
        max_tokens: 200,
        temperature: 0.7,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('OpenAI API error:', response.status, errorText);
      throw new Error(`OpenAI API error: ${response.status}`);
    }

    const data = await response.json();
    const biography = data.choices[0].message.content.trim();

    console.log(`Generated biography: ${biography}`);

    return new Response(
      JSON.stringify({ biography }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Error in generate-politician-bio function:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
