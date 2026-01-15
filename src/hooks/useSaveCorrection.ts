import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

export const useSaveCorrection = () => {
  const [isLoading, setIsLoading] = useState(false);

  const saveCorrection = async (
    commentText: string,
    originalSentiment: string,
    correctedSentiment: string
  ): Promise<boolean> => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('save-correction', {
        body: { commentText, originalSentiment, correctedSentiment }
      });

      if (error) {
        console.error('[useSaveCorrection] Error:', error);
        toast.error('Error al guardar corrección');
        return false;
      }

      toast.success('¡Corrección guardada! Se aplicará en futuros análisis');
      return true;
    } catch (err) {
      console.error('[useSaveCorrection] Exception:', err);
      toast.error('Error al guardar corrección');
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  return { saveCorrection, isLoading };
};
