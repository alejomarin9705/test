import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './AuthContext';
import { PoliticianFormData, Platform, Politician, PoliticianSource } from '@/types';

interface PoliticianContextType {
  currentPolitician: Politician | null;
  politicianSources: PoliticianSource[];
  politicians: Politician[];
  hasCompletedOnboarding: boolean;
  /** Indica si ya se intentó cargar la lista de políticos al menos una vez */
  hasFetchedPoliticians: boolean;
  isLoading: boolean;
  setCurrentPolitician: (politician: Politician | null) => void;
  addPolitician: (formData: PoliticianFormData) => Promise<Politician>;
  selectPolitician: (politicianId: string) => void;
  refreshPoliticians: () => Promise<void>;
}

const PoliticianContext = createContext<PoliticianContextType | undefined>(undefined);

export function PoliticianProvider({ children }: { children: ReactNode }) {
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();
  const [politicians, setPoliticians] = useState<Politician[]>([]);
  const [currentPolitician, setCurrentPolitician] = useState<Politician | null>(null);
  const [politicianSources, setPoliticianSources] = useState<PoliticianSource[]>([]);
  const [internalLoading, setInternalLoading] = useState(true);
  const [hasFetchedPoliticians, setHasFetchedPoliticians] = useState(false);

  // Loading derivado: mientras Auth esté cargando, el dashboard no debe decidir redirects.
  const isLoading = authLoading || internalLoading;

  const hasCompletedOnboarding = politicians.length > 0;

  const fetchPoliticians = async () => {
    if (!user) {
      setPoliticians([]);
      setCurrentPolitician(null);
      setPoliticianSources([]);
      setHasFetchedPoliticians(false);
      setInternalLoading(false);
      return;
    }

    try {
      const { data: politiciansData, error } = await supabase
        .from('politicians')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;

      const mappedPoliticians: Politician[] = (politiciansData || []).map(p => ({
        id: p.id,
        user_id: p.user_id,
        name: (p as any).nombre || (p as any).name,
        image_url: (p as any).imagen_url || (p as any).image_url,
        cover_image_url: (p as any).imagen_portada_url || (p as any).cover_image_url || null,
        google_trends_name: (p as any).google_trends_nombre || (p as any).google_trends_name,
        biography: (p as any).biografia || (p as any).biography || null,
        created_at: p.created_at,
        country: (p as any).pais,
        position: (p as any).cargo,
        party: (p as any).partido,
        government_level: (p as any).nivel_gobierno,
        is_ruling_party: (p as any).es_oficialismo,
        election_year: (p as any).anio_eleccion,
        main_language: (p as any).idioma_principal,
        google_trends_region: (p as any).google_trends_region,
        active: (p as any).activo,
      }));

      setPoliticians(mappedPoliticians);

      // Si ya hay un currentPolitician, actualizarlo con los datos frescos
      if (currentPolitician) {
        const updatedCurrent = mappedPoliticians.find(p => p.id === currentPolitician.id);
        if (updatedCurrent) {
          setCurrentPolitician(updatedCurrent);
        }
      } else if (mappedPoliticians.length > 0) {
        setCurrentPolitician(mappedPoliticians[0]);
        await fetchPoliticianSources(mappedPoliticians[0].id);
      }
    } catch (error) {
      console.error('Error fetching politicians:', error);
    } finally {
      setHasFetchedPoliticians(true);
      setInternalLoading(false);
    }
  };

  const fetchPoliticianSources = async (politicianId: string) => {
    try {
      const { data, error } = await supabase
        .from('politician_sources')
        .select('*')
        .eq('politician_id', politicianId)
        .order('created_at', { ascending: false });

      if (error) throw error;

      const mappedSources: PoliticianSource[] = (data || []).map(s => ({
        id: s.id,
        politician_id: s.politician_id,
        platform: s.platform as Platform,
        url: s.url,
        created_at: s.created_at,
      }));

      setPoliticianSources(mappedSources);
    } catch (error) {
      console.error('Error fetching politician sources:', error);
    }
  };

  useEffect(() => {
    // Esperar a que el AuthContext termine de cargar para evitar redirects prematuros
    if (authLoading) return;

    if (isAuthenticated && user) {
      // Marcar loading sincrónicamente para que el Dashboard espere a que termine la carga
      setInternalLoading(true);
      fetchPoliticians();
    } else {
      setPoliticians([]);
      setCurrentPolitician(null);
      setPoliticianSources([]);
      setHasFetchedPoliticians(false);
      setInternalLoading(false);
    }
  }, [isAuthenticated, authLoading, user?.id]);

  const addPolitician = async (formData: PoliticianFormData): Promise<Politician> => {
    if (!user) throw new Error('User not authenticated');

    let imageUrl: string | null = null;

    // Upload image to storage if provided
    if (formData.image) {
      const fileExt = formData.image.name.split('.').pop();
      const fileName = `${user.id}/${Date.now()}.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from('politician-images')
        .upload(fileName, formData.image);

      if (uploadError) throw uploadError;

      const { data: urlData } = supabase.storage
        .from('politician-images')
        .getPublicUrl(fileName);

      imageUrl = urlData.publicUrl;
    }

    // Insert politician
    const { data: politicianData, error: politicianError } = await supabase
      .from('politicians')
      .insert({
        user_id: user.id,
        nombre: formData.name,
        imagen_url: imageUrl,
        google_trends_nombre: formData.google_trends_name || null,
      } as any)
      .select()
      .single();

    if (politicianError) throw politicianError;

    // Insert sources
    type PlatformType = 'youtube' | 'instagram' | 'facebook';
    const sources: { politician_id: string; platform: PlatformType; url: string }[] = [];

    if (formData.youtube_url) {
      sources.push({ politician_id: politicianData.id, platform: 'youtube' as PlatformType, url: formData.youtube_url });
    }
    if (formData.instagram_url) {
      sources.push({ politician_id: politicianData.id, platform: 'instagram' as PlatformType, url: formData.instagram_url });
    }
    if (formData.facebook_url) {
      sources.push({ politician_id: politicianData.id, platform: 'facebook' as PlatformType, url: formData.facebook_url });
    }

    if (sources.length > 0) {
      const { error: sourcesError } = await supabase
        .from('politician_sources')
        .insert(sources);

      if (sourcesError) throw sourcesError;
    }

    // Generate biography using OpenAI
    let biography: string | null = null;
    try {
      const { data: bioData, error: bioError } = await supabase.functions.invoke('generate-politician-bio', {
        body: { politicianName: formData.name }
      });
      
      if (!bioError && bioData?.biography) {
        biography = bioData.biography;
        // Update politician with biography
        await supabase
          .from('politicians')
          .update({ biografia: biography } as any)
          .eq('id', politicianData.id);
      }
    } catch (bioGenError) {
      console.error('Error generating biography:', bioGenError);
      // Continue without biography - not critical
    }

    const newPolitician: Politician = {
      id: politicianData.id,
      user_id: politicianData.user_id,
      name: (politicianData as any).nombre || (politicianData as any).name,
      image_url: (politicianData as any).imagen_url || (politicianData as any).image_url,
      cover_image_url: (politicianData as any).imagen_portada_url || (politicianData as any).cover_image_url || null,
      google_trends_name: (politicianData as any).google_trends_nombre || (politicianData as any).google_trends_name,
      biography,
      created_at: politicianData.created_at,
      country: (politicianData as any).pais,
      position: (politicianData as any).cargo,
      party: (politicianData as any).partido,
      government_level: (politicianData as any).nivel_gobierno,
      is_ruling_party: (politicianData as any).es_oficialismo,
      election_year: (politicianData as any).anio_eleccion,
      main_language: (politicianData as any).idioma_principal,
      google_trends_region: (politicianData as any).google_trends_region,
      active: (politicianData as any).activo,
    };

    setPoliticians(prev => [newPolitician, ...prev]);
    setCurrentPolitician(newPolitician);
    await fetchPoliticianSources(newPolitician.id);

    return newPolitician;
  };

  const selectPolitician = async (politicianId: string) => {
    const politician = politicians.find(p => p.id === politicianId);
    if (politician) {
      setCurrentPolitician(politician);
      await fetchPoliticianSources(politicianId);
    }
  };

  const refreshPoliticians = async () => {
    await fetchPoliticians();
    // Si hay un político actual, también refrescar sus sources
    if (currentPolitician) {
      await fetchPoliticianSources(currentPolitician.id);
    }
  };

  return (
    <PoliticianContext.Provider
      value={{
        currentPolitician,
        politicianSources,
        politicians,
        hasCompletedOnboarding,
        hasFetchedPoliticians,
        isLoading,
        setCurrentPolitician,
        addPolitician,
        selectPolitician,
        refreshPoliticians,
      }}
    >
      {children}
    </PoliticianContext.Provider>
  );
}

export function usePolitician() {
  const context = useContext(PoliticianContext);
  if (context === undefined) {
    throw new Error('usePolitician must be used within a PoliticianProvider');
  }
  return context;
}
