import { useQuery } from '@tanstack/react-query';
import { usePolitician } from '@/contexts/PoliticianContext';

interface YouTubeStats {
  channelId: string;
  channelTitle: string;
  subscriberCount: number;
  viewCount: number;
  videoCount: number;
  hiddenSubscriberCount: boolean;
}

interface YouTubeIdentifier {
  type: 'handle' | 'channelId';
  value: string;
}

// Extract YouTube identifier from URL - supports both handles and channel IDs
const extractYouTubeIdentifier = (url: string): YouTubeIdentifier | null => {
  if (!url) return null;
  
  // Format: /channel/UCZuPJZ2kGFdlbQu1qotZaHw
  const channelIdMatch = url.match(/\/channel\/([^/?]+)/);
  if (channelIdMatch) {
    return { type: 'channelId', value: channelIdMatch[1] };
  }
  
  // Format: @REYKONelLIDER
  const handleMatch = url.match(/@([^/?]+)/);
  if (handleMatch) {
    return { type: 'handle', value: handleMatch[1] };
  }
  
  // Format: /c/channelname or /user/username
  const legacyMatch = url.match(/\/(c|user)\/([^/?]+)/);
  if (legacyMatch) {
    return { type: 'handle', value: legacyMatch[2] };
  }
  
  return null;
};

const YOUTUBE_API_KEY = import.meta.env.VITE_YOUTUBE_API_KEY;

export const useYouTubeStats = (politicianId: string | undefined) => {
  const { politicianSources } = usePolitician();
  
  // Find YouTube source URL for this politician
  const youtubeSource = politicianSources.find(
    (source) => source.politician_id === politicianId && source.platform === 'youtube'
  );
  
  const identifier = youtubeSource ? extractYouTubeIdentifier(youtubeSource.url) : null;
  
  console.log('[useYouTubeStats] politicianId:', politicianId);
  console.log('[useYouTubeStats] youtubeSource:', youtubeSource);
  console.log('[useYouTubeStats] identifier:', identifier);

  return useQuery({
    queryKey: ['youtube-stats', identifier?.type, identifier?.value],
    queryFn: async (): Promise<YouTubeStats | null> => {
      if (!identifier) {
        console.log('[useYouTubeStats] No YouTube identifier found');
        return null;
      }

      if (!YOUTUBE_API_KEY) {
        console.error('[useYouTubeStats] No YouTube API key configured');
        return null;
      }

      // Build API URL based on identifier type
      const apiUrl = identifier.type === 'channelId'
        ? `https://www.googleapis.com/youtube/v3/channels?part=statistics,snippet&id=${identifier.value}&key=${YOUTUBE_API_KEY}`
        : `https://www.googleapis.com/youtube/v3/channels?part=statistics,snippet&forHandle=${identifier.value}&key=${YOUTUBE_API_KEY}`;
      
      console.log('[useYouTubeStats] Fetching YouTube API with type:', identifier.type);

      const response = await fetch(apiUrl);
      const data = await response.json();

      console.log('[useYouTubeStats] Response:', data);

      if (!response.ok) {
        console.error('[useYouTubeStats] API error:', data.error);
        return null;
      }

      if (!data.items || data.items.length === 0) {
        console.warn('[useYouTubeStats] No channel found for:', identifier);
        return null;
      }

      const channel = data.items[0];
      const stats = channel.statistics;
      const snippet = channel.snippet;

      return {
        channelId: channel.id || '',
        channelTitle: snippet?.title || '',
        subscriberCount: parseInt(stats?.subscriberCount || '0', 10),
        viewCount: parseInt(stats?.viewCount || '0', 10),
        videoCount: parseInt(stats?.videoCount || '0', 10),
        hiddenSubscriberCount: stats?.hiddenSubscriberCount || false,
      };
    },
    enabled: !!identifier && !!YOUTUBE_API_KEY,
    staleTime: 1000 * 60 * 30, // 30 minutes
    retry: false,
    refetchOnWindowFocus: false,
  });
};
