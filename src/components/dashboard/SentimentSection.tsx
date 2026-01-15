import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useAnalysis } from '@/contexts/AnalysisContext';
import { SentimentType } from '@/types';
import { BarChart3 } from 'lucide-react';

const SentimentSection = () => {
  const { analysisResult } = useAnalysis();

  const getSentimentColor = (sentiment: SentimentType) => {
    switch (sentiment) {
      case 'positivo':
        return 'bg-sentiment-positive';
      case 'negativo':
        return 'bg-sentiment-negative';
      case 'neutral':
      default:
        return 'bg-sentiment-neutral';
    }
  };

  const getSentimentLabel = (sentiment: SentimentType) => {
    switch (sentiment) {
      case 'positivo':
        return 'Positivo';
      case 'negativo':
        return 'Negativo';
      case 'neutral':
        return 'Neutral';
    }
  };

  const getDominantLabel = (sentiment: SentimentType) => {
    switch (sentiment) {
      case 'positivo':
        return '🟢 Positivo';
      case 'negativo':
        return '🔴 Negativo';
      case 'neutral':
        return '⚪ Neutral';
    }
  };

  // Si no hay análisis, mostrar estado vacío
  if (!analysisResult) {
    return (
      <Card className="border-border bg-card">
        <CardHeader>
          <CardTitle className="text-lg">Sentimiento</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col items-center justify-center py-8 text-center">
            <BarChart3 className="h-12 w-12 text-muted-foreground/50 mb-3" />
            <p className="text-sm text-muted-foreground">
              Analiza un video para ver el sentimiento
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  // Calcular datos reales desde el análisis
  const { positivo, neutral, negativo } = analysisResult.summary;
  const total = positivo + neutral + negativo;

  const breakdown = {
    positivo,
    neutral,
    negativo
  };

  // Determinar sentimiento dominante
  const getDominantSentiment = (): SentimentType => {
    if (positivo >= neutral && positivo >= negativo) return 'positivo';
    if (negativo >= positivo && negativo >= neutral) return 'negativo';
    return 'neutral';
  };

  const sentiments: SentimentType[] = ['positivo', 'negativo', 'neutral'];

  return (
    <Card className="border-border bg-card">
      <CardHeader>
        <CardTitle className="text-lg">Sentimiento</CardTitle>
      </CardHeader>
      <CardContent>
        {/* Dominant Sentiment */}
        <div className="mb-4 rounded-lg bg-secondary/50 p-3 text-center">
          <p className="text-xs text-muted-foreground mb-1">Sentimiento dominante</p>
          <p className="text-xl font-semibold">{getDominantLabel(getDominantSentiment())}</p>
        </div>

        {/* Breakdown */}
        <div className="space-y-3">
          {sentiments.map((sentiment) => {
            const value = breakdown[sentiment];
            const percentage = total > 0 ? Math.round((value / total) * 100) : 0;
            
            return (
              <div key={sentiment}>
                <div className="mb-1 flex justify-between text-sm">
                  <span>{getSentimentLabel(sentiment)}</span>
                  <span className="text-muted-foreground">{percentage}%</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-secondary">
                  <div
                    className={`h-full transition-all duration-500 ${getSentimentColor(sentiment)}`}
                    style={{ width: `${percentage}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
};

export default SentimentSection;
