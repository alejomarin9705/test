import { useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useAnalysis } from "@/contexts/AnalysisContext";
import { extractKeywords } from "@/utils/extractKeywords";

const KeywordsSection = () => {
  const { analysisResult } = useAnalysis();

  const keywords = useMemo(() => {
    if (!analysisResult?.comments?.length) return [];
    
    const commentTexts = analysisResult.comments.map(
      (c) => c.textDisplay || c.textOriginal || ""
    );
    return extractKeywords(commentTexts, 5);
  }, [analysisResult]);

  if (keywords.length === 0) {
    return (
      <Card className="border-border bg-card">
        <CardHeader>
          <CardTitle className="text-lg">Palabras Clave</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            Analiza un video para ver las palabras más mencionadas
          </p>
        </CardContent>
      </Card>
    );
  }

  const maxCount = Math.max(...keywords.map((k) => k.count));

  return (
    <Card className="border-border bg-card">
      <CardHeader>
        <CardTitle className="text-lg">Palabras Clave</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="flex flex-wrap gap-2">
          {keywords.map((keyword) => {
            const intensity = keyword.count / maxCount;
            const opacity = 0.3 + intensity * 0.7;

            return (
              <Badge
                key={keyword.word}
                variant="secondary"
                className="px-3 py-1.5 text-sm transition-transform hover:scale-105"
                style={{
                  backgroundColor: `hsl(var(--primary) / ${opacity})`,
                  color: intensity > 0.5 ? "hsl(var(--primary-foreground))" : "hsl(var(--foreground))",
                }}
              >
                {keyword.word}
                <span className="ml-1.5 text-xs opacity-70">({keyword.count})</span>
              </Badge>
            );
          })}
        </div>
        <p className="mt-4 text-xs text-muted-foreground">
          Top 5 palabras más mencionadas en los comentarios analizados
        </p>
      </CardContent>
    </Card>
  );
};

export default KeywordsSection;
