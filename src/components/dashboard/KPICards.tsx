import { Card, CardContent } from '@/components/ui/card';
import { Youtube, Loader2, Instagram, Lock, Music, BarChart3 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { useYouTubeStats } from '@/hooks/useYouTubeStats';
import { usePolitician } from '@/contexts/PoliticianContext';
import { useAnalysis } from '@/contexts/AnalysisContext';

const KPICards = () => {
  const { currentPolitician } = usePolitician();
  const { analysisResult } = useAnalysis();
  
  const { data: youtubeStats, isLoading: youtubeLoading } = useYouTubeStats(currentPolitician?.id);

  const formatNumber = (num: number) => {
    if (num >= 1000000) {
      return (num / 1000000).toFixed(2) + 'M';
    }
    if (num >= 1000) {
      return (num / 1000).toFixed(1) + 'K';
    }
    return num.toString();
  };

  // Comentarios analizados reales (no mock)
  const analyzedComments = analysisResult?.comments?.length || 0;

  return (
    <TooltipProvider>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {/* YouTube Subscribers */}
        <Card className="border-border bg-card">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Suscriptores YouTube</p>
                {youtubeLoading ? (
                  <div className="flex items-center gap-2">
                    <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
                    <span className="text-muted-foreground">Cargando...</span>
                  </div>
                ) : (
                  <p className="text-3xl font-bold">
                    {youtubeStats?.subscriberCount ? formatNumber(youtubeStats.subscriberCount) : '—'}
                  </p>
                )}
              </div>
              <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-youtube/10">
                <Youtube className="h-6 w-6 text-youtube" />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Instagram Followers (placeholder con tooltip) */}
        <Card className="border-border bg-card opacity-75">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Seguidores Instagram</p>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <div className="flex items-center gap-2 cursor-help">
                      <p className="text-3xl font-bold text-muted-foreground">—</p>
                      <Badge variant="outline" className="text-xs border-orange-500/30 text-orange-500">
                        <Lock className="h-3 w-3 mr-1" />
                        Próximamente
                      </Badge>
                    </div>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>Instagram estará disponible próximamente</p>
                  </TooltipContent>
                </Tooltip>
              </div>
              <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-pink-500/10">
                <Instagram className="h-6 w-6 text-pink-500/50" />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Comentarios Analizados (datos reales) */}
        <Card className="border-border bg-card">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Comentarios analizados</p>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <p className="text-3xl font-bold cursor-help">
                      {analyzedComments > 0 ? analyzedComments : '—'}
                    </p>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>{analyzedComments > 0 
                      ? 'Total de comentarios del último análisis de YouTube' 
                      : 'Analiza un video de YouTube para ver esta métrica'}</p>
                  </TooltipContent>
                </Tooltip>
              </div>
              <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10">
                <BarChart3 className="h-6 w-6 text-primary" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </TooltipProvider>
  );
};

export default KPICards;
