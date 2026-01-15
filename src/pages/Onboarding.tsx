import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Music, Upload, Youtube, Instagram, Facebook, Loader2, X, User } from 'lucide-react';
import { usePolitician } from '@/contexts/PoliticianContext';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { PoliticianFormData } from '@/types';

const Onboarding = () => {
  const navigate = useNavigate();
  const { addPolitician } = usePolitician();
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [formData, setFormData] = useState<PoliticianFormData>({
    name: '',
    image: null,
    imagePreview: null,
    youtube_url: '',
    instagram_url: '',
    facebook_url: '',
    google_trends_name: '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Redirect if not authenticated
  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      navigate('/login');
    }
  }, [isAuthenticated, authLoading, navigate]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    setErrors(prev => ({ ...prev, [name]: '' }));
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        toast({
          title: 'Error',
          description: 'La imagen no puede ser mayor a 5MB',
          variant: 'destructive',
        });
        if (fileInputRef.current) {
          fileInputRef.current.value = '';
        }
        return;
      }

      const reader = new FileReader();
      reader.onloadend = () => {
        setFormData(prev => ({
          ...prev,
          image: file,
          imagePreview: reader.result as string,
        }));
      };
      reader.readAsDataURL(file);
    }
  };

  const removeImage = () => {
    setFormData(prev => ({
      ...prev,
      image: null,
      imagePreview: null,
    }));
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.name.trim()) {
      newErrors.name = 'El nombre del político es requerido';
    }

    if (!formData.youtube_url && !formData.instagram_url) {
      newErrors.platforms = 'Agrega al menos un link de plataforma';
    }

    if (!formData.google_trends_name.trim()) {
      newErrors.google_trends_name = 'El nombre para Google Trends es requerido';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    setIsLoading(true);
    try {
      await addPolitician(formData);
      toast({
        title: '¡Perfil configurado!',
        description: 'Tu dashboard está listo.',
      });
      navigate('/dashboard');
    } catch (error) {
      toast({
        title: 'Error',
        description: 'No se pudo configurar el perfil.',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background dark">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background dark py-12 px-4">
      <div className="mx-auto max-w-2xl">
        <div className="mb-8 text-center">
          <User className="mx-auto h-10 w-10 text-primary mb-4" />
          <h1 className="text-3xl font-bold mb-2">Configura tu Perfil Social</h1>
          <p className="text-muted-foreground">
            Agrega los links públicos de las redes sociales que quieras monitorear
          </p>
        </div>

        <Card className="border-border bg-card">
          <CardHeader>
            <CardTitle>Información del Perfil</CardTitle>
            <CardDescription>
              Esta información nos ayuda a recopilar los datos correctos
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Politician Name */}
              <div className="space-y-2">
                <Label htmlFor="name">Nombre del Perfil *</Label>
                <Input
                  id="name"
                  name="name"
                  placeholder="Ej: Marca Personal"
                  value={formData.name}
                  onChange={handleChange}
                  className={errors.name ? 'border-destructive' : ''}
                />
                {errors.name && (
                  <p className="text-sm text-destructive">{errors.name}</p>
                )}
              </div>

              {/* Image Upload */}
              <div className="space-y-2">
                <Label>Imagen / Logo (opcional)</Label>
                <div className="flex items-center gap-4">
                  {formData.imagePreview ? (
                    <div className="relative">
                      <img
                        src={formData.imagePreview}
                        alt="Preview"
                        className="h-20 w-20 rounded-lg object-cover"
                      />
                      <button
                        type="button"
                        onClick={removeImage}
                        className="absolute -top-2 -right-2 rounded-full bg-destructive p-1 text-destructive-foreground"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="flex h-20 w-20 items-center justify-center rounded-lg border-2 border-dashed border-border hover:border-primary/50 transition-colors"
                    >
                      <Upload className="h-6 w-6 text-muted-foreground" />
                    </button>
                  )}
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleImageChange}
                    className="hidden"
                  />
                  <p className="text-sm text-muted-foreground">
                    JPG, PNG o GIF. Máximo 5MB.
                  </p>
                </div>
              </div>

              {/* Platform Links */}
              <div className="space-y-4">
                <Label>Links de Plataformas *</Label>
                {errors.platforms && (
                  <p className="text-sm text-destructive">{errors.platforms}</p>
                )}

                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-youtube/10">
                      <Youtube className="h-5 w-5 text-youtube" />
                    </div>
                    <Input
                      name="youtube_url"
                      placeholder="https://youtube.com/@perfil"
                      value={formData.youtube_url}
                      onChange={handleChange}
                      className="flex-1"
                    />
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-instagram/10">
                      <Instagram className="h-5 w-5 text-instagram" />
                    </div>
                    <Input
                      name="instagram_url"
                      placeholder="https://instagram.com/perfil"
                      value={formData.instagram_url}
                      onChange={handleChange}
                      className="flex-1"
                    />
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-facebook/10">
                      <Facebook className="h-5 w-5 text-facebook" />
                    </div>
                    <Input
                      name="facebook_url"
                      placeholder="https://facebook.com/perfil (opcional)"
                      value={formData.facebook_url}
                      onChange={handleChange}
                      className="flex-1"
                    />
                  </div>
                </div>
              </div>

              {/* Google Trends Name */}
              <div className="space-y-2">
                <Label htmlFor="google_trends_name">Término de búsqueda *</Label>
                <Input
                  id="google_trends_name"
                  name="google_trends_name"
                  placeholder="Ej: Marca o Persona"
                  value={formData.google_trends_name}
                  onChange={handleChange}
                  className={errors.google_trends_name ? 'border-destructive' : ''}
                />
                <p className="text-sm text-muted-foreground">
                  El nombre que usaremos para buscar tendencias en Google
                </p>
                {errors.google_trends_name && (
                  <p className="text-sm text-destructive">{errors.google_trends_name}</p>
                )}
              </div>

              <Button
                type="submit"
                className="w-full gradient-primary"
                disabled={isLoading}
              >
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Configurando...
                  </>
                ) : (
                  'Continuar al Dashboard'
                )}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Onboarding;
