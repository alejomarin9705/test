import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { usePolitician } from '@/contexts/PoliticianContext';
import { useToast } from '@/hooks/use-toast';

interface InstagramConnection {
  connected: boolean;
  instagramAccountId: string | null;
  username: string | null;
  tokenExpired: boolean;
  isLoading: boolean;
}

export const useInstagramAuth = () => {
  const { currentPolitician } = usePolitician();
  const { toast } = useToast();
  const [connection, setConnection] = useState<InstagramConnection>({
    connected: false,
    instagramAccountId: null,
    username: null,
    tokenExpired: false,
    isLoading: true
  });

  // Check connection status
  const checkConnection = useCallback(async () => {
    if (!currentPolitician?.id) {
      setConnection(prev => ({ ...prev, isLoading: false }));
      return;
    }

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        console.log('No session found, skipping checkConnection');
        setConnection(prev => ({ ...prev, isLoading: false }));
        return;
      }

      setConnection(prev => ({ ...prev, isLoading: true }));

      let { data, error } = await supabase.functions.invoke('instagram-auth', {
        body: {
          action: 'check_connection',
          artistId: currentPolitician.id
        }
      });

      // Retry on 401
      if (error && (error.status === 401 || (error instanceof Error && error.message.includes('401')))) {
         const { data: refreshData, error: refreshError } = await supabase.auth.refreshSession();
         if (!refreshError && refreshData.session) {
            const retryResponse = await supabase.functions.invoke('instagram-auth', {
              body: {
                action: 'check_connection',
                artistId: currentPolitician.id
              }
            });
            data = retryResponse.data;
            error = retryResponse.error;
         }
      }

      if (error) {
        // Handle 401 specifically
        if (error.status === 401 || (error.message && error.message.includes('JWT'))) {
             console.error('Authentication error (Invalid JWT). Refreshing session might be needed.');
             // Optionally trigger a session refresh or logout
        }
        throw error;
      }

      setConnection({
        connected: data.connected || false,
        instagramAccountId: data.instagramAccountId || null,
        username: data.username || null,
        tokenExpired: data.tokenExpired || false,
        isLoading: false
      });


      if (data.tokenExpired) {
        toast({
          title: "Token expirado",
          description: "Tu conexión de Instagram ha expirado. Por favor, reconecta tu cuenta.",
          variant: "destructive"
        });
      }
    } catch (error) {
      console.error('Error checking Instagram connection:', error);
      setConnection(prev => ({ ...prev, isLoading: false }));
    }
  }, [currentPolitician?.id, toast]);

  // Initial check
  useEffect(() => {
    checkConnection();
  }, [checkConnection]);

  // Listen for OAuth completion from popup window (legacy/fallback)
  useEffect(() => {
    const handleStorageChange = (event: StorageEvent) => {
      if (event.key === 'instagram_oauth_result') {
        const result = event.newValue ? JSON.parse(event.newValue) : null;
        
        if (result?.success) {
          toast({
            title: "Instagram conectado",
            description: `Cuenta @${result.username} vinculada exitosamente`
          });
          checkConnection();
        } else if (result?.error) {
          toast({
            title: "Error al conectar",
            description: result.error,
            variant: "destructive"
          });
        }
        
        // Clean up
        localStorage.removeItem('instagram_oauth_result');
      }
    };

    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, [checkConnection, toast]);

  // Initiate OAuth flow
  const connect = useCallback(async () => {
    if (!currentPolitician?.id) {
      toast({
        title: "Error",
        description: "Selecciona un político primero",
        variant: "destructive"
      });
      return;
    }

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        toast({
          title: "Error de autenticación",
          description: "No hay sesión activa. Por favor inicia sesión nuevamente.",
          variant: "destructive"
        });
        return;
      }

      const redirectUri = `${window.location.origin}/instagram/callback`;

      let { data, error } = await supabase.functions.invoke('instagram-auth', {
        body: {
          action: 'get_auth_url',
          redirectUri,
          artistId: currentPolitician.id
        }
      });

      // Retry on 401 (Unauthorized) - likely expired token
      if (error && (error.status === 401 || (error instanceof Error && error.message.includes('401')))) {
        console.log('Received 401 from Edge Function, attempting session refresh...');
        const { data: refreshData, error: refreshError } = await supabase.auth.refreshSession();
        
        if (!refreshError && refreshData.session) {
           console.log('Session refreshed successfully, retrying request...');
           const retryResponse = await supabase.functions.invoke('instagram-auth', {
            body: {
              action: 'get_auth_url',
              redirectUri,
              artistId: currentPolitician.id
            }
          });
          data = retryResponse.data;
          error = retryResponse.error;
        } else {
          console.error('Failed to refresh session:', refreshError);
        }
      }

      if (error) throw error;

      if (data.authUrl) {
        // Redirect to Instagram OAuth
        console.log('Redirigiendo a:', data.authUrl);
        window.location.href = data.authUrl;
      } else {
        throw new Error('No se recibió la URL de autenticación');
      }
    } catch (error: any) {
      console.error('Error initiating OAuth:', error);
      toast({
        title: "Error de conexión",
        description: error.message || "No se pudo iniciar la conexión con Instagram",
        variant: "destructive"
      });
    }
  }, [currentPolitician?.id, toast]);

  // Disconnect Instagram
  const disconnect = useCallback(async () => {
    if (!currentPolitician?.id) return;

    try {
      let { error } = await supabase.functions.invoke('instagram-auth', {
        body: {
          action: 'disconnect',
          artistId: currentPolitician.id
        }
      });

      if (error && (error.status === 401 || (error instanceof Error && error.message.includes('401')))) {
        const { data: refreshData, error: refreshError } = await supabase.auth.refreshSession();
        if (!refreshError && refreshData.session) {
           const retryResponse = await supabase.functions.invoke('instagram-auth', {
             body: {
               action: 'disconnect',
               artistId: currentPolitician.id
             }
           });
           error = retryResponse.error;
        }
      }

      if (error) throw error;

      setConnection({
        connected: false,
        instagramAccountId: null,
        username: null,
        tokenExpired: false,
        isLoading: false
      });

      toast({
        title: "Instagram desconectado",
        description: "La cuenta de Instagram ha sido desvinculada"
      });
    } catch (error) {
      console.error('Error disconnecting:', error);
      toast({
        title: "Error",
        description: "No se pudo desconectar Instagram",
        variant: "destructive"
      });
    }
  }, [currentPolitician?.id, toast]);

  return {
    ...connection,
    connect,
    disconnect,
    refresh: checkConnection
  };
};