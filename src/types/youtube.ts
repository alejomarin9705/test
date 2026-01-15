export interface YouTubeVideo {
  videoId: string;
  title: string;
  description: string;
  publishedAt: string;
  thumbnail: string;
  channelTitle: string;
}

export interface YouTubeVideoWithStats extends YouTubeVideo {
  viewCount: number;
  likeCount: number;
  commentCount: number;
  duration: string;
  isShort: boolean;
  isRecent: boolean;
  relevanceScore: number;
}

export interface VideoFilterConfig {
  includeKeywords: string[];
  excludeKeywords: string[];
  maxAgeDays: number;
  minComments: number;
}

export interface YouTubeComment {
  commentId: string;
  authorDisplayName: string;
  authorProfileImageUrl: string;
  textDisplay: string;
  textOriginal: string;
  likeCount: number;
  publishedAt: string;
  totalReplyCount: number;
  sentiment?: 'positivo' | 'negativo' | 'neutral';
}

export interface SentimentAnalysisResult {
  comments: YouTubeComment[];
  summary: {
    positivo: number;
    negativo: number;
    neutral: number;
    total: number;
  };
}
