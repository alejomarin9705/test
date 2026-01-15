import { createContext, useContext, useState, ReactNode } from 'react';
import { SentimentAnalysisResult } from '@/types/youtube';

export interface SelectedVideoInfo {
  videoId: string;
  title: string;
  viewCount: number;
  commentCount: number;
}

interface AnalysisContextType {
  analysisResult: SentimentAnalysisResult | null;
  setAnalysisResult: (result: SentimentAnalysisResult | null) => void;
  selectedVideoInfo: SelectedVideoInfo | null;
  setSelectedVideoInfo: (info: SelectedVideoInfo | null) => void;
}

const AnalysisContext = createContext<AnalysisContextType | undefined>(undefined);

export const AnalysisProvider = ({ children }: { children: ReactNode }) => {
  const [analysisResult, setAnalysisResult] = useState<SentimentAnalysisResult | null>(null);
  const [selectedVideoInfo, setSelectedVideoInfo] = useState<SelectedVideoInfo | null>(null);

  return (
    <AnalysisContext.Provider value={{ analysisResult, setAnalysisResult, selectedVideoInfo, setSelectedVideoInfo }}>
      {children}
    </AnalysisContext.Provider>
  );
};

export const useAnalysis = () => {
  const context = useContext(AnalysisContext);
  if (context === undefined) {
    throw new Error('useAnalysis must be used within an AnalysisProvider');
  }
  return context;
};
