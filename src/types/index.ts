// Tipos para el MVP de Social Listening
// Preparados para integración con Supabase

export type Platform = 'youtube' | 'instagram' | 'facebook';

export type SentimentType = 'positivo' | 'negativo' | 'neutral';

export type FeelingType = 'nostalgia' | 'hype' | 'decepcion' | 'neutral';

export interface User {
  id: string;
  email: string;
  created_at: string;
}

export interface Politician {
  id: string;
  user_id: string;
  name: string;
  image_url: string | null;
  cover_image_url: string | null;
  google_trends_name: string;
  biography?: string | null;
  created_at: string;
  // Nuevos campos
  country?: string | null;
  position?: string | null;
  party?: string | null;
  government_level?: string | null;
  is_ruling_party?: boolean | null;
  election_year?: number | null;
  main_language?: string | null;
  google_trends_region?: string | null;
  active?: boolean | null;
}

export interface PoliticianSource {
  id: string;
  politician_id: string;
  platform: Platform;
  url: string;
  created_at: string;
}

export interface Comment {
  id: string;
  politician_id: string;
  platform: Platform;
  text: string;
  date: string;
  source_url: string;
  sentiment?: SentimentType;
  feeling?: FeelingType;
}

export interface MetricSnapshot {
  id: string;
  politician_id: string;
  platform: Platform;
  metric_type: 'subscribers' | 'views' | 'followers';
  value: number;
  date: string;
}

export interface Keyword {
  word: string;
  count: number;
  politician_id?: string;
}

export interface SentimentSummary {
  dominant: SentimentType;
  breakdown: {
    positivo: number;
    negativo: number;
    neutral: number;
  };
}

// Formularios
export interface PoliticianFormData {
  name: string;
  image: File | null;
  imagePreview: string | null;
  youtube_url: string;
  instagram_url: string;
  facebook_url: string;
  google_trends_name: string;
}

export interface LoginFormData {
  email: string;
  password: string;
}

export interface RegisterFormData {
  email: string;
  password: string;
  confirmPassword: string;
}

// Legacy alias to ease migration (optional, can remove later)
export type Artist = Politician;
export type ArtistSource = PoliticianSource;
export type ArtistFormData = PoliticianFormData;
