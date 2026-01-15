import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { usePolitician } from '@/contexts/PoliticianContext';

export interface CarouselChild {
  id: string;
  media_type: 'IMAGE' | 'VIDEO';
  media_url: string;
  thumbnail_url?: string;
}

export interface InstagramPost {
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

export interface InstagramSummary {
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
}

export interface InstagramInsightsData {
  username: string;
  followersCount: number;
  mediaCount: number;
  posts: InstagramPost[];
  summary: InstagramSummary;
}

interface InsightsResponse extends InstagramInsightsData {
  connected?: boolean;
  code?: 'NOT_CONNECTED' | 'TOKEN_EXPIRED';
}

export const useInstagramInsights = (enabled: boolean = true) => {
  const { currentPolitician } = usePolitician();

  const query = useQuery<InsightsResponse>({
    queryKey: ['instagram-insights', currentPolitician?.id],
    queryFn: async () => {
      if (!currentPolitician?.id) {
        throw new Error('No politician selected');
      }

      const { data, error } = await supabase.functions.invoke('get-instagram-insights', {
        body: {
          artistId: currentPolitician.id,
          platform: 'instagram',
          limit: 25
        }
      });

      if (error) {
        console.error('Error fetching Instagram insights:', error);
        throw error;
      }

      console.log('Instagram insights response:', data);

      // Handle expected "not connected" states gracefully (no exception)
      if (data.connected === false) {
        return data as InsightsResponse;
      }

      return data as InsightsResponse;
    },
    enabled: enabled && !!currentPolitician?.id,
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 30 * 60 * 1000, // 30 minutes cache
    retry: 2
  });

  // Determine connection status from response
  const isNotConnected = query.data?.connected === false && query.data?.code === 'NOT_CONNECTED';
  const isTokenExpired = query.data?.connected === false && query.data?.code === 'TOKEN_EXPIRED';
  const isConnected = query.data && query.data.connected !== false;

  return {
    data: isConnected ? query.data : null,
    posts: isConnected ? (query.data?.posts || []) : [],
    summary: isConnected ? (query.data?.summary || null) : null,
    username: isConnected ? (query.data?.username || null) : null,
    followersCount: isConnected ? (query.data?.followersCount || 0) : 0,
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
    // New: expose connection status
    connectionStatus: isNotConnected ? 'not_connected' : isTokenExpired ? 'token_expired' : 'connected'
  };
};
