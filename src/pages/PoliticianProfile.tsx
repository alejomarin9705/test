import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { usePolitician } from "@/contexts/PoliticianContext";
import { useAuth } from "@/contexts/AuthContext";
import { useYouTubeStats } from "@/hooks/useYouTubeStats";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowLeft, Music, Youtube, Instagram, Facebook, Save, Upload, Camera, Pencil, Loader2, RefreshCw, MapPin, User, Building, Flag, Globe } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";

// Función para formatear números grandes
const formatNumber = (num: number): string => {
  if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
  if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
  return num.toString();
};

const PoliticianProfile = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { currentPolitician, politicianSources, refreshPoliticians } = usePolitician();
  
  // Obtener estadísticas reales de las APIs
  const { data: youtubeStats, isLoading: loadingYouTube } = useYouTubeStats(currentPolitician?.id);
  
  // Calcular totales
  const totalFollowers = youtubeStats?.subscriberCount || 0;
  const isLoadingStats = loadingYouTube;

  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isSavingCover, setIsSavingCover] = useState(false);
  const [isRegeneratingBio, setIsRegeneratingBio] = useState(false);
  const [name, setName] = useState(currentPolitician?.name || "");
  const [googleTrendsName, setGoogleTrendsName] = useState(currentPolitician?.google_trends_name || "");
  
  // New fields state
  const [country, setCountry] = useState(currentPolitician?.country || "Colombia");
  const [position, setPosition] = useState(currentPolitician?.position || "");
  const [party, setParty] = useState(currentPolitician?.party || "");
  const [governmentLevel, setGovernmentLevel] = useState(currentPolitician?.government_level || "nacional");
  const [isRulingParty, setIsRulingParty] = useState(currentPolitician?.is_ruling_party || false);
  const [electionYear, setElectionYear] = useState(currentPolitician?.election_year?.toString() || "");
  const [mainLanguage, setMainLanguage] = useState(currentPolitician?.main_language || "es-CO");
  const [googleTrendsRegion, setGoogleTrendsRegion] = useState(currentPolitician?.google_trends_region || "CO");
  const [active, setActive] = useState(currentPolitician?.active !== false);

  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [coverImagePreview, setCoverImagePreview] = useState<string | null>(null);

  const [sources, setSources] = useState({
    youtube: politicianSources.find((s) => s.platform === "youtube")?.url || "",
    instagram: politicianSources.find((s) => s.platform === "instagram")?.url || "",
    facebook: politicianSources.find((s) => s.platform === "facebook")?.url || "",
  });

  if (!user) {
    navigate("/login");
    return null;
  }

  if (!currentPolitician) {
    navigate("/onboarding");
    return null;
  }

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setImageFile(file);
      setImagePreview(URL.createObjectURL(file));
    }
  };

  // Guardar portada automáticamente al seleccionarla
  const handleCoverImageChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setCoverImagePreview(URL.createObjectURL(file));
    setIsSavingCover(true);

    try {
      const fileExt = file.name.split(".").pop();
      const fileName = `cover-${currentPolitician.id}-${Date.now()}.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from("politician-images")
        .upload(fileName, file, { upsert: true });

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from("politician-images")
        .getPublicUrl(fileName);

      const { error: updateError } = await supabase
        .from("politicians")
        .update({ imagen_portada_url: publicUrl } as any)
        .eq("id", currentPolitician.id);

      if (updateError) throw updateError;

      await refreshPoliticians();
      toast.success("Portada actualizada");
    } catch (error: any) {
      toast.error(error.message || "Error al guardar la portada");
      setCoverImagePreview(null);
    } finally {
      setIsSavingCover(false);
    }
  };

  const handleSave = async () => {
    if (!name.trim()) {
      toast.error("El nombre del político es requerido");
      return;
    }

    setIsSaving(true);
    try {
      let imageUrl = currentPolitician.image_url;

      // Upload new profile image if selected
      if (imageFile) {
        const fileExt = imageFile.name.split(".").pop();
        const fileName = `${currentPolitician.id}-${Date.now()}.${fileExt}`;

        const { error: uploadError } = await supabase.storage
          .from("politician-images")
          .upload(fileName, imageFile, { upsert: true });

        if (uploadError) throw uploadError;

        const {
          data: { publicUrl },
        } = supabase.storage.from("politician-images").getPublicUrl(fileName);

        imageUrl = publicUrl;
      }

      // Update politician
      const { error: politicianError } = await supabase
        .from("politicians")
        .update({
          nombre: name.trim(),
          google_trends_nombre: googleTrendsName.trim() || null,
          imagen_url: imageUrl,
          
          // Nuevos campos
          pais: country.trim(),
          cargo: position.trim() || null,
          partido: party.trim() || null,
          nivel_gobierno: governmentLevel,
          es_oficialismo: isRulingParty,
          anio_eleccion: electionYear ? parseInt(electionYear) : null,
          idioma_principal: mainLanguage.trim(),
          google_trends_region: googleTrendsRegion.trim(),
          activo: active,
        } as any)
        .eq("id", currentPolitician.id);

      if (politicianError) throw politicianError;

      // Update sources - check if exists then update or insert
      const platforms = ["youtube", "instagram", "facebook"] as const;

      for (const platform of platforms) {
        const url = sources[platform].trim();

        // Check if source already exists for this platform
        const { data: existingSource } = await supabase
          .from("politician_sources")
          .select("id")
          .eq("politician_id", currentPolitician.id)
          .eq("platform", platform)
          .maybeSingle();

        if (url) {
          if (existingSource) {
            // Update existing source
            await supabase
              .from("politician_sources")
              .update({ url })
              .eq("id", existingSource.id);
          } else {
            // Insert new source
            await supabase
              .from("politician_sources")
              .insert({ politician_id: currentPolitician.id, platform, url });
          }
        } else if (existingSource) {
          // Delete if URL is empty and source exists
          await supabase.from("politician_sources").delete().eq("id", existingSource.id);
        }
      }

      await refreshPoliticians();
      setIsEditing(false);
      toast.success("Perfil actualizado correctamente");
    } catch (error: any) {
      toast.error(error.message || "Error al guardar");
    } finally {
      setIsSaving(false);
    }
  };

  const handleRegenerateBio = async () => {
    setIsRegeneratingBio(true);
    try {
      const { data: bioData, error: bioError } = await supabase.functions.invoke('generate-politician-bio', {
        body: { politicianName: currentPolitician.name }
      });
      
      if (bioError) throw bioError;
      
      if (bioData?.biography) {
        await supabase
          .from('politicians')
          .update({ biografia: bioData.biography } as any)
          .eq('id', currentPolitician.id);
        
        await refreshPoliticians();
        toast.success("Biografía regenerada");
      }
    } catch (error: any) {
      toast.error(error.message || "Error al regenerar biografía");
    } finally {
      setIsRegeneratingBio(false);
    }
  };

  const getPlatformIcon = (platform: string, size: string = "h-5 w-5") => {
    switch (platform) {
      case "youtube":
        return <Youtube className={`${size} text-youtube`} />;
      case "instagram":
        return <Instagram className={`${size} text-instagram`} />;
      case "facebook":
        return <Facebook className={`${size} text-facebook`} />;
      default:
        return null;
    }
  };

  const connectedPlatforms = (["youtube", "instagram", "facebook"] as const).filter(
    (platform) => sources[platform],
  );

  return (
    <div className="min-h-screen bg-background dark">
      {/* Header */}
      <header className="sticky top-0 z-50 border-b border-border bg-background/80 backdrop-blur-lg">
        <div className="container mx-auto flex h-16 items-center justify-between px-4">
          <Button variant="ghost" onClick={() => navigate("/dashboard")} className="text-foreground">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Volver al Dashboard
          </Button>
          <div className="flex items-center gap-2">
            <Music className="h-6 w-6 text-primary" />
            <span className="text-xl font-bold">SocialPulse</span>
          </div>
        </div>
      </header>

      <main className="container mx-auto max-w-4xl px-4 py-8">
        {/* Profile Hero Section */}
        <div className="relative mb-8 overflow-hidden rounded-2xl">
          {/* Cover Image / Banner - Now contains everything */}
          <div className="profile-cover relative h-80 sm:h-96">
            {/* Cover image if exists */}
            {(coverImagePreview || currentPolitician.cover_image_url) && (
              <img
                src={coverImagePreview || currentPolitician.cover_image_url || ""}
                alt="Portada"
                className="absolute inset-0 w-full h-full object-cover"
              />
            )}

            {/* Gradient overlay */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/50 to-black/20 z-10" />

            {/* Decorative elements (only when no cover image) */}
            {!coverImagePreview && !currentPolitician.cover_image_url && (
              <div className="absolute inset-0 overflow-hidden">
                <div className="absolute -top-20 -right-20 w-80 h-80 rounded-full bg-primary/30 blur-3xl" />
                <div className="absolute -bottom-20 -left-20 w-60 h-60 rounded-full bg-accent/20 blur-3xl" />
              </div>
            )}

            {/* Cover upload button */}
            <Label htmlFor="cover-upload" className={`absolute top-4 right-4 z-30 ${isSavingCover ? 'pointer-events-none' : 'cursor-pointer'}`}>
              <div className="flex items-center gap-2 px-4 py-2 rounded-lg bg-black/50 hover:bg-black/70 text-white transition-colors backdrop-blur-sm border border-white/10">
                {isSavingCover ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Camera className="h-4 w-4" />
                )}
                <span className="text-sm font-medium">
                  {isSavingCover ? 'Guardando...' : (currentPolitician.cover_image_url || coverImagePreview ? 'Cambiar portada' : 'Agregar portada')}
                </span>
              </div>
            </Label>
            <Input
              id="cover-upload"
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleCoverImageChange}
            />

            {/* Content inside cover */}
            <div className="absolute inset-0 z-20 flex flex-col justify-end p-6">
              {/* Avatar & Profile Info Row */}
            <div className="flex items-end gap-4 sm:gap-6 mb-6">
              {/* Avatar */}
              <Label htmlFor="avatar-upload" className="cursor-pointer group relative flex-shrink-0">
                <div className="relative">
                  <div className="profile-avatar-ring">
                    {imagePreview || currentPolitician.image_url ? (
                      <img
                        src={imagePreview || currentPolitician.image_url || ""}
                        alt={currentPolitician.name}
                        className="h-24 w-24 sm:h-32 sm:w-32 rounded-full object-cover border-4 border-white/20"
                      />
                    ) : (
                      <div className="flex h-24 w-24 sm:h-32 sm:w-32 items-center justify-center rounded-full bg-card/80 border-4 border-white/20">
                        <User className="h-12 w-12 text-primary" />
                      </div>
                    )}
                  </div>
                  {/* Hover overlay */}
                  <div className="absolute inset-0 flex items-center justify-center rounded-full bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                    <div className="flex flex-col items-center gap-1 text-white">
                      <Camera className="h-5 w-5" />
                      <span className="text-xs font-medium">Cambiar</span>
                    </div>
                  </div>
                </div>
              </Label>
              <Input id="avatar-upload" type="file" accept="image/*" className="hidden" onChange={handleImageChange} />

              {/* Profile Name & Badge */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <h1 className="text-2xl sm:text-4xl font-bold text-white truncate">{currentPolitician.name}</h1>
                  <div className="flex-shrink-0 h-5 w-5 sm:h-6 sm:w-6 rounded-full bg-primary flex items-center justify-center">
                    <svg className="h-3 w-3 sm:h-4 sm:w-4 text-white" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/>
                    </svg>
                  </div>
                </div>
                <span className="text-xs sm:text-sm text-white/70 font-medium tracking-wide uppercase">
                  Perfil Público
                </span>
              </div>
            </div>

              {/* Stats Row */}
              <div className="flex flex-wrap items-center justify-between gap-4">
                {/* Stats */}
                <div className="flex flex-wrap items-center gap-4 sm:gap-8">
                  <div className="text-center sm:text-left">
                    {isLoadingStats ? (
                      <div className="h-7 w-16 bg-white/20 rounded animate-pulse" />
                    ) : (
                      <p className="text-lg sm:text-2xl font-bold text-white">{formatNumber(totalFollowers)}</p>
                    )}
                    <p className="text-xs sm:text-sm text-white/60">Seguidores Totales</p>
                  </div>
                  <div className="hidden sm:block w-px h-10 bg-white/20" />
                  <div className="text-center sm:text-left">
                    {loadingYouTube ? (
                      <div className="h-7 w-16 bg-white/20 rounded animate-pulse" />
                    ) : (
                      <p className="text-lg sm:text-2xl font-bold text-white">{formatNumber(youtubeStats?.subscriberCount || 0)}</p>
                    )}
                    <p className="text-xs sm:text-sm text-white/60">Suscriptores YouTube</p>
                  </div>
                </div>

                {/* Edit Button */}
                <div className="flex-shrink-0">
                  {!isEditing ? (
                    <Button 
                      onClick={() => setIsEditing(true)} 
                      variant="outline"
                      className="gap-2 border-primary text-primary hover:bg-primary hover:text-primary-foreground"
                    >
                      <Pencil className="h-4 w-4" />
                      Editar Perfil
                    </Button>
                  ) : (
                    <div className="flex gap-2">
                      <Button variant="outline" onClick={() => setIsEditing(false)} className="text-white border-white/30 hover:bg-white/10">
                        Cancelar
                      </Button>
                      <Button onClick={handleSave} disabled={isSaving}>
                        <Save className="mr-2 h-4 w-4" />
                        {isSaving ? "Guardando..." : "Guardar"}
                      </Button>
                    </div>
                  )}
                </div>
              </div>

              {/* Connected Platforms */}
              {connectedPlatforms.length > 0 && (
                <div className="flex items-center gap-3 mt-4">
                  {connectedPlatforms.map((platform) => (
                    <a
                      key={platform}
                      href={sources[platform]}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-2 rounded-full bg-white/10 hover:bg-white/20 transition-colors"
                    >
                      {getPlatformIcon(platform, "h-5 w-5")}
                    </a>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Edit Form */}
        {isEditing && (
          <Card className="animate-fade-in">
            <CardHeader>
              <CardTitle>Editar Información</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Name */}
              <div className="space-y-2">
                <Label>Nombre del Perfil</Label>
                <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Nombre del perfil" />
              </div>

              {/* Google Trends Name */}
              <div className="space-y-2">
                <Label>Término de búsqueda</Label>
                <Input
                  value={googleTrendsName}
                  onChange={(e) => setGoogleTrendsName(e.target.value)}
                  placeholder="Término para búsquedas en Google Trends"
                />
                <p className="text-xs text-muted-foreground">
                  Nombre alternativo usado para buscar tendencias en Google
                </p>
              </div>

              {/* Información del Perfil */}
              <div className="space-y-4">
                <h3 className="text-lg font-medium">Detalles del Perfil</h3>
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label>Rol / Título</Label>
                    <Input value={position} onChange={(e) => setPosition(e.target.value)} placeholder="Ej. Influencer" />
                  </div>
                  <div className="space-y-2">
                    <Label>Organización / Grupo</Label>
                    <Input value={party} onChange={(e) => setParty(e.target.value)} placeholder="Ej. Grupo X" />
                  </div>
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label>Nivel de Alcance</Label>
                    <Select value={governmentLevel || "nacional"} onValueChange={setGovernmentLevel}>
                      <SelectTrigger>
                        <SelectValue placeholder="Seleccionar nivel" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="local">Local</SelectItem>
                        <SelectItem value="departamental">Regional</SelectItem>
                        <SelectItem value="nacional">Nacional</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Año Objetivo</Label>
                    <Input 
                      type="number" 
                      value={electionYear} 
                      onChange={(e) => setElectionYear(e.target.value)} 
                      placeholder="2026" 
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-4 p-4 border rounded-lg bg-card/50">
                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label>Perfil Oficial</Label>
                      <p className="text-xs text-muted-foreground">¿Es una cuenta verificada u oficial?</p>
                    </div>
                    <Switch checked={isRulingParty} onCheckedChange={setIsRulingParty} />
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label>Activo</Label>
                      <p className="text-xs text-muted-foreground">¿El perfil está activo para monitoreo?</p>
                    </div>
                    <Switch checked={active} onCheckedChange={setActive} />
                  </div>
                </div>
              </div>

              {/* Configuración Regional */}
              <div className="space-y-4">
                <h3 className="text-lg font-medium">Configuración Regional</h3>
                <div className="grid gap-4 md:grid-cols-3">
                  <div className="space-y-2">
                    <Label>País</Label>
                    <Input value={country} onChange={(e) => setCountry(e.target.value)} />
                  </div>
                  <div className="space-y-2">
                    <Label>Idioma Principal</Label>
                    <Input value={mainLanguage} onChange={(e) => setMainLanguage(e.target.value)} />
                  </div>
                  <div className="space-y-2">
                    <Label>Región Google Trends</Label>
                    <Input value={googleTrendsRegion} onChange={(e) => setGoogleTrendsRegion(e.target.value)} />
                  </div>
                </div>
              </div>

              {/* Sources */}
              <div className="space-y-4">
                <Label>URLs de Plataformas</Label>
                {(["youtube", "instagram", "facebook"] as const).map((platform) => (
                  <div key={platform} className="flex items-center gap-3">
                    <div className="flex-shrink-0 w-8">{getPlatformIcon(platform)}</div>
                    <Input
                      value={sources[platform]}
                      onChange={(e) => setSources({ ...sources, [platform]: e.target.value })}
                      placeholder={`URL de ${platform.charAt(0).toUpperCase() + platform.slice(1)}`}
                      className="flex-1"
                    />
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}
      </main>
    </div>
  );
};

export default PoliticianProfile;
