import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Loader2, CheckCircle2, XCircle } from 'lucide-react';

const InstagramCallback = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [message, setMessage] = useState('Procesando conexión con Instagram...');

  useEffect(() => {
    const handleCallback = async () => {
      const code = searchParams.get('code');
      const state = searchParams.get('state'); // artistId is passed in state
      const error = searchParams.get('error');
      const errorReason = searchParams.get('error_reason');
      const errorDescription = searchParams.get('error_description');

      if (error) {
        setStatus('error');
        setMessage(`Error de Instagram: ${errorDescription || errorReason || 'Desconocido'}`);
        return;
      }

      if (!code) {
        setStatus('error');
        setMessage('No se recibió el código de autorización.');
        return;
      }

      if (!state) {
        setStatus('error');
        setMessage('No se recibió el identificador del artista (state).');
        return;
      }

      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session) {
            // If no session, try to recover or redirect to login
            setStatus('error');
            setMessage('No hay sesión de usuario activa. Por favor inicia sesión nuevamente.');
            setTimeout(() => navigate('/login'), 3000);
            return;
        }

        const redirectUri = `${window.location.origin}/instagram/callback`;
        
        // Pass artistId (from state) to the function
        let { data, error: functionError } = await supabase.functions.invoke('instagram-auth', {
          body: { 
            action: 'exchange_code', // Explicitly specify action
            code, 
            redirectUri,
            artistId: state 
          }
        });

        if (functionError && (functionError.status === 401 || (functionError instanceof Error && functionError.message.includes('401')))) {
           const { data: refreshData, error: refreshError } = await supabase.auth.refreshSession();
           if (!refreshError && refreshData.session) {
              const retryResponse = await supabase.functions.invoke('instagram-auth', {
                body: { 
                  action: 'exchange_code', 
                  code, 
                  redirectUri,
                  artistId: state 
                }
              });
              data = retryResponse.data;
              functionError = retryResponse.error;
           }
        }

        if (functionError) throw functionError;
        if (data.error) throw new Error(data.error);

        // Store token in localStorage
        localStorage.setItem(`instagram_access_token_${session.user.id}`, data.access_token);

        setStatus('success');
        setMessage('¡Instagram conectado exitosamente! Redirigiendo...');
        
        // Wait a bit before closing or redirecting
        setTimeout(() => {
           navigate('/dashboard');
        }, 2000);

      } catch (err: any) {
        console.error('Error in callback:', err);
        setStatus('error');
        setMessage(err.message || 'Error al intercambiar el token.');
      }
    };

    handleCallback();
  }, [searchParams, navigate]);

  const closeWindow = () => {
    // Try multiple ways to close the window/tab
    window.opener = null;
    window.open('', '_self');
    window.close();
    // Fallback message if scripts can't close it
    setTimeout(() => {
        setMessage("Por favor, cierra esta pestaña manualmente para volver a la aplicación.");
    }, 1000);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <CardTitle>Conexión con Instagram</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col items-center justify-center py-8">
          {status === 'loading' && (
            <>
              <Loader2 className="h-12 w-12 text-primary animate-spin mb-4" />
              <p className="text-muted-foreground">{message}</p>
            </>
          )}
          
          {status === 'success' && (
            <>
              <CheckCircle2 className="h-12 w-12 text-green-500 mb-4" />
              <h2 className="text-xl font-semibold text-foreground mb-2">¡Conexión exitosa!</h2>
              <p className="text-muted-foreground mb-4">{message}</p>
              <p className="text-sm text-muted-foreground">Esta ventana intentará cerrarse automáticamente...</p>
               <button 
                onClick={() => closeWindow()} 
                className="mt-4 text-primary hover:underline"
              >
                Cerrar ahora
              </button>
            </>
          )}

          {status === 'error' && (
            <>
              <XCircle className="h-12 w-12 text-destructive mb-4" />
              <h2 className="text-xl font-semibold text-foreground mb-2">Error de Conexión</h2>
              <p className="text-destructive mb-4 text-center">{message}</p>
              <button 
                onClick={() => navigate('/dashboard')} 
                className="btn btn-primary mt-4"
              >
                Volver al Dashboard
              </button>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default InstagramCallback;
