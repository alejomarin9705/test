import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

interface CarouselChild {
  id: string;
  media_type: 'IMAGE' | 'VIDEO';
  media_url: string;
  thumbnail_url?: string;
}

interface MediaInsights {
  id: string;
  caption: string;
  mediaType: 'IMAGE' | 'VIDEO' | 'CAROUSEL_ALBUM' | 'REEL';
  permalink: string;
  timestamp: string;
  thumbnailUrl?: string;
  mediaUrl?: string;
  likes: number;
  comments: number;
  shares: number;
  saved: number;
  reach: number;
  views: number;
  engagementRate: number;
  impactScore: number;
  impactLevel: 'alto' | 'medio' | 'bajo';
  children?: CarouselChild[];
}

interface AccountInsights {
  username: string;
  followersCount: number;
  mediaCount: number;
  posts: MediaInsights[];
  summary: {
    totalPosts: number;
    averageEngagement: number;
    averageImpact: number;
    bestFormat: string;
    highImpactCount: number;
    mediumImpactCount: number;
    lowImpactCount: number;
    formatBreakdown: {
      format: string;
      count: number;
      avgImpact: number;
      avgEngagement: number;
    }[];
  };
}

// Helper to fetch media insights
async function fetchMediaInsights(
  mediaId: string, 
  accessToken: string,
  mediaType: string
): Promise<{ likes: number; comments: number; shares: number; saved: number; reach: number; views: number }> {
  try {
    // Different metrics available for different media types
    let metrics = 'likes,comments,shares,saved';
    
    // Add reach for all types (if available)
    if (mediaType === 'REEL' || mediaType === 'VIDEO') {
      metrics += ',reach,plays';
    } else {
      metrics += ',reach';
    }

    const url = `https://graph.facebook.com/v18.0/${mediaId}/insights?metric=${metrics}&access_token=${accessToken}`;
    const response = await fetch(url);
    const data = await response.json();

    if (data.error) {
      console.log(`Insights not available for media ${mediaId}:`, data.error.message);
      // Return zeros if insights not available (e.g., for older posts)
      return { likes: 0, comments: 0, shares: 0, saved: 0, reach: 0, views: 0 };
    }

    const insights = data.data || [];
    const result = { likes: 0, comments: 0, shares: 0, saved: 0, reach: 0, views: 0 };

    for (const insight of insights) {
      const value = insight.values?.[0]?.value || 0;
      switch (insight.name) {
        case 'likes': result.likes = value; break;
        case 'comments': result.comments = value; break;
        case 'shares': result.shares = value; break;
        case 'saved': result.saved = value; break;
        case 'reach': result.reach = value; break;
        case 'plays': result.views = value; break;
      }
    }

    return result;
  } catch (error) {
    console.error(`Error fetching insights for ${mediaId}:`, error);
    return { likes: 0, comments: 0, shares: 0, saved: 0, reach: 0, views: 0 };
  }
}

