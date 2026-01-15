import { useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { InstagramComment, InstagramAnalysisResult, useInstagramAnalysis } from '@/contexts/InstagramAnalysisContext';

interface RawInstagramComment {
  id: string;
  text: string;
  username: string;
  timestamp: string;
  like_count?: number;
}

export const useInstagramCommentAnalysis = () => {
  const [error, setError] = useState<string | null>(null);
  const { analysisResult, setAnalysisResult, isAnalyzing, setIsAnalyzing } = useInstagramAnalysis();

  const fetchAndAnalyzeComments = useCallback(async (
    mediaId: string, 
    accessToken: string
  ): Promise<InstagramAnalysisResult | null> => {
    if (!mediaId || !accessToken) {
      setError('Faltan datos requeridos');
      return null;
    }

    setIsAnalyzing(true);
    setError(null);

    try {
      // Step 1: Fetch comments from Instagram API
      console.log('[useInstagramCommentAnalysis] Fetching comments for media:', mediaId);
      
      const commentsUrl = `https://graph.facebook.com/v18.0/${mediaId}/comments?fields=id,text,username,timestamp,like_count&limit=50&access_token=${accessToken}`;
      const commentsResponse = await fetch(commentsUrl);
      const commentsData = await commentsResponse.json();

      if (commentsData.error) {
        console.error('[useInstagramCommentAnalysis] Instagram API error:', commentsData.error);
        setError(commentsData.error.message || 'Error al obtener comentarios');
        return null;
      }

      const rawComments: RawInstagramComment[] = commentsData.data || [];
      console.log(`[useInstagramCommentAnalysis] Found ${rawComments.length} comments`);

      if (rawComments.length === 0) {
        const emptyResult: InstagramAnalysisResult = {
          comments: [],
          summary: { positivo: 0, negativo: 0, neutral: 0, total: 0 },
          keywords: [],
          mediaId
        };
        setAnalysisResult(emptyResult);
        return emptyResult;
      }

      // Step 2: Analyze comments with edge function
      const commentsToAnalyze = rawComments.map(c => ({
        id: c.id,
        text: c.text,
        username: c.username,
        timestamp: c.timestamp,
        likeCount: c.like_count || 0
      }));

      const { data: analysisData, error: analysisError } = await supabase.functions.invoke(
        'analyze-instagram-comments',
        { body: { comments: commentsToAnalyze } }
      );

      if (analysisError) {
        console.error('[useInstagramCommentAnalysis] Analysis error:', analysisError);
        setError(analysisError.message || 'Error al analizar comentarios');
        return null;
      }

      if (analysisData?.error) {
        setError(analysisData.error);
        return null;
      }

      const result: InstagramAnalysisResult = {
        comments: analysisData.comments || [],
        summary: analysisData.summary || { positivo: 0, negativo: 0, neutral: 0, total: 0 },
        keywords: analysisData.keywords || [],
        mediaId
      };

      setAnalysisResult(result);
      return result;
    } catch (err) {
      console.error('[useInstagramCommentAnalysis] Exception:', err);
      setError('Error inesperado al analizar comentarios');
      return null;
    } finally {
      setIsAnalyzing(false);
    }
  }, [setAnalysisResult, setIsAnalyzing]);

  const reset = useCallback(() => {
    setAnalysisResult(null);
    setError(null);
  }, [setAnalysisResult]);

  return { 
    fetchAndAnalyzeComments, 
    isAnalyzing, 
    error, 
    analysisResult,
    reset 
  };
};