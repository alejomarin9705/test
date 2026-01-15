import { useRef, useState } from 'react';
import { Tabs, TabsContent } from '@/components/ui/tabs';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useAnalysis } from '@/contexts/AnalysisContext';
import { useInstagramInsights } from '@/hooks/useInstagramInsights';
import { useInstagramAnalysis } from '@/contexts/InstagramAnalysisContext';
import { usePolitician } from '@/contexts/PoliticianContext';
import { useRecommendationsHistory } from '@/hooks/useRecommendationsHistory';
import { useRecommendations, PlatformRecommendation, PlatformName } from '@/contexts/RecommendationsContext';

import { 
  platforms, 
  platformMap
} from './recommendationConfig';
import { downloadRecommendationPDF, getDominantSentiment } from '@/utils/recommendationUtils';
import { RecommendationCard } from './RecommendationCard';

interface AIRecommendationsProps {
  activePlatform?: string;
}

const AIRecommendations = ({ activePlatform }: AIRecommendationsProps) => {
  const {
    recommendations,
    setRecommendation
  } = useRecommendations();
  const [loadingPlatform, setLoadingPlatform] = useState<PlatformName | null>(null);
  const generatingRef = useRef<PlatformName | null>(null);
  const { toast } = useToast();
  
  const {
    analysisResult,
    selectedVideoInfo
  } = useAnalysis();

  const {
    data: instagramData,
    posts: instagramPosts,
    summary: instagramSummary,
    username,
    followersCount
  } = useInstagramInsights();
  const {
    analysisResult: instagramAnalysisResult
  } = useInstagramAnalysis();

  const {
    currentPolitician
  } = usePolitician();
  const {
    saveRecommendation
  } = useRecommendationsHistory();

  const handleDownloadPDF = (platform: PlatformName, rec: PlatformRecommendation) => {
    downloadRecommendationPDF(platform, rec, toast);
  };

  const generateForPlatform = async (platform: PlatformName) => {
    // Prevenir llamadas duplicadas mientras una está en proceso
    if (generatingRef.current === platform) {
      console.log('Request already in progress for:', platform);
      return;
    }

    // Para YouTube, verificar si hay análisis real disponible
    if (platform === 'YouTube' && !analysisResult) {
      toast({
        title: "Sin análisis",
        description: "Primero analiza los comentarios de un video de YouTube",
        variant: "destructive"
      });
      return;
    }

    // Para YouTube, validar que hay un video seleccionado con título válido
    if (platform === 'YouTube' && (!selectedVideoInfo?.title || selectedVideoInfo.title === 'Video sin título')) {
      toast({
        title: "Video no seleccionado",
        description: "Selecciona un video antes de generar recomendaciones",
        variant: "destructive"
      });
      return;
    }

    // Para Instagram, verificar si hay datos de insights disponibles
    if (platform === 'Instagram' && !instagramData) {
      toast({
        title: "Sin datos",
        description: "Conecta tu cuenta de Instagram primero",
        variant: "destructive"
      });
      return;
    }
    generatingRef.current = platform;
    setLoadingPlatform(platform);
    try {
      let dashboardData;

      // Para YouTube, usar datos reales del análisis
      if (platform === 'YouTube' && analysisResult) {
        const total = analysisResult.summary.total || analysisResult.summary.positivo + analysisResult.summary.negativo + analysisResult.summary.neutral;
        const porcentajePositivo = total > 0 ? Math.round(analysisResult.summary.positivo / total * 100) : 0;
        const porcentajeNegativo = total > 0 ? Math.round(analysisResult.summary.negativo / total * 100) : 0;
        const porcentajeNeutral = total > 0 ? Math.round(analysisResult.summary.neutral / total * 100) : 0;
        dashboardData = {
          artistName: currentPolitician?.name || 'Artista',
          videoTitle: selectedVideoInfo?.title || 'Video sin título',
          videoStats: {
            views: selectedVideoInfo?.viewCount || 0,
            comments: selectedVideoInfo?.commentCount || 0
          },
          totalComments: total,
          comments: analysisResult.comments.map(c => ({
            platform: 'youtube',
            text: c.textOriginal,
            sentiment: c.sentiment,
            feeling: 'general',
            date: c.publishedAt
          })),
          platformDistribution: [{
            platform: 'YouTube',
            value: 100,
            sentiment: {
              positivo: porcentajePositivo,
              neutral: porcentajeNeutral,
              negativo: porcentajeNegativo
            }
          }],
          keywords: [],
          sentimentSummary: {
            dominant: getDominantSentiment(analysisResult.summary),
            totalAnalyzed: total,
            breakdown: {
              positivo: porcentajePositivo,
              negativo: porcentajeNegativo,
              neutral: porcentajeNeutral
            }
          },
          metrics: []
        };
      } else if (platform === 'Instagram' && instagramData) {
        dashboardData = {
          artistName: currentPolitician?.name || 'Artista',
          platform: 'Instagram',
          username: username || 'usuario',
          followersCount: followersCount || 0,
          posts: instagramPosts.map(p => ({
            id: p.id,
            mediaType: p.mediaType,
            likes: p.likes,
            comments: p.comments,
            shares: p.shares,
            saved: p.saved,
            reach: p.reach,
            engagementRate: p.engagementRate,
            impactScore: p.impactScore,
            impactLevel: p.impactLevel
          })),
          summary: {
            totalPosts: instagramSummary?.totalPosts || 0,
            averageEngagement: instagramSummary?.averageEngagement || 0,
            averageImpact: instagramSummary?.averageImpact || 0,
            bestFormat: instagramSummary?.bestFormat || 'N/A',
            highImpactCount: instagramSummary?.highImpactCount || 0,
            mediumImpactCount: instagramSummary?.mediumImpactCount || 0,
            lowImpactCount: instagramSummary?.lowImpactCount || 0,
            formatBreakdown: instagramSummary?.formatBreakdown || []
          },
          commentAnalysis: instagramAnalysisResult ? {
            totalComments: instagramAnalysisResult.summary.total,
            breakdown: {
              positivo: instagramAnalysisResult.summary.total > 0 ? Math.round(instagramAnalysisResult.summary.positivo / instagramAnalysisResult.summary.total * 100) : 0,
              negativo: instagramAnalysisResult.summary.total > 0 ? Math.round(instagramAnalysisResult.summary.negativo / instagramAnalysisResult.summary.total * 100) : 0,
              neutral: instagramAnalysisResult.summary.total > 0 ? Math.round(instagramAnalysisResult.summary.neutral / instagramAnalysisResult.summary.total * 100) : 0
            },
            keywords: instagramAnalysisResult.keywords.slice(0, 10),
            sampleComments: instagramAnalysisResult.comments.slice(0, 10).map(c => ({
              text: c.text,
              sentiment: c.sentiment,
              username: c.username
            })),
            mediaId: instagramAnalysisResult.mediaId
          } : null
        };
      }
      const {
        data,
        error: fnError
      } = await supabase.functions.invoke('generate-insights', {
        body: {
          dashboardData,
          platform
        }
      });
      if (fnError) {
        // Detectar error 429 específicamente
        if (fnError.message?.includes('429') || fnError.message?.includes('Too Many Requests')) {
          toast({
            title: "Demasiadas solicitudes",
            description: "Por favor espera unos segundos e intenta de nuevo.",
            variant: "destructive"
          });
          return;
        }
        throw new Error(fnError.message);
      }
      if (data.error) {
        // Detectar error de rate limiting en la respuesta
        if (data.error.includes('Límite') || data.error.includes('429')) {
          toast({
            title: "Límite de solicitudes",
            description: "Espera unos segundos e intenta de nuevo.",
            variant: "destructive"
          });
          return;
        }
        throw new Error(data.error);
      }
      const newRec: PlatformRecommendation = {
        ...data.recommendation,
        videoTitle: data.videoTitle || selectedVideoInfo?.title || undefined
      };
      setRecommendation(platform, newRec);

      // Guardar la recomendación en el historial
      if (currentPolitician?.id) {
        const platformLower = platform.toLowerCase() as 'youtube' | 'instagram';
        
        // Normalizar el percentage a entero (0-100)
        // Si es menor a 1, asumimos que es un ratio (0.07 = 7%)
        // Si es mayor a 1, asumimos que ya es un porcentaje
        let normalizedPercentage = data.recommendation.percentage;
        if (normalizedPercentage < 1 && normalizedPercentage > 0) {
          normalizedPercentage = Math.round(normalizedPercentage * 100);
        } else {
          normalizedPercentage = Math.round(normalizedPercentage);
        }
        
        await saveRecommendation({
          artist_id: currentPolitician.id,
          platform: platformLower,
          status: data.recommendation.status,
          percentage: normalizedPercentage,
          analysis: data.recommendation.analysis,
          actions: data.recommendation.actions,
          alert: data.recommendation.alert || null,
          video_title: platform === 'YouTube' ? data.videoTitle || selectedVideoInfo?.title || null : null,
          context_data: dashboardData || null
        });
      }
      toast({
        title: `Recomendación ${platform} generada`,
        description: "El análisis de IA se ha completado."
      });
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Error al generar recomendación';
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive"
      });
    } finally {
      generatingRef.current = null;
      setLoadingPlatform(null);
    }
  };

  return (
    <div id="ai-recommendations" className="w-full">
      <Tabs value={activePlatform && platformMap[activePlatform] ? platformMap[activePlatform] : 'YouTube'} className="w-full">
        {platforms.map(platform => {
            const rec = recommendations[platform];
            const isLoading = loadingPlatform === platform;
            
            return (
                <TabsContent key={platform} value={platform} className="mt-0">
                    <RecommendationCard 
                        platform={platform}
                        recommendation={rec as any}
                        isLoading={isLoading}
                        onGenerate={generateForPlatform}
                        onDownloadPDF={handleDownloadPDF}
                    />
                </TabsContent>
            );
        })}
      </Tabs>
    </div>
  );
};

export default AIRecommendations;
