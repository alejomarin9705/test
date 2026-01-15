import { useState, useEffect, useRef } from "react";
import { formatDistanceToNow } from "date-fns";
import { es } from "date-fns/locale";
import { Video, MessageSquare, Eye, Loader2, AlertCircle, Smile, Meh, Frown, ThumbsUp } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { usePolitician } from "@/contexts/PoliticianContext";
import { useAnalysis } from "@/contexts/AnalysisContext";
import { useYouTubeVideos } from "@/hooks/useYouTubeVideos";
import { useYouTubeComments } from "@/hooks/useYouTubeComments";
import { useAnalyzeComments } from "@/hooks/useAnalyzeComments";
import { useSaveCorrection } from "@/hooks/useSaveCorrection";
import { YouTubeVideoWithStats, YouTubeComment } from "@/types/youtube";

const formatNumber = (num: number): string => {
  if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
  if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
  return num.toString();
};

const SentimentBadge = ({ sentiment }: { sentiment?: string }) => {
  switch (sentiment) {
    case "positivo":
      return (
        <Badge className="bg-emerald-500/20 text-emerald-400 border-emerald-500/30 gap-1">
          <Smile className="h-3 w-3" /> Positivo
        </Badge>
      );
    case "negativo":
      return (
        <Badge className="bg-red-500/20 text-red-400 border-red-500/30 gap-1">
          <Frown className="h-3 w-3" /> Negativo
        </Badge>
      );
    case "neutral":
    default:
      return (
        <Badge className="bg-muted text-muted-foreground border-border gap-1">
          <Meh className="h-3 w-3" /> Neutral
        </Badge>
      );
  }
};

type FilterType = "todos" | "positivo" | "negativo" | "neutral";

