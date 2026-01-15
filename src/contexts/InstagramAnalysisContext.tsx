import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { useAuth } from '@/contexts/AuthContext';

export interface InstagramComment {
  id: string;
  text: string;
  username: string;
  timestamp: string;
  likeCount: number;
  sentiment?: 'positivo' | 'neutral' | 'negativo';
}

export interface InstagramKeyword {
  word: string;
  count: number;
}

export interface InstagramAnalysisResult {
  comments: InstagramComment[];
  summary: {
    positivo: number;
    negativo: number;
    neutral: number;
    total: number;
  };
  keywords: InstagramKeyword[];
  mediaId: string;
}

interface InstagramAnalysisContextType {
  analysisResult: InstagramAnalysisResult | null;
  setAnalysisResult: (result: InstagramAnalysisResult | null) => void;
  isAnalyzing: boolean;
  setIsAnalyzing: (analyzing: boolean) => void;
  
  // Persist selected post
  selectedPostId: string | null;
  setSelectedPostId: (id: string | null) => void;
  
  // Reset function
  resetInstagramState: () => void;
}

const InstagramAnalysisContext = createContext<InstagramAnalysisContextType | undefined>(undefined);

export const InstagramAnalysisProvider = ({ children }: { children: ReactNode }) => {
  const { isAuthenticated } = useAuth();
  
  const [analysisResult, setAnalysisResult] = useState<InstagramAnalysisResult | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [selectedPostId, setSelectedPostId] = useState<string | null>(null);

  const resetInstagramState = () => {
    setAnalysisResult(null);
    setIsAnalyzing(false);
    setSelectedPostId(null);
  };

  // Reset all state when user logs out
  useEffect(() => {
    if (!isAuthenticated) {
      resetInstagramState();
    }
  }, [isAuthenticated]);

  return (
    <InstagramAnalysisContext.Provider value={{ 
      analysisResult, 
      setAnalysisResult,
      isAnalyzing,
      setIsAnalyzing,
      selectedPostId,
      setSelectedPostId,
      resetInstagramState,
    }}>
      {children}
    </InstagramAnalysisContext.Provider>
  );
};

export const useInstagramAnalysis = () => {
  const context = useContext(InstagramAnalysisContext);
  if (context === undefined) {
    throw new Error('useInstagramAnalysis must be used within an InstagramAnalysisProvider');
  }
  return context;
};