// Helper to get media basic info (likes/comments from the media object itself as fallback)
async function fetchMediaBasicCounts(
  mediaId: string,
  accessToken: string
): Promise<{ likeCount: number; commentsCount: number }> {
  try {
    const url = `https://graph.facebook.com/v18.0/${mediaId}?fields=like_count,comments_count&access_token=${accessToken}`;
    const response = await fetch(url);
    const data = await response.json();

    return {
      likeCount: data.like_count || 0,
      commentsCount: data.comments_count || 0
    };
  } catch {
    return { likeCount: 0, commentsCount: 0 };
  }
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { artistId, limit = 25 } = await req.json();

    if (!artistId) {
      throw new Error('artistId is required');
    }

    console.log('Fetching Instagram insights for artist:', artistId);

    // Get access token from database
    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

    const { data: source, error: sourceError } = await supabase
      .from('politician_sources')
      .select('instagram_user_id, instagram_username, access_token, token_expires_at')
      .eq('politician_id', artistId)
      .eq('platform', 'instagram')
      .maybeSingle();

    if (sourceError) {
      console.error('Error fetching source:', sourceError);
      throw new Error('Failed to fetch Instagram source');
    }

    // Return 200 with connected:false for expected "not connected" states (avoids 4xx spam)
    if (!source || !source.access_token || !source.instagram_user_id) {
      console.log('Instagram not connected for artist:', artistId);
      return new Response(
        JSON.stringify({ connected: false, code: 'NOT_CONNECTED' }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Check if token is expired - also return 200 with connected:false
    if (source.token_expires_at && new Date(source.token_expires_at) < new Date()) {
      console.log('Instagram token expired for artist:', artistId);
      return new Response(
        JSON.stringify({ connected: false, code: 'TOKEN_EXPIRED' }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const accessToken = source.access_token;
    const instagramAccountId = source.instagram_user_id;

    // Step 1: Get account info
    console.log('Fetching account info...');
    const accountUrl = `https://graph.facebook.com/v18.0/${instagramAccountId}?fields=username,followers_count,media_count&access_token=${accessToken}`;
    const accountResponse = await fetch(accountUrl);
    const accountData = await accountResponse.json();

    if (accountData.error) {
      console.error('Account fetch error:', accountData.error);
      throw new Error(accountData.error.message || 'Failed to fetch account info');
    }

    const username = accountData.username;
    const followersCount = accountData.followers_count || 0;
    const mediaCount = accountData.media_count || 0;

    console.log(`Account: @${username}, Followers: ${followersCount}, Media: ${mediaCount}`);

    // Step 2: Get media list
    console.log('Fetching media list...');
    const mediaUrl = `https://graph.facebook.com/v18.0/${instagramAccountId}/media?fields=id,caption,media_type,permalink,timestamp,thumbnail_url,media_url,children{id,media_type,media_url,thumbnail_url}&limit=${limit}&access_token=${accessToken}`;
    const mediaResponse = await fetch(mediaUrl);
    const mediaData = await mediaResponse.json();

    if (mediaData.error) {
      console.error('Media fetch error:', mediaData.error);
      throw new Error(mediaData.error.message || 'Failed to fetch media');
    }

    const mediaItems = mediaData.data || [];
    console.log(`Found ${mediaItems.length} media items`);

    // Step 3: Fetch insights for each media item
    const posts: MediaInsights[] = [];
    let totalImpact = 0;
    let totalEngagement = 0;

    for (const item of mediaItems) {
      // Get insights
      const insights = await fetchMediaInsights(item.id, accessToken, item.media_type);
      
      // If insights API doesn't return likes/comments, try the basic counts
      if (insights.likes === 0 && insights.comments === 0) {
        const basicCounts = await fetchMediaBasicCounts(item.id, accessToken);
        insights.likes = basicCounts.likeCount;
        insights.comments = basicCounts.commentsCount;
      }

      // Calculate engagement rate
      const totalInteractions = insights.likes + insights.comments + insights.shares + insights.saved;
      const engagementRate = followersCount > 0 
        ? (totalInteractions / followersCount) * 100 
        : 0;

      // Calculate impact score
      // likes*1 + comments*2 + shares*3 + saved*2
      const impactScore = 
        insights.likes * 1 + 
        insights.comments * 2 + 
        insights.shares * 3 + 
        insights.saved * 2;

      posts.push({
        id: item.id,
        caption: item.caption || '',
        mediaType: item.media_type,
        permalink: item.permalink,
        timestamp: item.timestamp,
        thumbnailUrl: item.thumbnail_url,
        mediaUrl: item.media_url,
        likes: insights.likes,
        comments: insights.comments,
        shares: insights.shares,
        saved: insights.saved,
        reach: insights.reach,
        views: insights.views,
        engagementRate: Math.round(engagementRate * 100) / 100,
        impactScore,
        impactLevel: 'medio', // Will be calculated after we have average
        children: item.children?.data || undefined
      });

      totalImpact += impactScore;
      totalEngagement += engagementRate;
    }

    // Step 4: Calculate relative impact levels
    const averageImpact = posts.length > 0 ? totalImpact / posts.length : 0;
    const averageEngagement = posts.length > 0 ? totalEngagement / posts.length : 0;

    let highImpactCount = 0;
    let mediumImpactCount = 0;
    let lowImpactCount = 0;

    for (const post of posts) {
      if (post.impactScore >= averageImpact * 1.25) {
        post.impactLevel = 'alto';
        highImpactCount++;
      } else if (post.impactScore >= averageImpact * 0.75) {
        post.impactLevel = 'medio';
        mediumImpactCount++;
      } else {
        post.impactLevel = 'bajo';
        lowImpactCount++;
      }
    }

    // Step 5: Calculate format breakdown
    const formatStats: Record<string, { count: number; totalImpact: number; totalEngagement: number }> = {};

    for (const post of posts) {
      const format = post.mediaType;
      if (!formatStats[format]) {
        formatStats[format] = { count: 0, totalImpact: 0, totalEngagement: 0 };
      }
      formatStats[format].count++;
      formatStats[format].totalImpact += post.impactScore;
      formatStats[format].totalEngagement += post.engagementRate;
    }

    const formatBreakdown = Object.entries(formatStats).map(([format, stats]) => ({
      format,
      count: stats.count,
      avgImpact: Math.round(stats.totalImpact / stats.count),
      avgEngagement: Math.round((stats.totalEngagement / stats.count) * 100) / 100
    }));

    // Find best format
    const bestFormat = formatBreakdown.reduce((best, current) => 
      current.avgImpact > best.avgImpact ? current : best, 
      formatBreakdown[0] || { format: 'N/A', avgImpact: 0, avgEngagement: 0, count: 0 }
    );

    // Sort posts by impact score (highest first)
    posts.sort((a, b) => b.impactScore - a.impactScore);

    const result: AccountInsights = {
      username,
      followersCount,
      mediaCount,
      posts,
      summary: {
        totalPosts: posts.length,
        averageEngagement: Math.round(averageEngagement * 100) / 100,
        averageImpact: Math.round(averageImpact),
        bestFormat: bestFormat.format,
        highImpactCount,
        mediumImpactCount,
        lowImpactCount,
        formatBreakdown
      }
    };

    console.log('Instagram insights fetched successfully');
    console.log(`Summary: ${posts.length} posts, avg engagement: ${result.summary.averageEngagement}%, best format: ${bestFormat.format}`);

    return new Response(
      JSON.stringify(result),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error in get-instagram-insights:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});