import { useQuery } from '@tanstack/react-query';
import { usePolitician } from '@/contexts/PoliticianContext';
import { YouTubeVideoWithStats } from '@/types/youtube';

const YOUTUBE_API_KEY = import.meta.env.VITE_YOUTUBE_API_KEY;

const INCLUDE_KEYWORDS = ['discurso', 'entrevista', 'debate', 'noticia', 'spot', 'campaña', 'propuesta', 'mensaje', 'oficial', 'envivo', 'live'];
const EXCLUDE_KEYWORDS = ['reaction', 'video reacción', 'unboxing', 'gameplay', 'cover', 'remix', 'parodia'];

// Parse ISO 8601 duration to seconds
const parseDuration = (duration: string): number => {
  const match = duration.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
  if (!match) return 0;
  const hours = parseInt(match[1] || '0', 10);
  const minutes = parseInt(match[2] || '0', 10);
  const seconds = parseInt(match[3] || '0', 10);
  return hours * 3600 + minutes * 60 + seconds;
};

// Check if video was published within X days
const isWithinDays = (publishedAt: string, days: number): boolean => {
  const publishDate = new Date(publishedAt);
  const now = new Date();
  const diffTime = now.getTime() - publishDate.getTime();
  const diffDays = diffTime / (1000 * 60 * 60 * 24);
  return diffDays <= days;
};

// Extract channel ID from URL
const extractChannelId = (url: string): string | null => {
  if (!url) return null;
  
  // Format: /channel/UCZuPJZ2kGFdlbQu1qotZaHw
  const channelIdMatch = url.match(/\/channel\/([^/?]+)/);
  if (channelIdMatch) return channelIdMatch[1];
  
  return null;
};

// Extract handle from URL
const extractHandle = (url: string): string | null => {
  if (!url) return null;
  
  const handleMatch = url.match(/@([^/?]+)/);
  if (handleMatch) return handleMatch[1];
  
  const legacyMatch = url.match(/\/(c|user)\/([^/?]+)/);
  if (legacyMatch) return legacyMatch[2];
  
  return null;
};

export const useYouTubeVideos = (politicianId: string | null) => {
  const { politicianSources, currentPolitician } = usePolitician();
  
  const youtubeSource = politicianSources.find(
    (source) => source.politician_id === politicianId && source.platform === 'youtube'
  );
  
  const politicianName = currentPolitician?.name || '';

  return useQuery({
    queryKey: ['youtube-videos', politicianId, youtubeSource?.url],
    queryFn: async (): Promise<YouTubeVideoWithStats[]> => {
      if (!youtubeSource?.url) {
        console.log('[useYouTubeVideos] No YouTube source found');
        return [];
      }

      if (!YOUTUBE_API_KEY) {
        console.error('[useYouTubeVideos] No API key configured');
        return [];
      }

      // Step 1: Get channel ID (either directly or via handle lookup)
      let channelId = extractChannelId(youtubeSource.url);
      
      if (!channelId) {
        const handle = extractHandle(youtubeSource.url);
        if (handle) {
          // Fetch channel ID from handle
          const channelResponse = await fetch(
            `https://www.googleapis.com/youtube/v3/channels?part=id&forHandle=${handle}&key=${YOUTUBE_API_KEY}`
          );
          const channelData = await channelResponse.json();
          
          if (channelData.items && channelData.items.length > 0) {
            channelId = channelData.items[0].id;
          }
        }
      }

      if (!channelId) {
        console.log('[useYouTubeVideos] Could not determine channel ID');
        return [];
      }

      console.log('[useYouTubeVideos] Channel ID:', channelId);

      // Step 2: Convert channel ID to uploads playlist ID (UC... -> UU...)
      const uploadsPlaylistId = channelId.replace(/^UC/, 'UU');

      // Step 3: Fetch videos from uploads playlist
      const playlistResponse = await fetch(
        `https://www.googleapis.com/youtube/v3/playlistItems?part=snippet,contentDetails&playlistId=${uploadsPlaylistId}&maxResults=20&key=${YOUTUBE_API_KEY}`
      );
      const playlistData = await playlistResponse.json();

      if (!playlistData.items || playlistData.items.length === 0) {
        console.log('[useYouTubeVideos] No videos found in playlist');
        return [];
      }

      // Step 4: Get video IDs
      const videoIds = playlistData.items.map((item: any) => item.contentDetails.videoId).join(',');

      // Step 5: Fetch video statistics and content details
      const videosResponse = await fetch(
        `https://www.googleapis.com/youtube/v3/videos?part=statistics,contentDetails,snippet&id=${videoIds}&key=${YOUTUBE_API_KEY}`
      );
      const videosData = await videosResponse.json();

      if (!videosData.items) {
        console.log('[useYouTubeVideos] No video details found');
        return [];
      }

      // Step 6: Map and filter videos
      const videos: YouTubeVideoWithStats[] = videosData.items.map((item: any) => {
        const durationSeconds = parseDuration(item.contentDetails.duration);
        const isShort = durationSeconds < 60;
        const isRecent = isWithinDays(item.snippet.publishedAt, 90);
        
        return {
          videoId: item.id,
          title: item.snippet.title,
          description: item.snippet.description,
          publishedAt: item.snippet.publishedAt,
          thumbnail: item.snippet.thumbnails?.medium?.url || item.snippet.thumbnails?.default?.url || '',
          channelTitle: item.snippet.channelTitle,
          viewCount: parseInt(item.statistics.viewCount || '0', 10),
          likeCount: parseInt(item.statistics.likeCount || '0', 10),
          commentCount: parseInt(item.statistics.commentCount || '0', 10),
          duration: item.contentDetails.duration,
          isShort,
          isRecent,
          relevanceScore: 0,
        };
      });

      // Step 7: Filter relevant videos
      const filteredVideos = videos.filter((video) => {
        const titleLower = video.title.toLowerCase();
        
        // Exclude shorts
        if (video.isShort) return false;
        
        // Exclude if contains banned keywords
        if (EXCLUDE_KEYWORDS.some(k => titleLower.includes(k))) return false;
        
        // Include if contains politician name
        if (politicianName && titleLower.includes(politicianName.toLowerCase())) return true;
        
        // Include if contains political keywords
        if (INCLUDE_KEYWORDS.some(k => titleLower.includes(k))) return true;
        
        // Include if recent (< 60 days)
        if (isWithinDays(video.publishedAt, 60)) return true;
        
        return false;
      });

      // Step 8: Sort by date (newest first), then by comments
      filteredVideos.sort((a, b) => {
        const dateA = new Date(a.publishedAt).getTime();
        const dateB = new Date(b.publishedAt).getTime();
        if (dateB !== dateA) return dateB - dateA;
        return b.commentCount - a.commentCount;
      });

      console.log('[useYouTubeVideos] Filtered videos:', filteredVideos.length);
      return filteredVideos;
    },
    enabled: !!politicianId && !!youtubeSource?.url && !!YOUTUBE_API_KEY,
    staleTime: 1000 * 60 * 30, // 30 minutes
    retry: false,
  });
};
