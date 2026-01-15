import { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { TrendingUp, TrendingDown, Minus, Youtube, Lightbulb, Target } from 'lucide-react';
import { useAnalysis } from '@/contexts/AnalysisContext';
import { extractKeywords } from '@/utils/extractKeywords';

type Status = 'positive' | 'stable' | 'opportunity';
type DominantPlatform = 'youtube' | 'balanced';

interface ExecutiveSummaryData {
  status: Status;
  dominantPlatform: DominantPlatform;
  insight: string;
  priorityAction: string;
  youtubeScore: number | null;
}

const statusConfig = {
  positive: {
    label: 'Momento positivo',
    icon: TrendingUp,
    className: 'bg-green-500/20 text-green-400 border-green-500/30',
    iconColor: 'text-green-400'
  },
  stable: {
    label: 'Estable',
    icon: Minus,
    className: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30',
    iconColor: 'text-yellow-400'
  },
  opportunity: {
    label: 'Oportunidad de crecimiento',
    icon: TrendingDown,
    className: 'bg-orange-500/20 text-orange-400 border-orange-500/30',
    iconColor: 'text-orange-400'
  }
};

const platformConfig = {
  youtube: {
    label: 'YouTube lidera la conversación emocional',
    icon: Youtube,
    iconColor: 'text-red-500'
  },
  balanced: {
    label: 'Rendimiento equilibrado',
    icon: Target,
    iconColor: 'text-primary'
  }
};

const ExecutiveSummary = () => {
  const { analysisResult } = useAnalysis();

  const summaryData = useMemo((): ExecutiveSummaryData => {
    // Calcular scores de cada plataforma
    let youtubeScore: number | null = null;

    // YouTube: % de sentimiento positivo
    if (analysisResult?.summary) {
      const total = analysisResult.summary.total || 
        (analysisResult.summary.positivo + analysisResult.summary.negativo + analysisResult.summary.neutral);
      if (total > 0) {
        youtubeScore = Math.round((analysisResult.summary.positivo / total) * 100);
      }
    }

    // Determinar estado general
    let status: Status = 'opportunity';
    if (youtubeScore !== null) {
      if (youtubeScore >= 60) status = 'positive';
      else if (youtubeScore >= 35) status = 'stable';
    }

    // Determinar plataforma dominante
    const dominantPlatform: DominantPlatform = 'youtube';

    // Generar insight basado en datos reales
    let insight = 'Analiza un video de YouTube para obtener insights personalizados.';
    
    if (analysisResult?.comments?.length) {
      const keywords = extractKeywords(
        analysisResult.comments.map(c => c.textDisplay || c.textOriginal || ''),
        3
      );
      const topKeyword = keywords[0]?.word;
      
      if (youtubeScore !== null && youtubeScore >= 60) {
        insight = topKeyword 
          ? `La audiencia responde con "${topKeyword}" y emociones positivas a tu contenido reciente.`
          : 'Tu contenido genera una respuesta emocional positiva en YouTube.';
      } else if (youtubeScore !== null && youtubeScore < 40) {
        insight = 'Hay oportunidad de mejorar la conexión emocional con tu audiencia en YouTube.';
      } else if (youtubeScore !== null) {
        insight = topKeyword
          ? `"${topKeyword}" es la palabra más mencionada. La audiencia muestra interés moderado.`
          : 'Tu audiencia muestra una respuesta mixta. Considera experimentar con nuevo contenido.';
      }
    }

    // Generar acción prioritaria
    let priorityAction = 'Analiza los comentarios de tu video más reciente para comenzar.';
    
    if (analysisResult) {
      priorityAction = 'Aprovecha el engagement de YouTube creando clips cortos del contenido más comentado.';
    }

    return {
      status,
      dominantPlatform,
      insight,
      priorityAction,
      youtubeScore
    };
  }, [analysisResult]);

  const statusInfo = statusConfig[summaryData.status];
  const platformInfo = platformConfig[summaryData.dominantPlatform];
  const StatusIcon = statusInfo.icon;
  const PlatformIcon = platformInfo.icon;

  const hasData = summaryData.youtubeScore !== null;

  return (
    <Card className="border-primary/20 bg-gradient-to-br from-card to-primary/5">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-lg">
          <span className="text-primary">📌</span>
          Resumen Ejecutivo
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Estado + Plataforma dominante */}
        <div className="flex flex-wrap items-center gap-3">
          <Badge variant="outline" className={`${statusInfo.className} px-3 py-1`}>
            <StatusIcon className={`w-4 h-4 mr-1.5 ${statusInfo.iconColor}`} />
            {statusInfo.label}
          </Badge>
          
          {hasData && (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <PlatformIcon className={`w-4 h-4 ${platformInfo.iconColor}`} />
              <span>{platformInfo.label}</span>
            </div>
          )}
        </div>

        {/* Scores inline */}
        {hasData && (
          <div className="flex flex-wrap gap-4 text-sm">
            {summaryData.youtubeScore !== null && (
              <div className="flex items-center gap-2">
                <Youtube className="w-4 h-4 text-red-500" />
                <span className="text-muted-foreground">Sentimiento positivo:</span>
                <span className="font-semibold">{summaryData.youtubeScore}%</span>
              </div>
            )}
          </div>
        )}

        {/* Insight clave */}
        <div className="flex items-start gap-2 p-3 rounded-lg bg-muted/50">
          <Lightbulb className="w-4 h-4 text-yellow-500 mt-0.5 flex-shrink-0" />
          <p className="text-sm text-foreground">{summaryData.insight}</p>
        </div>

        {/* Acción prioritaria */}
        <div className="flex items-start gap-2 p-3 rounded-lg bg-primary/10 border border-primary/20">
          <Target className="w-4 h-4 text-primary mt-0.5 flex-shrink-0" />
          <div>
            <p className="text-xs font-medium text-primary mb-0.5">Acción prioritaria</p>
            <p className="text-sm text-foreground">{summaryData.priorityAction}</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default ExecutiveSummary;
