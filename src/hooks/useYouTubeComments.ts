import { useQuery } from '@tanstack/react-query';
import { YouTubeComment } from '@/types/youtube';

const YOUTUBE_API_KEY = import.meta.env.VITE_YOUTUBE_API_KEY;

export const useYouTubeComments = (videoId: string | null, enabled: boolean = true) => {
  return useQuery({
    queryKey: ['youtube-comments', videoId],
    queryFn: async (): Promise<YouTubeComment[]> => {
      if (!videoId) return [];
      if (!YOUTUBE_API_KEY) {
        console.error('[useYouTubeComments] No API key configured');
        return [];
      }

      const response = await fetch(
        `https://www.googleapis.com/youtube/v3/commentThreads?part=snippet&videoId=${videoId}&maxResults=100&order=relevance&key=${YOUTUBE_API_KEY}`
      );
      
      const data = await response.json();
      
      if (data.error) {
        console.error('[useYouTubeComments] API error:', data.error);
        // Comments might be disabled for this video
        if (data.error.errors?.[0]?.reason === 'commentsDisabled') {
          return [];
        }
        throw new Error(data.error.message);
      }

      if (!data.items) return [];

      return data.items.map((item: any) => {
        const snippet = item.snippet.topLevelComment.snippet;
        return {
          commentId: item.id,
          authorDisplayName: snippet.authorDisplayName,
          authorProfileImageUrl: snippet.authorProfileImageUrl,
          textDisplay: snippet.textDisplay,
          textOriginal: snippet.textOriginal,
          likeCount: snippet.likeCount,
          publishedAt: snippet.publishedAt,
          totalReplyCount: item.snippet.totalReplyCount,
        };
      });
    },
    enabled: enabled && !!videoId && !!YOUTUBE_API_KEY,
    staleTime: 1000 * 60 * 30, // 30 minutes
    retry: false,
  });
};
