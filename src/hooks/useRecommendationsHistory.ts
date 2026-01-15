import { useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { usePolitician } from '@/contexts/PoliticianContext';
import { Json } from '@/integrations/supabase/types';

export type PlatformType = 'youtube' | 'spotify' | 'instagram' | 'tiktok' | 'reddit' | 'facebook' | 'consolidated';

export interface RecommendationRecord {
  id: string;
  artist_id: string;
  platform: PlatformType;
  status: 'positivo' | 'negativo' | 'neutral';
  percentage: number;
  analysis: string;
  actions: string[];
  alert: string | null;
  video_title: string | null;
  context_data: Json | null;
  created_at: string;
}

export interface SaveRecommendationData {
  artist_id: string;
  platform: PlatformType;
  status: 'positivo' | 'negativo' | 'neutral';
  percentage: number;
  analysis: string;
  actions: string[];
  alert?: string | null;
  video_title?: string | null;
  context_data?: Record<string, unknown> | null;
}

export const useRecommendationsHistory = () => {
  const [recommendations, setRecommendations] = useState<RecommendationRecord[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();
  const { currentPolitician } = usePolitician();

  const fetchRecommendations = useCallback(async (
    platform?: PlatformType
  ) => {
    if (!currentPolitician?.id) return;
    
    setIsLoading(true);
    try {
      let query = supabase
        .from('ai_recommendations' as never)
        .select('*')
        .eq('politician_id', currentPolitician.id)
        .order('created_at', { ascending: false });

      if (platform) {
        query = query.eq('platform', platform);
      }

      const { data, error } = await query;

      if (error) throw error;

      // Transform the data to match our interface
      const transformedData: RecommendationRecord[] = ((data as unknown as RecommendationRecord[]) || []).map(item => ({
        ...item,
        actions: Array.isArray(item.actions) ? item.actions : [],
      }));

      setRecommendations(transformedData);
    } catch (error) {
      console.error('Error fetching recommendations:', error);
      toast({
        title: 'Error',
        description: 'No se pudieron cargar las recomendaciones',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  }, [currentPolitician?.id, toast]);

  const saveRecommendation = useCallback(async (data: SaveRecommendationData) => {
    try {
      const { error } = await supabase
        .from('ai_recommendations' as never)
        .insert({
          artist_id: data.artist_id,
          platform: data.platform,
          status: data.status,
          percentage: data.percentage,
          analysis: data.analysis,
          actions: data.actions,
          alert: data.alert || null,
          video_title: data.video_title || null,
          context_data: data.context_data || null,
        } as never);

      if (error) throw error;

      return true;
    } catch (error) {
      console.error('Error saving recommendation:', error);
      return false;
    }
  }, []);

  const deleteRecommendation = useCallback(async (id: string) => {
    try {
      const { error } = await supabase
        .from('ai_recommendations' as never)
        .delete()
        .eq('id', id);

      if (error) throw error;

      setRecommendations(prev => prev.filter(r => r.id !== id));
      
      toast({
        title: 'Eliminada',
        description: 'La recomendación ha sido eliminada',
      });

      return true;
    } catch (error) {
      console.error('Error deleting recommendation:', error);
      toast({
        title: 'Error',
        description: 'No se pudo eliminar la recomendación',
        variant: 'destructive',
      });
      return false;
    }
  }, [toast]);

  const deleteAllRecommendations = useCallback(async (
    platform?: PlatformType
  ) => {
    if (!currentPolitician?.id) return false;
    
    try {
      let query = supabase
        .from('ai_recommendations' as never)
        .delete()
        .eq('politician_id', currentPolitician.id);

      if (platform) {
        query = query.eq('platform', platform);
      }

      const { error } = await query;

      if (error) throw error;

      // Actualizar estado local
      if (platform) {
        setRecommendations(prev => prev.filter(r => r.platform !== platform));
      } else {
        setRecommendations([]);
      }
      
      toast({
        title: 'Eliminadas',
        description: platform 
          ? `Todas las recomendaciones de ${platform} han sido eliminadas`
          : 'Todas las recomendaciones han sido eliminadas',
      });

      return true;
    } catch (error) {
      console.error('Error deleting all recommendations:', error);
      toast({
        title: 'Error',
        description: 'No se pudieron eliminar las recomendaciones',
        variant: 'destructive',
      });
      return false;
    }
  }, [currentPolitician?.id, toast]);

  return {
    recommendations,
    isLoading,
    fetchRecommendations,
    saveRecommendation,
    deleteRecommendation,
    deleteAllRecommendations,
  };
};