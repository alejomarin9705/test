import { useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import {
  Instagram,
  Loader2,
  RefreshCw,
  LogOut,
  AlertTriangle,
  Heart,
  MessageCircle,
  Share2,
  Bookmark,
  Eye,
  TrendingUp,
  Image,
  Video,
  Layers,
  ExternalLink,
  MessageSquare,
  HelpCircle,
  Sparkles,
} from "lucide-react";
import { useInstagramAuth } from "@/hooks/useInstagramAuth";
import { useInstagramInsights } from "@/hooks/useInstagramInsights";
import { useInstagramCommentAnalysis } from "@/hooks/useInstagramCommentAnalysis";
import { useInstagramAnalysis } from "@/contexts/InstagramAnalysisContext";
import { usePolitician } from "@/contexts/PoliticianContext";
import { supabase } from "@/integrations/supabase/client";
import { InstagramCarouselPreview } from "./InstagramCarouselPreview";

// Utility functions
const formatNumber = (num: number): string => {
  if (num >= 1000000) return (num / 1000000).toFixed(1) + "M";
  if (num >= 1000) return (num / 1000).toFixed(1) + "K";
  return num.toString();
};

const getMediaIcon = (type: string) => {
  switch (type?.toUpperCase()) {
    case "VIDEO":
    case "REELS":
      return <Video className="h-4 w-4" />;
    case "CAROUSEL_ALBUM":
      return <Layers className="h-4 w-4" />;
    default:
      return <Image className="h-4 w-4" />;
  }
};

const getMediaLabel = (type: string): string => {
  switch (type?.toUpperCase()) {
    case "VIDEO":
      return "Video";
    case "REELS":
      return "Reel";
    case "CAROUSEL_ALBUM":
      return "Carrusel";
    default:
      return "Imagen";
  }
};

const getImpactBadge = (level: string) => {
  switch (level) {
    case "alto":
      return <Badge className="bg-green-500/20 text-green-400 border-green-500/30">Alto</Badge>;
    case "medio":
      return <Badge className="bg-yellow-500/20 text-yellow-400 border-yellow-500/30">Medio</Badge>;
    default:
      return <Badge className="bg-red-500/20 text-red-400 border-red-500/30">Bajo</Badge>;
  }
};

const formatDate = (timestamp: string): string => {
  const date = new Date(timestamp);
  const now = new Date();
  const diffDays = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24));

  if (diffDays === 0) return "Hoy";
  if (diffDays === 1) return "Ayer";
  if (diffDays < 7) return `Hace ${diffDays} días`;
  if (diffDays < 30) return `Hace ${Math.floor(diffDays / 7)} sem`;
  return date.toLocaleDateString("es-ES", { day: "numeric", month: "short", year: "numeric" });
};

const getRatioInterpretation = (ratio: number) => {
  if (ratio < 2) {
    return { label: "Baja conversación", className: "text-red-400" };
  } else if (ratio <= 5) {
    return { label: "Normal", className: "text-yellow-400" };
  } else {
    return { label: "Alta conversación", className: "text-green-400" };
  }
};

// Reusable MetricCard component with tooltip
interface MetricCardProps {
  icon: React.ReactNode;
  value: string | number | React.ReactNode;
  label: string;
  tooltip?: string;
  subLabel?: React.ReactNode;
}

const MetricCard = ({ icon, value, label, tooltip, subLabel }: MetricCardProps) => (
  <TooltipProvider>
    <Tooltip>
      <TooltipTrigger asChild>
        <div className="bg-muted/30 rounded-lg p-2 sm:p-3 text-center cursor-pointer">
          {icon}
          <p className="text-base sm:text-lg font-semibold">{value}</p>
          <p className="text-[10px] sm:text-xs text-muted-foreground line-clamp-1">{label}</p>
          {subLabel}
        </div>
      </TooltipTrigger>
      <TooltipContent className="max-w-[220px] text-center">
        <p className="text-sm">{tooltip}</p>
      </TooltipContent>
    </Tooltip>
  </TooltipProvider>
);

