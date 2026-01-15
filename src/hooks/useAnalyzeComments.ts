import { useState, useCallback, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { YouTubeComment, SentimentAnalysisResult } from '@/types/youtube';

const FRONTEND_TIMEOUT_MS = 40000; // 40 seconds - slightly longer than backend timeout

export const useAnalyzeComments = () => {
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<SentimentAnalysisResult | null>(null);

  // Evita invocaciones duplicadas concurrentes
  const inFlightRef = useRef<Promise<SentimentAnalysisResult | null> | null>(null);

  const analyzeComments = useCallback(
    async (comments: YouTubeComment[]): Promise<SentimentAnalysisResult | null> => {
      if (!comments || comments.length === 0) {
        setError('No hay comentarios para analizar');
        return null;
      }

      // Si ya hay una ejecución en curso, reutilizarla
      if (inFlightRef.current) {
        return await inFlightRef.current;
      }

      setIsAnalyzing(true);
      setError(null);

      const run = (async () => {
        try {
          // Create a timeout promise
          const timeoutPromise = new Promise<never>((_, reject) => {
            setTimeout(() => {
              reject(new Error('TIMEOUT'));
            }, FRONTEND_TIMEOUT_MS);
          });

          // Race between the actual request and timeout
          const invokePromise = supabase.functions.invoke('analyze-comments', {
            body: { comments },
          });

          const { data, error: fnError } = await Promise.race([
            invokePromise,
            timeoutPromise.then(() => {
              throw new Error('TIMEOUT');
            }),
          ]);

          if (fnError) {
            console.error('[useAnalyzeComments] Error:', fnError);
            setError(fnError.message || 'Error al analizar comentarios');
            return null;
          }

          if (data?.error) {
            setError(data.error);
            return null;
          }

          const analysisResult: SentimentAnalysisResult = {
            comments: data.comments,
            summary: data.summary,
          };

          setResult(analysisResult);
          return analysisResult;
        } catch (err) {
          console.error('[useAnalyzeComments] Exception:', err);
          
          const isTimeout = err instanceof Error && err.message === 'TIMEOUT';
          const errorMessage = isTimeout 
            ? 'El análisis tardó demasiado. Intenta de nuevo.'
            : 'Error inesperado al analizar comentarios';
          
          setError(errorMessage);
          return null;
        } finally {
          setIsAnalyzing(false);
          inFlightRef.current = null;
        }
      })();

      inFlightRef.current = run;
      return await run;
    },
    []
  );

  const reset = useCallback(() => {
    setResult(null);
    setError(null);
    inFlightRef.current = null;
  }, []);

  return { analyzeComments, isAnalyzing, error, result, reset };
};