const YouTubeVideoSelector = () => {
  const { currentPolitician } = usePolitician();
  const { setAnalysisResult, setSelectedVideoInfo } = useAnalysis();
  const [selectedVideoId, setSelectedVideoId] = useState<string | null>(null);
  const [isLoadingComments, setIsLoadingComments] = useState(false);
  const [filter, setFilter] = useState<FilterType>("todos");
  const [correctedIds, setCorrectedIds] = useState<Set<string>>(new Set());
  const [sampleSize, setSampleSize] = useState<number>(30);
  const { saveCorrection, isLoading: isSavingCorrection } = useSaveCorrection();
  const hasTriedAnalysis = useRef(false);

  const { data: videos, isLoading: videosLoading, error: videosError } = useYouTubeVideos(currentPolitician?.id || null);
  const { data: comments, isLoading: commentsLoading } = useYouTubeComments(selectedVideoId, isLoadingComments);
  const { analyzeComments, isAnalyzing, error: analyzeError, result: analysisResult, reset } = useAnalyzeComments();

  const selectedVideo = videos?.find((v) => v.videoId === selectedVideoId);

  // Publicar el resultado al contexto global cuando cambie
  useEffect(() => {
    setAnalysisResult(analysisResult);
  }, [analysisResult, setAnalysisResult]);

  // Reset el ref cuando cambia el video
  useEffect(() => {
    hasTriedAnalysis.current = false;
  }, [selectedVideoId]);

  const handleAnalyzeSentiment = async () => {
    if (selectedVideoId) {
      hasTriedAnalysis.current = false; // Reset para permitir nuevo intento
      if (comments && comments.length > 0 && !analysisResult) {
        const samplesToAnalyze = comments.slice(0, sampleSize);
        await analyzeComments(samplesToAnalyze);
      } else if (!comments || comments.length === 0) {
        setIsLoadingComments(true);
      }
    }
  };

  // Cuando los comentarios se cargan y el usuario pidió análisis, ejecutar automáticamente
  useEffect(() => {
    if (
      isLoadingComments &&
      comments &&
      comments.length > 0 &&
      !analysisResult &&
      !isAnalyzing &&
      !hasTriedAnalysis.current
    ) {
      hasTriedAnalysis.current = true;
      const samplesToAnalyze = comments.slice(0, sampleSize);
      analyzeComments(samplesToAnalyze);
    }
  }, [comments, isLoadingComments, analysisResult, isAnalyzing, analyzeComments, sampleSize]);

  const commentsToDisplay = analysisResult?.comments || comments || [];

  const filteredComments =
    filter === "todos" ? commentsToDisplay : commentsToDisplay.filter((c) => c.sentiment === filter);

  if (videosLoading) {
    return (
      <Card className="border-border/50 bg-card/50 backdrop-blur-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Video className="h-5 w-5 text-primary" />
            Videos detectados para análisis Youtube
          </CardTitle>
        </CardHeader>
        <CardContent className="flex items-center justify-center py-8">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </CardContent>
      </Card>
    );
  }

  if (videosError) {
    return (
      <Card className="border-border/50 bg-card/50 backdrop-blur-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Video className="h-5 w-5 text-primary" />
            Videos detectados para análisis Youtube
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-2 text-destructive">
            <AlertCircle className="h-4 w-4" />
            <span className="text-sm">Error al cargar videos</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!videos || videos.length === 0) {
    return (
      <Card className="border-border/50 bg-card/50 backdrop-blur-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Video className="h-5 w-5 text-primary" />
            Videos detectados para análisis Youtube
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">No se encontraron videos musicales recientes para analizar.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-border/50 bg-card/50 backdrop-blur-sm">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          <Video className="h-5 w-5 text-primary" />
          Videos detectados para análisis Youtube
          <Badge variant="secondary" className="ml-auto">
            {videos.length} videos
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Video Selector Dropdown */}
        <Select
          value={selectedVideoId || ""}
          onValueChange={(value) => {
            setSelectedVideoId(value);
            setIsLoadingComments(false);
            reset();
            setFilter("todos");
            setCorrectedIds(new Set());
            // Guardar info del video seleccionado en el contexto
            const video = videos?.find((v) => v.videoId === value);
            if (video) {
              setSelectedVideoInfo({
                videoId: video.videoId,
                title: video.title,
                viewCount: video.viewCount,
                commentCount: video.commentCount,
              });
            }
          }}
        >
          <SelectTrigger className="w-full bg-background">
            <SelectValue placeholder="Selecciona un video para analizar" />
          </SelectTrigger>
          <SelectContent className="bg-popover border-border max-h-[300px]">
            {videos.map((video: YouTubeVideoWithStats) => (
              <SelectItem key={video.videoId} value={video.videoId} className="cursor-pointer">
                <div className="flex items-center gap-3 py-1">
                  <img
                    src={video.thumbnail}
                    alt={video.title}
                    className="h-10 w-16 rounded object-cover flex-shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate max-w-[250px]">{video.title}</p>
                    <p className="text-xs text-muted-foreground">
                      {formatDistanceToNow(new Date(video.publishedAt), { addSuffix: true, locale: es })}
                    </p>
                  </div>
                </div>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {/* Selected Video Details */}
        {selectedVideo && (
          <div className="rounded-lg border border-border/50 bg-background/50 p-4 space-y-4">
            <div className="flex gap-4">
              <img
                src={selectedVideo.thumbnail}
                alt={selectedVideo.title}
                className="h-24 w-40 rounded-lg object-cover flex-shrink-0"
              />
              <div className="flex-1 min-w-0">
                <h4 className="font-medium text-foreground line-clamp-2">{selectedVideo.title}</h4>
                <p className="text-sm text-muted-foreground mt-1">
                  {formatDistanceToNow(new Date(selectedVideo.publishedAt), { addSuffix: true, locale: es })}
                </p>
                <div className="flex items-center gap-4 mt-2">
                  <span className="flex items-center gap-1 text-xs text-muted-foreground">
                    <Eye className="h-3 w-3" />
                    {formatNumber(selectedVideo.viewCount)}
                  </span>
                  <span className="flex items-center gap-1 text-xs text-muted-foreground">
                    <MessageSquare className="h-3 w-3" />
                    {formatNumber(selectedVideo.commentCount)} comentarios
                  </span>
                </div>
                {selectedVideo.isRecent && (
                  <Badge variant="outline" className="mt-2 text-xs">
                    Reciente
                  </Badge>
                )}
              </div>
            </div>

            {/* Sample Size Selector and Analyze Button */}
            <div className="flex gap-2 items-center">
              <Select value={sampleSize.toString()} onValueChange={(v) => setSampleSize(Number(v))}>
                <SelectTrigger className="w-[140px] bg-background">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-popover border-border">
                  <SelectItem value="10">10 comentarios</SelectItem>
                  <SelectItem value="25">25 comentarios</SelectItem>
                  <SelectItem value="30">30 comentarios</SelectItem>
                  <SelectItem value="50">50 comentarios</SelectItem>
                  <SelectItem value="100">100 comentarios</SelectItem>
                </SelectContent>
              </Select>
              <Button
                onClick={handleAnalyzeSentiment}
                disabled={isAnalyzing || (isLoadingComments && commentsLoading)}
                className="flex-1"
              >
                {isAnalyzing ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Analizando... (10-30s)
                  </>
                ) : isLoadingComments && commentsLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Cargando...
                  </>
                ) : (
                  <>
                    <MessageSquare className="mr-2 h-4 w-4" />
                    Analizar sentimiento
                  </>
                )}
              </Button>
            </div>
            {comments && comments.length > sampleSize && !analysisResult && (
              <p className="text-xs text-muted-foreground">
                Se analizarán {sampleSize} de {comments.length} comentarios disponibles
              </p>
            )}

            {analyzeError && (
              <div className="rounded-lg border border-destructive/30 bg-destructive/10 p-3 space-y-2">
                <div className="flex items-center gap-2 text-destructive text-sm">
                  <AlertCircle className="h-4 w-4" />
                  {analyzeError}
                </div>
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={handleAnalyzeSentiment}
                  className="w-full"
                >
                  Reintentar análisis
                </Button>
              </div>
            )}

            {/* Sentiment Summary */}
            {analysisResult && (
              <div className="rounded-lg border border-border/50 bg-muted/30 p-4 space-y-3">
                <h5 className="text-sm font-medium text-foreground flex items-center gap-2">
                  📊 Análisis de {analysisResult.summary.total} comentarios
                </h5>

                {/* Summary Stats */}
                <div className="flex flex-wrap gap-3">
                  <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/20">
                    <Smile className="h-4 w-4 text-emerald-400" />
                    <span className="text-sm text-emerald-400 font-medium">
                      {analysisResult.summary.positivo} (
                      {Math.round((analysisResult.summary.positivo / analysisResult.summary.total) * 100)}%)
                    </span>
                  </div>
                  <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-muted border border-border">
                    <Meh className="h-4 w-4 text-muted-foreground" />
                    <span className="text-sm text-muted-foreground font-medium">
                      {analysisResult.summary.neutral} (
                      {Math.round((analysisResult.summary.neutral / analysisResult.summary.total) * 100)}%)
                    </span>
                  </div>
                  <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-red-500/10 border border-red-500/20">
                    <Frown className="h-4 w-4 text-red-400" />
                    <span className="text-sm text-red-400 font-medium">
                      {analysisResult.summary.negativo} (
                      {Math.round((analysisResult.summary.negativo / analysisResult.summary.total) * 100)}%)
                    </span>
                  </div>
                </div>

                {/* Progress Bar */}
                <div className="h-2 rounded-full bg-muted overflow-hidden flex">
                  <div
                    className="bg-emerald-500 transition-all"
                    style={{ width: `${(analysisResult.summary.positivo / analysisResult.summary.total) * 100}%` }}
                  />
                  <div
                    className="bg-muted-foreground/30 transition-all"
                    style={{ width: `${(analysisResult.summary.neutral / analysisResult.summary.total) * 100}%` }}
                  />
                  <div
                    className="bg-red-500 transition-all"
                    style={{ width: `${(analysisResult.summary.negativo / analysisResult.summary.total) * 100}%` }}
                  />
                </div>

              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default YouTubeVideoSelector;
