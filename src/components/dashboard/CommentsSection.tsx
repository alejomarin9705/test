import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Youtube, ExternalLink, Check, Loader2, Smile, Meh, Frown, ThumbsUp, MessageSquare } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { es } from 'date-fns/locale';
import { useSaveCorrection } from '@/hooks/useSaveCorrection';
import { useAnalysis } from '@/contexts/AnalysisContext';
import { YouTubeComment } from '@/types/youtube';

type FilterType = 'todos' | 'positivo' | 'negativo' | 'neutral';

const CommentsSection = () => {
  const { analysisResult } = useAnalysis();
  const { saveCorrection, isLoading } = useSaveCorrection();
  const [correctedComments, setCorrectedComments] = useState<Set<string>>(new Set());
  const [correctingId, setCorrectingId] = useState<string | null>(null);
  const [filter, setFilter] = useState<FilterType>('todos');

  const comments = analysisResult?.comments || [];

  const filteredComments = filter === 'todos' 
    ? comments 
    : comments.filter((c) => c.sentiment === filter);

  const getSentimentBadge = (sentiment?: string) => {
    switch (sentiment) {
      case 'positivo':
        return (
          <Badge className="bg-emerald-500/20 text-emerald-400 border-emerald-500/30 gap-1">
            <Smile className="h-3 w-3" /> Positivo
          </Badge>
        );
      case 'negativo':
        return (
          <Badge className="bg-red-500/20 text-red-400 border-red-500/30 gap-1">
            <Frown className="h-3 w-3" /> Negativo
          </Badge>
        );
      case 'neutral':
      default:
        return (
          <Badge className="bg-muted text-muted-foreground border-border gap-1">
            <Meh className="h-3 w-3" /> Neutral
          </Badge>
        );
    }
  };

  const handleCorrection = async (comment: YouTubeComment) => {
    setCorrectingId(comment.commentId);
    const success = await saveCorrection(
      comment.textOriginal,
      'negativo',
      'positivo'
    );
    if (success) {
      setCorrectedComments(prev => new Set(prev).add(comment.commentId));
    }
    setCorrectingId(null);
  };

  // Empty state when no analysis
  if (!analysisResult || comments.length === 0) {
    return (
      <Card className="border-border bg-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MessageSquare className="h-5 w-5 text-primary" />
            <span>Conversación Reciente</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <MessageSquare className="h-12 w-12 text-muted-foreground/30 mb-4" />
            <p className="text-muted-foreground text-sm">
              Selecciona un video y analiza los comentarios para verlos aquí
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-border bg-card">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <MessageSquare className="h-5 w-5 text-primary" />
          <span>Conversación Reciente</span>
          <Badge variant="secondary" className="font-normal ml-auto">
            {filteredComments.length} de {comments.length} comentarios
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Sentiment Filters */}
        <div className="flex flex-wrap gap-2">
          {(['todos', 'positivo', 'neutral', 'negativo'] as FilterType[]).map((filterType) => (
            <Button
              key={filterType}
              variant={filter === filterType ? 'default' : 'outline'}
              size="sm"
              onClick={() => setFilter(filterType)}
              className="text-xs"
            >
              {filterType === 'todos' && 'Todos'}
              {filterType === 'positivo' && (
                <>
                  <Smile className="h-3 w-3 mr-1" /> Positivo
                </>
              )}
              {filterType === 'neutral' && (
                <>
                  <Meh className="h-3 w-3 mr-1" /> Neutral
                </>
              )}
              {filterType === 'negativo' && (
                <>
                  <Frown className="h-3 w-3 mr-1" /> Negativo
                </>
              )}
            </Button>
          ))}
        </div>

        {/* Comments List */}
        <div className="space-y-3 max-h-[500px] overflow-y-auto">
          {filteredComments.map((comment) => {
            const isCorrected = correctedComments.has(comment.commentId);
            const isCorrecting = correctingId === comment.commentId;
            const displaySentiment = isCorrected ? 'positivo' : comment.sentiment;

            return (
              <div
                key={comment.commentId}
                className="rounded-lg border border-border bg-secondary/30 p-4 transition-colors hover:bg-secondary/50"
              >
                <div className="mb-2 flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <img
                      src={comment.authorProfileImageUrl}
                      alt={comment.authorDisplayName}
                      className="h-6 w-6 rounded-full"
                    />
                    <span className="text-sm font-medium">{comment.authorDisplayName}</span>
                    <span className="text-xs text-muted-foreground">
                      {formatDistanceToNow(new Date(comment.publishedAt), { addSuffix: true, locale: es })}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    {getSentimentBadge(displaySentiment)}

                    {/* Correction button for negative comments */}
                    {comment.sentiment === 'negativo' && !isCorrected && (
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-7 px-2 text-xs text-muted-foreground hover:text-emerald-400 hover:bg-emerald-500/10"
                        onClick={() => handleCorrection(comment)}
                        disabled={isCorrecting}
                      >
                        {isCorrecting ? (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        ) : (
                          <>
                            <ThumbsUp className="h-3 w-3 mr-1" />
                            No es negativo
                          </>
                        )}
                      </Button>
                    )}

                    {/* Corrected indicator */}
                    {isCorrected && (
                      <Badge variant="outline" className="bg-emerald-500/10 text-emerald-400 border-emerald-500/30 text-xs">
                        <Check className="h-3 w-3 mr-1" /> Corregido
                      </Badge>
                    )}
                  </div>
                </div>
                <p className="text-sm leading-relaxed">{comment.textOriginal}</p>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
};

export default CommentsSection;
