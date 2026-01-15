import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

serve(async (req) => {
  // Handle CORS preflight immediately
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: corsHeaders });
  }

  const headers = { ...corsHeaders, "Content-Type": "application/json" };

  try {
    const { handle } = await req.json();
    
    console.log("[youtube-channel-stats] Received handle:", handle);

    if (!handle) {
      return new Response(
        JSON.stringify({ error: "Missing 'handle' parameter" }),
        { status: 400, headers }
      );
    }

    const YOUTUBE_API_KEY = Deno.env.get("YOUTUBE_API_KEY");
    if (!YOUTUBE_API_KEY) {
      console.error("[youtube-channel-stats] YOUTUBE_API_KEY not configured");
      return new Response(
        JSON.stringify({ error: "YouTube API key not configured" }),
        { status: 500, headers }
      );
    }

    const url = `https://www.googleapis.com/youtube/v3/channels?part=statistics,snippet&forHandle=${encodeURIComponent(handle)}&key=${YOUTUBE_API_KEY}`;
    console.log("[youtube-channel-stats] Calling YouTube API...");

    const response = await fetch(url);
    const data = await response.json();

    console.log("[youtube-channel-stats] YouTube API response status:", response.status);

    if (!response.ok) {
      console.error("[youtube-channel-stats] YouTube API error:", data);
      return new Response(
        JSON.stringify({ error: data.error?.message || "YouTube API error" }),
        { status: response.status, headers }
      );
    }

    if (!data.items || data.items.length === 0) {
      console.warn("[youtube-channel-stats] No channel found for handle:", handle);
      return new Response(
        JSON.stringify({ error: "Channel not found" }),
        { status: 404, headers }
      );
    }

    const channel = data.items[0];
    const subscriberCount = parseInt(channel.statistics?.subscriberCount || "0", 10);
    const viewCount = parseInt(channel.statistics?.viewCount || "0", 10);
    const videoCount = parseInt(channel.statistics?.videoCount || "0", 10);

    const result = {
      channelId: channel.id,
      channelTitle: channel.snippet?.title || "",
      subscriberCount,
      viewCount,
      videoCount,
      hiddenSubscriberCount: channel.statistics?.hiddenSubscriberCount || false,
    };

    console.log("[youtube-channel-stats] Success:", result);

    return new Response(JSON.stringify(result), { status: 200, headers });
  } catch (error) {
    console.error("[youtube-channel-stats] Error:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 500, headers }
    );
  }
});
