import { Politician, PoliticianSource, Comment, MetricSnapshot, Keyword, SentimentSummary } from '@/types';

// Político de ejemplo
export const mockPolitician: Politician = {
  id: 'politician-1',
  user_id: 'user-1',
  name: 'Luna Mendez',
  image_url: null,
  cover_image_url: null,
  google_trends_name: 'Luna Mendez política',
  created_at: '2024-01-15T10:00:00Z',
};

export const mockPoliticianSources: PoliticianSource[] = [
  {
    id: 'source-1',
    politician_id: 'politician-1',
    platform: 'youtube',
    url: 'https://youtube.com/@lunamendez',
    created_at: '2024-01-15T10:00:00Z',
  },
  {
    id: 'source-3',
    politician_id: 'politician-1',
    platform: 'instagram',
    url: 'https://instagram.com/lunamendez',
    created_at: '2024-01-15T10:00:00Z',
  },
];

// Métricas simuladas
export const mockMetrics: MetricSnapshot[] = [
  {
    id: 'metric-1',
    politician_id: 'politician-1',
    platform: 'youtube',
    metric_type: 'subscribers',
    value: 245000,
    date: '2024-12-16T00:00:00Z',
  },
  {
    id: 'metric-3',
    politician_id: 'politician-1',
    platform: 'instagram',
    metric_type: 'followers',
    value: 156000,
    date: '2024-12-16T00:00:00Z',
  },
];

// Comentarios simulados variados
export const mockComments: Comment[] = [
  {
    id: 'comment-1',
    politician_id: 'politician-1',
    platform: 'youtube',
    text: 'Este discurso me recuerda por qué confiamos en ella, qué esperanza 😭❤️',
    date: '2024-12-15T14:30:00Z',
    source_url: 'https://youtube.com/watch?v=abc123',
    sentiment: 'positivo',
    feeling: 'nostalgia',
  },
  {
    id: 'comment-2',
    politician_id: 'politician-1',
    platform: 'instagram',
    text: '¡No puedo esperar a ver los resultados! Luna siempre cumple 🔥🔥',
    date: '2024-12-15T12:15:00Z',
    source_url: 'https://instagram.com/p/xyz789',
    sentiment: 'positivo',
    feeling: 'hype',
  },
  {
    id: 'comment-3',
    politician_id: 'politician-1',
    platform: 'youtube',
    text: 'Honestamente esperaba más de esta propuesta... no es su mejor trabajo',
    date: '2024-12-14T18:45:00Z',
    source_url: 'https://youtube.com/watch?v=def456',
    sentiment: 'negativo',
    feeling: 'decepcion',
  },
  {
    id: 'comment-5',
    politician_id: 'politician-1',
    platform: 'instagram',
    text: 'Me encanta cómo mantiene su cercanía con la gente después de tantos años',
    date: '2024-12-13T22:00:00Z',
    source_url: 'https://instagram.com/p/lmn456',
    sentiment: 'positivo',
    feeling: 'nostalgia',
  },
  {
    id: 'comment-6',
    politician_id: 'politician-1',
    platform: 'youtube',
    text: 'El mensaje del video es muy potente, me hizo reflexionar 💜',
    date: '2024-12-13T16:30:00Z',
    source_url: 'https://youtube.com/watch?v=ghi789',
    sentiment: 'positivo',
    feeling: 'nostalgia',
  },
  {
    id: 'comment-7',
    politician_id: 'politician-1',
    platform: 'facebook',
    text: 'Información sobre el mitin en CDMX? Alguien sabe fechas?',
    date: '2024-12-12T11:45:00Z',
    source_url: 'https://facebook.com/lunamendez/posts/123',
    sentiment: 'neutral',
    feeling: 'neutral',
  },
  {
    id: 'comment-8',
    politician_id: 'politician-1',
    platform: 'instagram',
    text: '¡VISITA AL NORTE POR FAVOR! 🇲🇽',
    date: '2024-12-12T09:00:00Z',
    source_url: 'https://instagram.com/p/rst012',
    sentiment: 'positivo',
    feeling: 'hype',
  },
];

// Palabras clave más repetidas
export const mockKeywords: Keyword[] = [
  { word: 'propuesta', count: 120, politician_id: 'politician-1' },
  { word: 'seguridad', count: 95, politician_id: 'politician-1' },
  { word: 'mitin', count: 80, politician_id: 'politician-1' },
  { word: 'confianza', count: 75, politician_id: 'politician-1' },
  { word: 'presidenta', count: 60, politician_id: 'politician-1' },
  { word: 'méxico', count: 55, politician_id: 'politician-1' },
  { word: 'esperanza', count: 45, politician_id: 'politician-1' },
  { word: 'video', count: 40, politician_id: 'politician-1' },
];

// Resumen de sentimiento
export const mockSentimentSummary: SentimentSummary = {
  dominant: 'positivo',
  breakdown: {
    positivo: 75,
    negativo: 10,
    neutral: 15,
  },
};

// Insight generado (simulado)
export const mockInsight = `La conversación de los últimos 7 días muestra un **alto nivel de apoyo** a la nueva propuesta de seguridad, con el 40% de los comentarios expresando confianza. 

El sentimiento de **esperanza** (35%) está presente principalmente en YouTube, donde los ciudadanos reaccionan positivamente al último discurso.

**Punto de atención:** Se detecta interés creciente en visitas a regiones del norte - múltiples menciones de estados fronterizos.

**Recomendación:** Considerar anunciar fechas de gira regional para capitalizar el interés.`;

// Conteo de comentarios últimos 7 días
export const mockCommentsLast7Days = 127;

// Distribución por plataforma
export const mockPlatformDistribution = [
  { platform: 'YouTube', value: 45, color: '#FF0000', sentiment: { positivo: 62, neutral: 18, negativo: 20 } },
  { platform: 'Instagram', value: 32, color: '#E4405F', sentiment: { positivo: 85, neutral: 10, negativo: 5 } },
  { platform: 'Facebook', value: 5, color: '#1877F2', sentiment: { positivo: 40, neutral: 40, negativo: 20 } },
];
