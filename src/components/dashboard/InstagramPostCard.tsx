import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Heart, MessageCircle, Share2, Bookmark, Eye, Users, Image, Video, Layers } from 'lucide-react';
import type { InstagramPost } from '@/hooks/useInstagramInsights';

interface InstagramPostCardProps {
  post: InstagramPost;
  averageImpact: number;
}

const formatNumber = (num: number): string => {
  if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
  if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
  return num.toString();
};

const getMediaIcon = (type: string) => {
  switch (type) {
    case 'REEL':
    case 'VIDEO':
      return <Video className="h-3 w-3" />;
    case 'CAROUSEL_ALBUM':
      return <Layers className="h-3 w-3" />;
    default:
      return <Image className="h-3 w-3" />;
  }
};

const getMediaLabel = (type: string) => {
  switch (type) {
    case 'REEL': return 'Reel';
    case 'VIDEO': return 'Video';
    case 'CAROUSEL_ALBUM': return 'Carrusel';
    default: return 'Imagen';
  }
};

const getImpactBadge = (level: string) => {
  switch (level) {
    case 'alto':
      return (
        <Badge className="bg-green-500/20 text-green-400 border-green-500/30 text-[10px]">
          Alto impacto
        </Badge>
      );
    case 'medio':
      return (
        <Badge className="bg-yellow-500/20 text-yellow-400 border-yellow-500/30 text-[10px]">
          Impacto medio
        </Badge>
      );
    default:
      return (
        <Badge className="bg-red-500/20 text-red-400 border-red-500/30 text-[10px]">
          Bajo impacto
        </Badge>
      );
  }
};

const InstagramPostCard = ({ post, averageImpact }: InstagramPostCardProps) => {
  const formattedDate = new Date(post.timestamp).toLocaleDateString('es-ES', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  });

  // Truncate caption
  const truncatedCaption = post.caption.length > 80 
    ? post.caption.substring(0, 80) + '...' 
    : post.caption;

  return (
    <Card className="border-border bg-card/50 hover:bg-card transition-colors group">
      <CardContent className="p-4">
        {/* Header: Media type + Impact badge + Date */}
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="text-[10px] flex items-center gap-1 text-pink-400 border-pink-500/30">
              {getMediaIcon(post.mediaType)}
              {getMediaLabel(post.mediaType)}
            </Badge>
            {getImpactBadge(post.impactLevel)}
          </div>
          <span className="text-[10px] text-muted-foreground">{formattedDate}</span>
        </div>

        {/* Caption */}
        {truncatedCaption && (
          <p className="text-xs text-muted-foreground mb-3 line-clamp-2">
            {truncatedCaption}
          </p>
        )}

        {/* Metrics Grid */}
        <div className="grid grid-cols-4 gap-2 mb-3">
          <div className="flex flex-col items-center p-2 bg-muted/30 rounded">
            <Heart className="h-3.5 w-3.5 text-red-400 mb-1" />
            <span className="text-xs font-medium">{formatNumber(post.likes)}</span>
          </div>
          <div className="flex flex-col items-center p-2 bg-muted/30 rounded">
            <MessageCircle className="h-3.5 w-3.5 text-blue-400 mb-1" />
            <span className="text-xs font-medium">{formatNumber(post.comments)}</span>
          </div>
          <div className="flex flex-col items-center p-2 bg-muted/30 rounded">
            <Share2 className="h-3.5 w-3.5 text-green-400 mb-1" />
            <span className="text-xs font-medium">{formatNumber(post.shares)}</span>
          </div>
          <div className="flex flex-col items-center p-2 bg-muted/30 rounded">
            <Bookmark className="h-3.5 w-3.5 text-yellow-400 mb-1" />
            <span className="text-xs font-medium">{formatNumber(post.saved)}</span>
          </div>
        </div>

        {/* Bottom stats */}
        <div className="flex items-center justify-between pt-2 border-t border-border">
          <div className="flex items-center gap-3">
            {/* Engagement Rate */}
            <div className="flex items-center gap-1">
              <Users className="h-3 w-3 text-muted-foreground" />
              <span className="text-[10px] text-muted-foreground">
                {post.engagementRate}% eng
              </span>
            </div>
            {/* Reach */}
            {post.reach > 0 && (
              <div className="flex items-center gap-1">
                <Eye className="h-3 w-3 text-muted-foreground" />
                <span className="text-[10px] text-muted-foreground">
                  {formatNumber(post.reach)} alcance
                </span>
              </div>
            )}
          </div>
          
          {/* Impact Score */}
          <div className="text-right">
            <span className="text-xs font-semibold text-foreground">
              {formatNumber(post.impactScore)}
            </span>
            <span className="text-[10px] text-muted-foreground ml-1">pts</span>
          </div>
        </div>

        {/* Link to post */}
        <a 
          href={post.permalink} 
          target="_blank" 
          rel="noopener noreferrer"
          className="text-[10px] text-pink-400 hover:text-pink-300 mt-2 block text-center opacity-0 group-hover:opacity-100 transition-opacity"
        >
          Ver en Instagram →
        </a>
      </CardContent>
    </Card>
  );
};

export default InstagramPostCard;