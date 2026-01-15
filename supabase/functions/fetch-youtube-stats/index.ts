import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, GET, OPTIONS",
  // Helps reduce preflight spam; harmless if ignored by some browsers
  "Access-Control-Max-Age": "86400",
};

serve(async (req) => {
  // CORS preflight MUST be handled first and must always return an OK status.
  if (req.method === "OPTIONS") {
    console.log("[fetch-youtube-stats] OPTIONS preflight");
    return new Response(null, { status: 204, headers: corsHeaders });
  }

  const requestId = crypto.randomUUID();
  const pathname = new URL(req.url).pathname;
  console.log(`[fetch-youtube-stats] ${requestId} ${req.method} ${pathname}`);

  const jsonHeaders = {
    ...corsHeaders,
    "Content-Type": "application/json",
  };

  try {
    const YOUTUBE_API_KEY = Deno.env.get("YOUTUBE_API_KEY");

    let politician_id: string | undefined;

    // Parse body safely (CORS errors often happen when preflight is OK but POST fails early)
    try {
      const body = await req.json();
      politician_id = body?.politician_id;
    } catch (e) {
      console.error(`[fetch-youtube-stats] ${requestId} Invalid JSON body`, e);
      return new Response(JSON.stringify({ error: "Invalid JSON body" }), {
        status: 400,
        headers: jsonHeaders,
      });
    }

    if (!politician_id) {
      return new Response(JSON.stringify({ error: "politician_id is required" }), {
        status: 400,
        headers: jsonHeaders,
      });
    }

    if (!YOUTUBE_API_KEY) {
      console.error(`[fetch-youtube-stats] ${requestId} Missing YOUTUBE_API_KEY secret`);
      return new Response(JSON.stringify({ error: "YOUTUBE_API_KEY is not configured" }), {
        status: 500,
        headers: jsonHeaders,
      });
    }

    console.log(`[fetch-youtube-stats] ${requestId} Fetching YouTube stats for politician: ${politician_id}`);

    // Create Supabase client (service role)
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Get YouTube source URL for the politician
    const { data: sources, error: sourcesError } = await supabase
      .from("politician_sources")
      .select("url")
      .eq("politician_id", politician_id)
      .eq("platform", "youtube")
      .limit(1);

    if (sourcesError) {
      console.error(`[fetch-youtube-stats] ${requestId} Error fetching politician sources:`, sourcesError);
      return new Response(JSON.stringify({ error: "Failed to fetch politician sources" }), {
        status: 500,
        headers: jsonHeaders,
      });
    }

    if (!sources || sources.length === 0) {
      console.log(`[fetch-youtube-stats] ${requestId} No YouTube source found for politician`);
      return new Response(JSON.stringify({ error: "No YouTube source configured for this politician" }), {
        status: 404,
        headers: jsonHeaders,
      });
    }

    const youtubeUrl = sources[0].url;
    console.log(`[fetch-youtube-stats] ${requestId} YouTube URL: ${youtubeUrl}`);

    // Extract channel handle or ID from URL
    let statsUrl = "";

    // Format: youtube.com/@handle
    const handleMatch = youtubeUrl.match(/youtube\.com\/@([^\/\?]+)/);

    // Format: youtube.com/channel/UCxxxxx
    const channelIdMatch = youtubeUrl.match(/youtube\.com\/channel\/([^\/\?]+)/);

    if (handleMatch) {
      const handle = handleMatch[1];
      console.log(`[fetch-youtube-stats] ${requestId} Using forHandle parameter: ${handle}`);
      statsUrl = `https://www.googleapis.com/youtube/v3/channels?part=statistics,snippet&forHandle=${handle}&key=${YOUTUBE_API_KEY}`;
    } else if (channelIdMatch) {
      const channelId = channelIdMatch[1];
      console.log(`[fetch-youtube-stats] ${requestId} Using direct channel ID: ${channelId}`);
      statsUrl = `https://www.googleapis.com/youtube/v3/channels?part=statistics,snippet&id=${channelId}&key=${YOUTUBE_API_KEY}`;
    } else {
      return new Response(
        JSON.stringify({
          error: `Could not extract channel handle or ID from URL: ${youtubeUrl}. Expected format: youtube.com/@handle or youtube.com/channel/UCxxx`,
        }),
        { status: 400, headers: jsonHeaders },
      );
    }

    console.log(
      `[fetch-youtube-stats] ${requestId} Calling YouTube Channels API: ${statsUrl.replace(YOUTUBE_API_KEY, "API_KEY_HIDDEN")}`,
    );

    const youtubeResponse = await fetch(statsUrl);
    const youtubeData = await youtubeResponse.json();

    if (!youtubeResponse.ok) {
      console.error(`[fetch-youtube-stats] ${requestId} YouTube API error:`, youtubeData);
      return new Response(
        JSON.stringify({ error: `YouTube API error: ${youtubeData.error?.message || "Unknown error"}` }),
        { status: 502, headers: jsonHeaders },
      );
    }

    if (!youtubeData.items || youtubeData.items.length === 0) {
      console.log(`[fetch-youtube-stats] ${requestId} No channel found for URL: ${youtubeUrl}`);
      return new Response(JSON.stringify({ error: "YouTube channel not found" }), {
        status: 404,
        headers: jsonHeaders,
      });
    }

    const channel = youtubeData.items[0];
    const statistics = channel.statistics;
    const snippet = channel.snippet;

    const result = {
      channelId: channel.id,
      channelTitle: snippet.title,
      subscriberCount: parseInt(statistics.subscriberCount) || 0,
      viewCount: parseInt(statistics.viewCount) || 0,
      videoCount: parseInt(statistics.videoCount) || 0,
      hiddenSubscriberCount: statistics.hiddenSubscriberCount || false,
    };

    console.log(`[fetch-youtube-stats] ${requestId} YouTube stats retrieved:`, result);

    // Optionally save to metrics_snapshots
    const { error: insertError } = await supabase
      .from("metrics_snapshots")
      .upsert(
        {
          artist_id: artist_id,
          platform: "youtube",
          metric_type: "subscribers",
          value: result.subscriberCount,
          snapshot_date: new Date().toISOString().split("T")[0],
        },
        {
          onConflict: "artist_id,platform,metric_type,snapshot_date",
        },
      );

    if (insertError) {
      console.warn(`[fetch-youtube-stats] ${requestId} Failed to save metric snapshot:`, insertError);
      // Don't fail the request, just log the warning
    }

    return new Response(JSON.stringify(result), {
      status: 200,
      headers: jsonHeaders,
    });
  } catch (error) {
    console.error(`[fetch-youtube-stats] ${requestId} Unhandled error:`, error);
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    // IMPORTANT: always include CORS headers even on unhandled errors
    return new Response(JSON.stringify({ error: errorMessage }), {
      status: 500,
      headers: jsonHeaders,
    });
  }
});
