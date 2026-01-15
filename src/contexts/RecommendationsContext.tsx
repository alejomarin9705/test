import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { useAuth } from '@/contexts/AuthContext';

export interface PlatformRecommendation {
  status: 'positivo' | 'neutral' | 'negativo';
  percentage: number;
  analysis: string;
  actions: string[];
  alert?: string;
  videoTitle?: string;
  postTitle?: string;
}

export type PlatformName = 'YouTube' | 'Spotify' | 'Instagram' | 'TikTok' | 'Reddit' | 'Facebook';

interface RecommendationsContextType {
  recommendations: Record<PlatformName, PlatformRecommendation | null>;
  setRecommendation: (platform: PlatformName, rec: PlatformRecommendation | null) => void;
  resetRecommendations: () => void;
}

const defaultRecommendations: Record<PlatformName, PlatformRecommendation | null> = {
  YouTube: null,
  Spotify: null,
  Instagram: null,
  TikTok: null,
  Reddit: null,
  Facebook: null,
};

const RecommendationsContext = createContext<RecommendationsContextType | undefined>(undefined);

export const RecommendationsProvider = ({ children }: { children: ReactNode }) => {
  const { isAuthenticated } = useAuth();
  
  const [recommendations, setRecommendations] = useState<Record<PlatformName, PlatformRecommendation | null>>(
    { ...defaultRecommendations }
  );

  const setRecommendation = (platform: PlatformName, rec: PlatformRecommendation | null) => {
    setRecommendations(prev => ({
      ...prev,
      [platform]: rec,
    }));
  };

  const resetRecommendations = () => {
    setRecommendations({ ...defaultRecommendations });
  };

  // Reset all state when user logs out
  useEffect(() => {
    if (!isAuthenticated) {
      resetRecommendations();
    }
  }, [isAuthenticated]);

  return (
    <RecommendationsContext.Provider value={{ 
      recommendations, 
      setRecommendation,
      resetRecommendations,
    }}>
      {children}
    </RecommendationsContext.Provider>
  );
};

export const useRecommendations = () => {
  const context = useContext(RecommendationsContext);
  if (context === undefined) {
    throw new Error('useRecommendations must be used within a RecommendationsProvider');
  }
  return context;
};