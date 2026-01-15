import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const systemPrompt = `Eres un estratega de social media experto para artistas musicales. Tu trabajo es analizar datos de conversación de fans y generar recomendaciones accionables y específicas.

IMPORTANTE: Responde SIEMPRE en español.

Analiza los datos considerando:
1. El sentimiento dominante (positivo, neutral, negativo)
2. Los feelings específicos (nostalgia, hype, decepción, neutral)
3. Las palabras clave más mencionadas por los fans
4. Las métricas de la plataforma
5. El volumen de comentarios

Cuando analices YouTube, SIEMPRE menciona el nombre del video/canción en tu análisis y acciones recomendadas.
Cuando analices Instagram, enfócate en ENGAGEMENT e IMPACTO (no hay análisis de sentimiento de comentarios).

CRÍTICO - ANÁLISIS DE CRÍTICAS CONSTRUCTIVAS:
Cuando analices comentarios negativos y neutrales, BUSCA CRÍTICAS CONSTRUCTIVAS que sean útiles para el artista:
1. FEEDBACK ÚTIL a incluir: quejas sobre duración de videos/canciones, sugerencias de contenido, peticiones de colaboraciones, críticas sobre calidad de audio/video, solicitudes de más contenido, horarios de publicación, etc.
2. HATE A IGNORAR: insultos sin fundamento, trolls, comentarios de odio personal, spam.
3. Si encuentras críticas constructivas (ej: "los videos son muy cortos", "deberían subir más seguido", "el audio está bajo"), DEBES incluirlas en tu análisis y generar ACCIONES ESPECÍFICAS para abordarlas.
4. Las críticas constructivas de fans son VALIOSAS - no las ignores solo porque son negativas.

Genera recomendaciones ESPECÍFICAS siendo concreto y práctico.`;