const InstagramInsightsCard = () => {
  const { selectedPostId, setSelectedPostId } = useInstagramAnalysis();
  const { currentPolitician } = usePolitician();

  const { connected, username, isLoading: authLoading, tokenExpired, connect, disconnect } = useInstagramAuth();

  // Only fetch insights when we know for sure the connection status AND we're connected
  const shouldFetchInsights = !authLoading && connected && !tokenExpired;

  const {
    data,
    posts,
    summary,
    followersCount,
    isLoading: insightsLoading,
    isError,
    error,
    refetch,
  } = useInstagramInsights(shouldFetchInsights);

  const { fetchAndAnalyzeComments, isAnalyzing, error: analysisError, analysisResult } = useInstagramCommentAnalysis();

  const selectedPost = posts.find((p) => p.id === selectedPostId);

  // Function to handle analyze comments
  const handleAnalyzeComments = async () => {
    if (!selectedPost || !currentPolitician?.id) return;

    try {
      // Get the access token from the database
      // Note: access_token column exists in DB but not in TypeScript types
      const { data: sourceData } = await supabase
        .from("politician_sources")
        .select("*")
        .eq("politician_id", currentPolitician.id)
        .eq("platform", "instagram")
        .maybeSingle();

      const accessToken = (sourceData as any)?.access_token;
      if (accessToken) {
        await fetchAndAnalyzeComments(selectedPost.id, accessToken);
      }
    } catch (err) {
      console.error("Error getting access token:", err);
    }
  };

  // Loading state
  if (authLoading) {
    return (
      <Card className="border-border bg-card">
        <CardContent className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-pink-500" />
        </CardContent>
      </Card>
    );
  }

  // Not connected state
  if (!connected || tokenExpired) {
    return (
      <Card className="border-border bg-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Instagram className="h-5 w-5 text-pink-500" />
            Instagram
            {tokenExpired && (
              <Badge variant="outline" className="ml-2 border-yellow-500/50 text-yellow-500">
                <AlertTriangle className="h-3 w-3 mr-1" />
                Token expirado
              </Badge>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col items-center justify-center py-8 text-center">
            <div className="relative mb-6">
              <div className="flex h-20 w-20 items-center justify-center rounded-full bg-pink-500/10 border-2 border-dashed border-pink-500/30">
                <Instagram className="h-10 w-10 text-pink-500/50" />
              </div>
            </div>

            <h3 className="text-lg font-medium text-foreground mb-2">
              {tokenExpired ? "Reconectar Instagram" : "Conectar Instagram"}
            </h3>

            <p className="mb-6 text-muted-foreground max-w-sm">
              {tokenExpired
                ? "Tu sesión de Instagram ha expirado. Reconecta para continuar viendo tus insights."
                : "Conecta tu cuenta de Instagram Business para ver métricas de engagement, impacto y rendimiento de tus publicaciones."}
            </p>

            <div className="mb-6 space-y-2 text-left bg-muted/30 rounded-lg p-4 w-full max-w-xs">
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-3">
                Datos que analizaremos:
              </p>
              <ul className="space-y-1 text-sm text-muted-foreground">
                <li>• Engagement rate por publicación</li>
                <li>• Impact score de contenido</li>
                <li>• Mejor formato (Reels, Imágenes, Carrusel)</li>
                <li>• Likes, comentarios, compartidos y guardados</li>
              </ul>
            </div>

            <Button
              onClick={connect}
              className="bg-gradient-to-r from-pink-500 to-purple-500 hover:from-pink-600 hover:to-purple-600"
            >
              <Instagram className="mr-2 h-4 w-4" />
              {tokenExpired ? "Reconectar Instagram" : "Conectar Instagram"}
            </Button>

            <p className="text-xs text-muted-foreground mt-4 max-w-xs">
              Requiere cuenta de Instagram Business o Creator vinculada a una página de Facebook.
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  // Connected state - show insights
  return (
    <div className="space-y-6">
      {/* Header Card */}
      <Card className="border-border bg-card">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2 text-lg">
              <Instagram className="h-5 w-5 text-pink-500" />
              Instagram
              <Badge className="bg-green-500/20 text-green-400 border-green-500/30 text-xs">Conectado</Badge>
            </CardTitle>
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="sm" onClick={() => refetch()} disabled={insightsLoading}>
                <RefreshCw className={`h-4 w-4 ${insightsLoading ? "animate-spin" : ""}`} />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={disconnect}
                className="text-muted-foreground hover:text-destructive"
              >
                <LogOut className="h-4 w-4" />
              </Button>
            </div>
          </div>
          {username && <p className="text-sm text-muted-foreground">@{username}</p>}
        </CardHeader>
      </Card>

      {/* Loading insights */}
      {insightsLoading && (
        <Card className="border-border bg-card">
          <CardContent className="flex items-center justify-center py-12">
            <div className="text-center">
              <Loader2 className="h-8 w-8 animate-spin text-pink-500 mx-auto mb-3" />
              <p className="text-sm text-muted-foreground">Cargando insights...</p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Error state */}
      {isError && !insightsLoading && (
        <Card className="border-border bg-card">
          <CardContent className="flex items-center justify-center py-8">
            <div className="text-center">
              <AlertTriangle className="h-8 w-8 text-yellow-500 mx-auto mb-3" />
              <p className="text-sm text-muted-foreground mb-2">Error al cargar insights</p>
              <p className="text-xs text-muted-foreground mb-4">
                {error instanceof Error ? error.message : "Error desconocido"}
              </p>
              <Button variant="outline" size="sm" onClick={() => refetch()}>
                <RefreshCw className="h-4 w-4 mr-2" />
                Reintentar
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Insights content with dropdown selector */}
      {!insightsLoading && !isError && data && (
        <Card className="border-border bg-card">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">
              Selecciona una publicación
              {posts.length > 0 && (
                <Badge variant="outline" className="ml-2 text-xs">
                  {posts.length} disponibles
                </Badge>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Post selector dropdown */}
            {posts.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-8">
                No se encontraron publicaciones recientes
              </p>
            ) : (
              <>
                <Select value={selectedPostId || ""} onValueChange={(value) => setSelectedPostId(value)}>
                  <SelectTrigger className="w-full bg-background border-border">
                    <SelectValue placeholder="Selecciona una publicación para analizar" />
                  </SelectTrigger>
                  <SelectContent className="bg-popover border-border max-h-[300px]">
                    {[...posts]
                      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
                      .map((post) => (
                        <SelectItem key={post.id} value={post.id}>
                          <div className="flex items-center gap-3">
                            {/* Thumbnail preview */}
                            <div className="w-10 h-10 rounded-md overflow-hidden flex-shrink-0 bg-muted flex items-center justify-center">
                              {(post.thumbnailUrl || post.mediaUrl) ? (
                                <img 
                                  src={post.thumbnailUrl || post.mediaUrl} 
                                  alt="Preview"
                                  className="w-full h-full object-cover"
                                  onError={(e) => {
                                    e.currentTarget.style.display = 'none';
                                    if (e.currentTarget.nextElementSibling) {
                                      (e.currentTarget.nextElementSibling as HTMLElement).style.display = 'flex';
                                    }
                                  }}
                                />
                              ) : null}
                              <div className={`w-full h-full items-center justify-center text-pink-500 ${(post.thumbnailUrl || post.mediaUrl) ? 'hidden' : 'flex'}`}>
                                {getMediaIcon(post.mediaType)}
                              </div>
                            </div>
                            <Badge variant="outline" className="text-xs">
                              {getMediaLabel(post.mediaType)}
                            </Badge>
                            <span className="truncate max-w-[150px] text-sm">
                              {post.caption?.slice(0, 30) || "Sin caption"}
                              {post.caption && post.caption.length > 30 ? "..." : ""}
                            </span>
                            <span className="text-muted-foreground text-xs ml-auto">{formatDate(post.timestamp)}</span>
                          </div>
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>

                {/* Selected post details */}
                {selectedPost && (
                  <div className="space-y-4 pt-4 border-t border-border">
                    {/* Post header */}
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="text-pink-500">{getMediaIcon(selectedPost.mediaType)}</span>
                        <span className="font-medium">{getMediaLabel(selectedPost.mediaType)}</span>
                        {getImpactBadge(selectedPost.impactLevel)}
                      </div>
                      <span className="text-sm text-muted-foreground">
                        {new Date(selectedPost.timestamp).toLocaleDateString("es-ES", {
                          day: "numeric",
                          month: "long",
                          year: "numeric",
                        })}
                      </span>
                    </div>

                    {/* Image/Video/Carousel Preview */}
                    {(selectedPost.mediaUrl || selectedPost.thumbnailUrl || selectedPost.children) && (
                      <div className="relative rounded-lg overflow-hidden bg-muted/30 max-w-sm mx-auto">
                        {selectedPost.mediaType === 'CAROUSEL_ALBUM' && selectedPost.children ? (
                          <InstagramCarouselPreview
                            children={selectedPost.children}
                            fallbackUrl={selectedPost.mediaUrl || selectedPost.thumbnailUrl}
                            caption={selectedPost.caption}
                          />
                        ) : selectedPost.mediaType === 'IMAGE' ? (
                          <img 
                            src={selectedPost.mediaUrl || selectedPost.thumbnailUrl} 
                            alt={selectedPost.caption?.slice(0, 50) || "Instagram post"}
                            className="w-full h-auto object-cover max-h-80"
                            onError={(e) => {
                              e.currentTarget.style.display = 'none';
                            }}
                          />
                        ) : (selectedPost.mediaType === 'VIDEO' || selectedPost.mediaType === 'REEL') ? (
                          <video
                            src={selectedPost.mediaUrl}
                            poster={selectedPost.thumbnailUrl}
                            controls
                            className="w-full h-auto object-cover max-h-80"
                          >
                            Tu navegador no soporta el tag de video.
                          </video>
                        ) : null}
                      </div>
                    )}
                    
                    {/* Link to original post */}
                    <a 
                      href={selectedPost.permalink} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="text-sm text-pink-400 hover:text-pink-300 flex items-center gap-1 justify-center transition-colors"
                    >
                      <ExternalLink className="h-4 w-4" />
                      Ver en Instagram
                    </a>

                    {/* Caption */}
                    {selectedPost.caption && (
                      <p className="text-sm text-foreground bg-muted/30 rounded-lg p-3">{selectedPost.caption}</p>
                    )}

                    {/* Metrics grid */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      <MetricCard
                        icon={<Heart className="h-4 w-4 mx-auto mb-1 text-red-400" />}
                        value={formatNumber(selectedPost.likes)}
                        label="Likes"
                        //tooltip="Total de me gusta en esta publicación"
                      />
                      <MetricCard
                        icon={<MessageCircle className="h-4 w-4 mx-auto mb-1 text-blue-400" />}
                        value={formatNumber(selectedPost.comments)}
                        label="Comentarios"
                        //tooltip="Total de comentarios en esta publicación"
                      />
                      <MetricCard
                        icon={<Share2 className="h-4 w-4 mx-auto mb-1 text-green-400" />}
                        value={formatNumber(selectedPost.shares || 0)}
                        label="Compartidos"
                        tooltip="Veces que compartieron tu publicación en stories o mensajes"
                      />
                      <MetricCard
                        icon={<Bookmark className="h-4 w-4 mx-auto mb-1 text-yellow-400" />}
                        value={formatNumber(selectedPost.saved || 0)}
                        label="Guardados"
                        tooltip="Usuarios que guardaron tu publicación para verla después"
                      />
                    </div>

                    {/* Additional metrics */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      <MetricCard
                        icon={<TrendingUp className="h-4 w-4 mx-auto mb-1 text-purple-400" />}
                        value={`${selectedPost.engagementRate.toFixed(2)}%`}
                        label="Engagement"
                        tooltip="Porcentaje de interacción: (likes + comentarios + guardados) / seguidores"
                      />
                      <MetricCard
                        icon={<Eye className="h-4 w-4 mx-auto mb-1 text-cyan-400" />}
                        value={
                          selectedPost.reach && selectedPost.reach > 0 ? (
                            formatNumber(selectedPost.reach)
                          ) : (
                            <span className="text-muted-foreground flex items-center justify-center gap-1">
                              N/D <HelpCircle className="h-3 w-3" />
                            </span>
                          )
                        }
                        label="Alcance"
                        tooltip={
                          selectedPost.reach && selectedPost.reach > 0
                            ? "Número de cuentas únicas que vieron tu publicación"
                            : "El alcance no está disponible para publicaciones antiguas (limitación API de Meta)"
                        }
                      />
                      {(() => {
                        const ratio = selectedPost.likes > 0 ? (selectedPost.comments / selectedPost.likes) * 100 : 0;
                        const interpretation = getRatioInterpretation(ratio);
                        return (
                          <MetricCard
                            icon={<MessageSquare className="h-4 w-4 mx-auto mb-1 text-orange-400" />}
                            value={`${ratio.toFixed(1)}%`}
                            label="Ratio C/L"
                            tooltip="Relación comentarios/likes. Indica qué tanto genera conversación tu contenido"
                            subLabel={
                              <p className={`text-xs mt-1 ${interpretation.className}`}>{interpretation.label}</p>
                            }
                          />
                        );
                      })()}
                      <MetricCard
                        icon={<TrendingUp className="h-4 w-4 mx-auto mb-1 text-pink-400" />}
                        value={selectedPost.impactScore.toFixed(0)}
                        label="Impact Score"
                        tooltip="Métrica ponderada que mide la fuerza real de una publicación considerando likes, comentarios, guardados y compartidos."
                      />
                    </div>

                    {/* Impact comparison bar */}
                    {summary && (
                      <div className="space-y-2">
                        <div className="flex justify-between text-xs">
                          <TooltipProvider>
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <span className="text-muted-foreground cursor-pointer flex items-center gap-1">
                                  Impacto vs promedio <HelpCircle className="h-3 w-3" />
                                </span>
                              </TooltipTrigger>
                              <TooltipContent className="max-w-[220px] text-center">
                                <p className="text-sm">
                                  Compara el impacto de esta publicación con el promedio de todas tus publicaciones
                                </p>
                              </TooltipContent>
                            </Tooltip>
                          </TooltipProvider>
                          <span className="text-foreground">
                            {((selectedPost.impactScore / summary.averageImpact) * 100).toFixed(0)}%
                          </span>
                        </div>
                        <div className="h-2 bg-muted rounded-full overflow-hidden">
                          <div
                            className="h-full bg-gradient-to-r from-pink-500 to-purple-500 rounded-full transition-all duration-300"
                            style={{
                              width: `${Math.min((selectedPost.impactScore / summary.averageImpact) * 100, 200) / 2}%`,
                            }}
                          />
                        </div>
                      </div>
                    )}

                    {/* View on Instagram link */}
                    <div className="flex items-center justify-between pt-2">
                      {selectedPost.permalink && (
                        <a
                          href={selectedPost.permalink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-2 text-sm text-pink-400 hover:text-pink-300 transition-colors"
                        >
                          <ExternalLink className="h-4 w-4" />
                          Ver en Instagram
                        </a>
                      )}

                      {/* Analyze Comments Button */}
                      {selectedPost.comments > 0 && (
                        <Button
                          onClick={handleAnalyzeComments}
                          disabled={isAnalyzing}
                          className="bg-gradient-to-r from-pink-500 to-purple-500 hover:from-pink-600 hover:to-purple-600"
                          size="sm"
                        >
                          {isAnalyzing ? (
                            <>
                              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                              Analizando...
                            </>
                          ) : (
                            <>
                              <Sparkles className="h-4 w-4 mr-2" />
                              Analizar comentarios
                            </>
                          )}
                        </Button>
                      )}
                    </div>

                    {/* Analysis error */}
                    {analysisError && <p className="text-xs text-red-400 text-center">{analysisError}</p>}
                  </div>
                )}

                {/* Mini summary always visible */}
                {summary && (
                  <div className="grid grid-cols-3 gap-3 pt-4 border-t border-border">
                    <div className="text-center">
                      <p className="text-lg font-semibold text-foreground">{summary.totalPosts}</p>
                      <p className="text-xs text-muted-foreground">Posts analizados</p>
                    </div>
                    <div className="text-center">
                      <p className="text-lg font-semibold text-foreground">{summary.averageEngagement.toFixed(2)}%</p>
                      <p className="text-xs text-muted-foreground">Eng. promedio</p>
                    </div>
                    <div className="text-center">
                      <p className="text-lg font-semibold text-foreground">{getMediaLabel(summary.bestFormat)}</p>
                      <p className="text-xs text-muted-foreground">Formato estrella</p>
                    </div>
                  </div>
                )}
              </>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default InstagramInsightsCard;