// Función de reintento con backoff exponencial para manejar rate limiting
const fetchWithRetry = async (url: string, options: RequestInit, maxRetries = 3): Promise<Response> => {
  let lastError: Error | null = null;
  
  for (let attempt = 0; attempt < maxRetries; attempt++) {
    try {
      const response = await fetch(url, options);
      
      // Si no es 429, devolver la respuesta
      if (response.status !== 429) {
        return response;
      }
      
      // Si es 429, esperar con backoff exponencial
      const waitTime = Math.pow(2, attempt) * 1000; // 1s, 2s, 4s
      console.log(`Rate limited (429), attempt ${attempt + 1}/${maxRetries}, waiting ${waitTime}ms...`);
      await new Promise(resolve => setTimeout(resolve, waitTime));
      
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));
      console.error(`Attempt ${attempt + 1} failed:`, lastError.message);
      
      // Esperar antes de reintentar en caso de error de red
      if (attempt < maxRetries - 1) {
        const waitTime = Math.pow(2, attempt) * 1000;
        await new Promise(resolve => setTimeout(resolve, waitTime));
      }
    }
  }
  
  throw lastError || new Error('Max retries exceeded for OpenAI API');
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { dashboardData, platform } = await req.json();
    
    console.log('Received request for platform:', platform);
    console.log('Dashboard data:', JSON.stringify(dashboardData, null, 2));

    const OPENAI_API_KEY = Deno.env.get('OPENAI_API_KEY');
    if (!OPENAI_API_KEY) {
      throw new Error('OPENAI_API_KEY is not configured');
    }

    // Detectar plataforma
    const platformLower = platform.toLowerCase();
    const isSpotify = dashboardData.isSpotify === true || platformLower === 'spotify';
    const isInstagram = platformLower === 'instagram';
    const isTikTok = dashboardData.isTikTok === true || platformLower === 'tiktok';
    
    let userPrompt: string;

    if (isSpotify) {
      // Prompt específico para Spotify - basado en RENDIMIENTO (popularity)
      const tracks = dashboardData.tracks || [];
      const avgPop = dashboardData.averagePopularity || dashboardData.sentimentSummary?.averagePopularity || 0;
      const breakdown = dashboardData.sentimentSummary?.breakdown || { positivo: 0, neutral: 0, negativo: 0 };
      
      userPrompt = `Analiza los datos de rendimiento en Spotify para el artista "${dashboardData.artistName || 'Sin nombre'}":

## IMPORTANTE: CONTEXTO SPOTIFY
En Spotify NO existen comentarios ni opiniones de fans.
La clasificación es por RENDIMIENTO basado en "popularity" (métrica de Spotify de 0-100):
- **Positivo** = tracks con popularity SUPERIOR al promedio del artista (+10 puntos) = ALTO IMPACTO
- **Neutral** = tracks CERCANOS al promedio (±10 puntos) = IMPACTO NORMAL  
- **Negativo** = tracks POR DEBAJO del promedio (-10 puntos) = BAJO IMPACTO (NO significa odio, significa menor rendimiento)

## DATOS DEL ARTISTA
- Popularidad promedio del artista: ${avgPop}
- Total de tracks analizados: ${tracks.length}

## DISTRIBUCIÓN DE RENDIMIENTO
- Alto impacto (positivo): ${breakdown.positivo}% de los tracks
- Impacto normal (neutral): ${breakdown.neutral}% de los tracks  
- Bajo impacto (negativo): ${breakdown.negativo}% de los tracks

## TRACKS ANALIZADOS
${tracks.slice(0, 10).map((t: any) => 
  `- "${t.name}" | Popularity: ${t.popularity} | ${t.sentiment.toUpperCase()} | ${t.sentimentReason}`
).join('\n')}

Genera una recomendación estratégica para mejorar el rendimiento en Spotify.
Enfócate en: qué está funcionando (alto impacto), qué mantener (normal), y qué mejorar (bajo impacto).`;

    } else if (isInstagram) {
      // Prompt específico para Instagram - basado en ENGAGEMENT, IMPACTO y SENTIMIENTO de comentarios
      const posts = dashboardData.posts || [];
      const summary = dashboardData.summary || {};
      const username = dashboardData.username || 'Sin nombre';
      const followersCount = dashboardData.followersCount || 0;
      const commentAnalysis = dashboardData.commentAnalysis;

      // Build comment analysis section
      let commentSection = '';
      if (commentAnalysis) {
        const keywordsText = commentAnalysis.keywords?.map((k: any) => `- "${k.word}" (${k.count} menciones)`).join('\n') || 'Sin keywords detectados';
        const samplesText = commentAnalysis.sampleComments?.map((c: any) => 
          `- @${c.username}: "${c.text?.substring(0, 100)}${c.text?.length > 100 ? '...' : ''}" [${c.sentiment?.toUpperCase() || 'N/A'}]`
        ).join('\n') || 'Sin comentarios de ejemplo';
        
        commentSection = `
## ANÁLISIS DE SENTIMIENTO DE COMENTARIOS
Se analizaron ${commentAnalysis.totalComments} comentarios de una publicación:
- Positivo: ${commentAnalysis.breakdown.positivo}%
- Neutral: ${commentAnalysis.breakdown.neutral}%
- Negativo: ${commentAnalysis.breakdown.negativo}%

## TEMAS/KEYWORDS DESTACADOS EN COMENTARIOS
${keywordsText}

## EJEMPLOS DE COMENTARIOS
${samplesText}`;
      } else {
        commentSection = `
## ANÁLISIS DE COMENTARIOS
No se ha realizado análisis de comentarios. Genera recomendaciones basándote únicamente en los datos de engagement.`;
      }

      const formatText = (summary.formatBreakdown || []).map((f: any) => 
        `- ${f.format}: ${f.count} posts | Eng: ${f.avgEngagement}% | Impact: ${f.avgImpact} pts`
      ).join('\n') || 'Sin datos de formatos';

      const postsText = posts.slice(0, 5).map((p: any, i: number) => 
        `${i+1}. [${p.mediaType}] Impact: ${p.impactScore} | Eng: ${p.engagementRate}% | ${p.impactLevel?.toUpperCase() || 'N/A'}`
      ).join('\n') || 'Sin posts';

      userPrompt = `Analiza los datos de Instagram para el artista "@${username}":

## DATOS DE LA CUENTA
- Usuario: @${username}
- Seguidores: ${followersCount.toLocaleString()}
- Posts analizados: ${posts.length}

## RESUMEN DE ENGAGEMENT
- Engagement promedio: ${summary.averageEngagement || 0}%
- Impact score promedio: ${summary.averageImpact || 0}
- Mejor formato: ${summary.bestFormat || 'N/A'}

## DISTRIBUCIÓN DE IMPACTO
- Alto impacto: ${summary.highImpactCount || 0} posts
- Impacto medio: ${summary.mediumImpactCount || 0} posts
- Bajo impacto: ${summary.lowImpactCount || 0} posts

## RENDIMIENTO POR FORMATO
${formatText}

## TOP 5 POSTS POR IMPACTO
${postsText}
${commentSection}

Genera una recomendación estratégica considerando TANTO el engagement de los posts COMO el sentimiento de los comentarios (si está disponible).
Enfócate en: qué formatos funcionan mejor, qué dicen los fans en los comentarios, y cómo optimizar la estrategia de contenido.`;

    } else if (platformLower === 'reddit') {
      // Prompt específico para Reddit - basado en MENCIONES orgánicas
      const mentions = dashboardData.mentions || [];
      const summary = dashboardData.summary || {};
      const topSubreddits = summary.topSubreddits || [];
      const sentimentAnalysis = dashboardData.sentimentAnalysis;

      const mentionsText = mentions.slice(0, 10).map((m: any, i: number) => 
        `${i+1}. [r/${m.subreddit}] "${m.title.substring(0, 100)}" | Score: ${m.score} | Comentarios: ${m.numComments}`
      ).join('\n') || 'Sin menciones';

      const subredditsText = topSubreddits.map((s: any) => 
        `- r/${s.name}: ${s.count} menciones`
      ).join('\n') || 'Sin datos de subreddits';

      let sentimentSection = '';
      if (sentimentAnalysis) {
        sentimentSection = `
## ANÁLISIS DE SENTIMIENTO
- Positivo: ${sentimentAnalysis.breakdown.positivo}%
- Neutral: ${sentimentAnalysis.breakdown.neutral}%
- Negativo: ${sentimentAnalysis.breakdown.negativo}%
- Sentimiento dominante: ${sentimentAnalysis.dominantSentiment}

## PALABRAS CLAVE DETECTADAS
${sentimentAnalysis.keywords?.slice(0, 8).map((k: any) => `- "${k.word}" (${k.count})`).join('\n') || 'Sin keywords'}`;
      }

      userPrompt = `Analiza las menciones de Reddit para el artista "${dashboardData.artistName || 'Sin nombre'}":

## IMPORTANTE: CONTEXTO REDDIT
Reddit es una fuente de opiniones ORGÁNICAS de la comunidad musical. No es contenido del artista, sino lo que OTROS dicen sobre el artista.
- Las menciones positivas indican buena recepción y buzz orgánico
- Las menciones negativas pueden revelar críticas o controversias
- El score (upvotes) indica cuánto resonó la mención con la comunidad

## DATOS GENERALES
- Total menciones encontradas: ${summary.totalMentions || 0}
- Score promedio: ${summary.avgScore || 0}
- Menciones última semana: ${summary.recentMentions || 0}
- Total comentarios en posts: ${summary.totalComments || 0}

## TOP SUBREDDITS DONDE MENCIONAN AL ARTISTA
${subredditsText}

## MENCIONES RECIENTES
${mentionsText}
${sentimentSection}

Genera una recomendación estratégica basada en lo que la comunidad de Reddit dice sobre el artista.
Enfócate en: qué comunidades hablan del artista, el tono general de las menciones, oportunidades de engagement con fans orgánicos, y cómo capitalizar la presencia en Reddit.`;

    } else if (isTikTok) {
      // Prompt específico para TikTok - basado en IMPACT SCORE y engagement
      const videos = dashboardData.videos || [];
      const summary = dashboardData.summary || {};
      const impactDist = dashboardData.impactDistribution || {};
      const analyzedVideo = dashboardData.analyzedVideo;

      const videosText = videos.slice(0, 5).map((v: any, i: number) => 
        `${i+1}. "${v.title}" | Views: ${v.viewCount?.toLocaleString()} | Impact: ${v.impactScore}/100 | ${v.impactLevel?.toUpperCase()}`
      ).join('\n') || 'Sin videos';

      // Sección del video específico si está seleccionado
      let analyzedVideoSection = '';
      if (analyzedVideo) {
        const videoDate = analyzedVideo.createTime 
          ? new Date(analyzedVideo.createTime * 1000).toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' })
          : 'N/A';
        
        analyzedVideoSection = `
## 🎯 VIDEO ESPECÍFICO SELECCIONADO PARA ANÁLISIS
- Título/Descripción: "${analyzedVideo.title}"
- Descripción completa: "${analyzedVideo.description?.substring(0, 200) || 'Sin descripción'}"
- Vistas: ${analyzedVideo.viewCount?.toLocaleString() || 0}
- Likes: ${analyzedVideo.likeCount?.toLocaleString() || 0}
- Comentarios: ${analyzedVideo.commentCount?.toLocaleString() || 0}
- Shares: ${analyzedVideo.shareCount?.toLocaleString() || 0}
- Impact Score: ${analyzedVideo.impactScore}/100 (${analyzedVideo.impactLevel?.toUpperCase() || 'N/A'})
- Duración: ${analyzedVideo.duration || 0} segundos
- Fecha de publicación: ${videoDate}

IMPORTANTE: Enfoca tu análisis PRINCIPALMENTE en este video específico. Analiza qué funcionó o qué se puede mejorar en este video en particular.
`;
      }

      userPrompt = `Analiza los datos de TikTok para el artista "${dashboardData.artistName || 'Sin nombre'}":
${analyzedVideoSection}
## IMPORTANTE: CONTEXTO TIKTOK
En TikTok analizamos el IMPACTO de los videos basado en métricas de engagement:
- **Alto impacto** = Videos con mejor rendimiento relativo (más viralidad)
- **Impacto medio** = Rendimiento normal para la cuenta
- **Bajo impacto** = Videos con menor engagement (oportunidad de mejora)

## DATOS DE LA CUENTA
- Total videos analizados: ${summary.totalVideos || 0}
- Total vistas: ${summary.totalViews?.toLocaleString() || 0}
- Total likes: ${summary.totalLikes?.toLocaleString() || 0}
- Total comentarios: ${summary.totalComments?.toLocaleString() || 0}
- Total compartidos: ${summary.totalShares?.toLocaleString() || 0}
- Impact Score promedio: ${summary.avgImpactScore || 0}/100

## DISTRIBUCIÓN DE IMPACTO
- Alto impacto: ${impactDist.alto || 0} videos (${impactDist.altoPercent || 0}%)
- Impacto medio: ${impactDist.medio || 0} videos (${impactDist.medioPercent || 0}%)
- Bajo impacto: ${impactDist.bajo || 0} videos (${impactDist.bajoPercent || 0}%)

## TOP VIDEOS POR IMPACTO
${videosText}

Genera una recomendación estratégica para mejorar el rendimiento en TikTok.
${analyzedVideo ? 'Enfócate PRINCIPALMENTE en el video específico seleccionado y cómo mejorar su rendimiento o replicar su éxito.' : 'Enfócate en: qué tipo de contenido genera más impacto, patrones de los videos más exitosos, horarios óptimos, y acciones concretas para aumentar el engagement.'}`;

    } else if (platformLower === 'facebook') {
      // Prompt específico para Facebook - basado en posts y análisis de comentarios
      const posts = dashboardData.posts || [];
      const summary = dashboardData.summary || {};
      const pageName = dashboardData.pageName || 'Sin nombre';
      const followersCount = dashboardData.followersCount || 0;
      const fanCount = dashboardData.fanCount || 0;
      const commentAnalysis = dashboardData.commentAnalysis;
      const analyzedPost = dashboardData.analyzedPost;

      // Build analyzed post section
      let analyzedPostSection = '';
      if (analyzedPost) {
        analyzedPostSection = `
## 🎯 POST ESPECÍFICO ANALIZADO
- Mensaje: "${analyzedPost.message?.substring(0, 200) || 'Sin mensaje'}"
- Reacciones: ${analyzedPost.reactions || 0}
- Comentarios: ${analyzedPost.comments || 0}
- Compartidos: ${analyzedPost.shares || 0}
- Engagement: ${analyzedPost.engagementRate || 0}%
- Fecha: ${analyzedPost.createdTime || 'N/A'}

IMPORTANTE: Enfoca tu análisis principalmente en este post y los comentarios que recibió.`;
      }

      // Build comment analysis section
      let commentSection = '';
      if (commentAnalysis && commentAnalysis.totalComments > 0) {
        const keywordsText = commentAnalysis.keywords?.map((k: any) => 
          `- "${k.word}" (${k.count} menciones)`
        ).join('\n') || 'Sin keywords detectados';
        
        commentSection = `
## ANÁLISIS DE SENTIMIENTO DE COMENTARIOS
Se analizaron ${commentAnalysis.totalComments} comentarios:
- Positivo: ${commentAnalysis.breakdown.positivo}%
- Neutral: ${commentAnalysis.breakdown.neutral}%
- Negativo: ${commentAnalysis.breakdown.negativo}%

## TEMAS/KEYWORDS DESTACADOS
${keywordsText}`;
      } else {
        commentSection = `
## ANÁLISIS DE COMENTARIOS
No se ha realizado análisis de comentarios aún. Genera recomendaciones basándote en los datos de engagement de los posts.`;
      }

      const postsText = posts.slice(0, 5).map((p: any, i: number) => 
        `${i+1}. "${p.message?.substring(0, 80) || 'Sin mensaje'}..." | Reacciones: ${p.reactions || 0} | Comentarios: ${p.comments || 0} | Shares: ${p.shares || 0} | Eng: ${p.engagementRate || 0}%`
      ).join('\n') || 'Sin posts';

      userPrompt = `Analiza los datos de Facebook para la página "${pageName}":
${analyzedPostSection}

## DATOS DE LA PÁGINA
- Nombre: ${pageName}
- Fans: ${fanCount?.toLocaleString() || 0}
- Seguidores: ${followersCount?.toLocaleString() || 0}
- Posts analizados: ${posts.length}

## RESUMEN DE ENGAGEMENT
- Total reacciones: ${summary.totalReactions || 0}
- Total comentarios: ${summary.totalComments || 0}
- Total compartidos: ${summary.totalShares || 0}
- Engagement promedio: ${summary.avgEngagement || 0}%

## TOP POSTS POR ENGAGEMENT
${postsText}
${commentSection}

Genera una recomendación estratégica para mejorar el rendimiento en Facebook.
${analyzedPost ? 'Enfócate PRINCIPALMENTE en el post específico analizado y los comentarios que recibió.' : 'Enfócate en: qué tipo de posts generan más interacción, patrones de engagement, y acciones concretas para aumentar el alcance.'}`;

    } else {
      // Prompt para YouTube y otras plataformas (basado en comentarios)
      const platformComments = dashboardData.comments?.filter((c: any) => 
        c.platform.toLowerCase() === platform.toLowerCase()
      ) || [];
      
      // Separar comentarios por sentimiento para análisis de críticas constructivas
      const positiveComments = platformComments.filter((c: any) => c.sentiment === 'positivo');
      const negativeComments = platformComments.filter((c: any) => c.sentiment === 'negativo');
      const neutralComments = platformComments.filter((c: any) => c.sentiment === 'neutral');
      
      const platformDistribution = dashboardData.platformDistribution?.find((p: any) => 
        p.platform.toLowerCase() === platform.toLowerCase()
      );
      
      const platformMetrics = dashboardData.metrics?.filter((m: any) => 
        m.platform.toLowerCase() === platform.toLowerCase()
      ) || [];

      // Obtener información del video si está disponible
      const videoTitle = dashboardData.videoTitle || 'Video sin título';
      const videoStats = dashboardData.videoStats || { views: 0, comments: 0 };

      userPrompt = `Analiza los datos de ${platform} para el artista "${dashboardData.artistName || 'Sin nombre'}":

## VIDEO ANALIZADO
Título: "${videoTitle}"
Vistas: ${videoStats.views?.toLocaleString() || 'N/A'}
Comentarios totales: ${videoStats.comments?.toLocaleString() || 'N/A'}

## COMENTARIOS POSITIVOS (${positiveComments.length})
${positiveComments.length > 0 
  ? positiveComments.slice(0, 10).map((c: any) => 
    `- "${c.text}" (Feeling: ${c.feeling})`
  ).join('\n') 
  : 'Sin comentarios positivos'}

## ⚠️ COMENTARIOS NEGATIVOS Y NEUTRALES - BUSCAR CRÍTICAS CONSTRUCTIVAS (${negativeComments.length + neutralComments.length})
ANALIZA ESTOS COMENTARIOS buscando FEEDBACK ÚTIL (no hate sin sentido):
${[...negativeComments, ...neutralComments].length > 0 
  ? [...negativeComments, ...neutralComments].slice(0, 15).map((c: any) => 
    `- [${c.sentiment.toUpperCase()}] "${c.text}" (Feeling: ${c.feeling})`
  ).join('\n') 
  : 'Sin comentarios negativos o neutrales'}

## INSTRUCCIÓN ESPECIAL - CRÍTICAS CONSTRUCTIVAS
Si algún comentario negativo/neutral contiene CRÍTICA CONSTRUCTIVA útil para el artista:
- Sobre duración de videos/canciones (ej: "muy corto", "quiero más")
- Sobre calidad (ej: "el audio está bajo", "la imagen borrosa")  
- Sobre frecuencia (ej: "debería subir más seguido", "hace mucho no suben")
- Sobre contenido (ej: "hagan más directos", "suban behind the scenes")
- Sobre colaboraciones o peticiones específicas

DEBES incluirlo en tu análisis Y generar una ACCIÓN ESPECÍFICA para abordarlo.
Ignora comentarios de hate sin fundamento (insultos, trolls).

## DISTRIBUCIÓN DE SENTIMIENTO EN ${platform.toUpperCase()}
${platformDistribution 
  ? `- Volumen: ${platformDistribution.value}% del total
- Positivo: ${platformDistribution.sentiment?.positivo}%
- Neutral: ${platformDistribution.sentiment?.neutral}%
- Negativo: ${platformDistribution.sentiment?.negativo}%`
  : 'Sin datos de distribución'}

## PALABRAS CLAVE GENERALES (referencia)
${dashboardData.keywords?.slice(0, 5).map((k: any) => `- "${k.word}" (${k.count} menciones)`).join('\n') || 'Sin keywords'}

## MÉTRICAS DE ${platform.toUpperCase()}
${platformMetrics.length > 0 
  ? platformMetrics.map((m: any) => 
    `- ${m.metricType}: ${m.value?.toLocaleString() || 0}`
  ).join('\n') 
  : 'Sin métricas'}

IMPORTANTE: En tu análisis y recomendaciones, menciona específicamente el video "${videoTitle}".
Genera una recomendación estratégica específica para ${platform}.`;
    }

    console.log('Sending request to OpenAI for platform:', platform);

    const response = await fetchWithRetry('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${OPENAI_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt }
        ],
        tools: [
          {
            type: "function",
            function: {
              name: "generate_platform_recommendation",
              description: "Genera recomendación estructurada para una plataforma específica",
              parameters: {
                type: "object",
                properties: {
                  status: {
                    type: "string",
                    enum: ["positivo", "neutral", "negativo"],
                    description: "Estado general del sentimiento en esta plataforma"
                  },
                  percentage: {
                    type: "number",
                    description: "Porcentaje del volumen de comentarios en esta plataforma"
                  },
                  analysis: {
                    type: "string",
                    description: "Análisis breve que DEBE mencionar el nombre del video/canción analizado. Para YouTube: incluir el título del video en la primera oración. Para Spotify: mencionar tracks específicos. (2-3 oraciones)"
                  },
                  actions: {
                    type: "array",
                    items: { type: "string" },
                    description: "Lista de 3-4 acciones concretas. Para YouTube: SIEMPRE referencia el video específico analizado por su nombre. Para Spotify: menciona los tracks relevantes."
                  },
                  alert: {
                    type: "string",
                    description: "Alerta importante si hay algo negativo que atender (opcional, dejar vacío si no hay alerta)"
                  },
                  constructiveFeedback: {
                    type: "array",
                    items: { type: "string" },
                    description: "Lista de críticas constructivas detectadas en comentarios negativos/neutrales que son útiles para el artista (ej: 'Los fans mencionan que los videos son muy cortos', 'Piden más contenido behind the scenes'). Solo incluir si hay feedback útil, NO incluir hate o insultos."
                  }
                },
                required: ["status", "percentage", "analysis", "actions"]
              }
            }
          }
        ],
        tool_choice: { type: "function", function: { name: "generate_platform_recommendation" } }
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('OpenAI API error:', response.status, errorText);
      
      if (response.status === 429) {
        return new Response(
          JSON.stringify({ error: 'Límite de solicitudes excedido. Intenta de nuevo en unos minutos.' }),
          { status: 429, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      if (response.status === 401) {
        return new Response(
          JSON.stringify({ error: 'API Key de OpenAI inválida. Verifica tu configuración.' }),
          { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      if (response.status === 402 || response.status === 403) {
        return new Response(
          JSON.stringify({ error: 'Créditos de OpenAI agotados o acceso denegado. Verifica tu cuenta.' }),
          { status: response.status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      
      throw new Error(`OpenAI API error: ${response.status}`);
    }

    const data = await response.json();
    console.log('OpenAI response:', JSON.stringify(data, null, 2));

    // Extract structured data from tool call
    const toolCall = data.choices?.[0]?.message?.tool_calls?.[0];
    if (!toolCall || toolCall.function.name !== 'generate_platform_recommendation') {
      throw new Error('Invalid response from OpenAI');
    }

    const recommendation = JSON.parse(toolCall.function.arguments);
    console.log('Parsed recommendation for', platform, ':', JSON.stringify(recommendation, null, 2));

    // Procesar feedback constructivo si existe
    if (recommendation.constructiveFeedback && recommendation.constructiveFeedback.length > 0) {
      console.log('Constructive feedback detected:', recommendation.constructiveFeedback);
      
      // Agregar nota en el análisis sobre el feedback
      recommendation.analysis += ' Los fans han compartido feedback constructivo que vale la pena considerar.';
      
      // Si no hay alerta y hay feedback constructivo, usarlo como alerta
      if (!recommendation.alert || recommendation.alert.trim() === '') {
        recommendation.alert = `💡 Feedback de fans: ${recommendation.constructiveFeedback[0]}`;
      }
    }

    // ENFORZAR que YouTube mencione el video por nombre (post-procesado)
    const videoTitle = dashboardData.videoTitle;
    if (platform.toLowerCase() === 'youtube' && videoTitle && videoTitle !== 'Video sin título') {
      console.log('Enforcing video title in YouTube recommendation:', videoTitle);
      
      // Si el análisis no menciona el título del video, prefijarlo
      if (!recommendation.analysis.toLowerCase().includes(videoTitle.toLowerCase().substring(0, 15))) {
        recommendation.analysis = `En el video "${videoTitle}", ${recommendation.analysis.charAt(0).toLowerCase()}${recommendation.analysis.slice(1)}`;
      }
      
      // Asegurar que al menos la primera acción mencione el video
      if (recommendation.actions && recommendation.actions.length > 0) {
        const firstAction = recommendation.actions[0];
        if (!firstAction.toLowerCase().includes(videoTitle.toLowerCase().substring(0, 15))) {
          recommendation.actions[0] = `Para "${videoTitle}": ${firstAction}`;
        }
      }
    }

    return new Response(
      JSON.stringify({ 
        platform,
        recommendation,
        videoTitle: videoTitle || null
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error in generate-insights function:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Error desconocido' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});