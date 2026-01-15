import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useInstagramAnalysis } from "@/contexts/InstagramAnalysisContext";
import { Tag } from "lucide-react";

const InstagramKeywords = () => {
  const { analysisResult } = useInstagramAnalysis();

  if (!analysisResult) return null;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg flex items-center gap-2">
          <Tag className="w-4 h-4" />
          Temas Frecuentes
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="flex flex-wrap gap-2">
          {analysisResult.keywords.map((keyword, index) => (
            <div 
              key={index}
              className="px-3 py-1 bg-secondary rounded-full text-sm font-medium flex items-center gap-2"
            >
              <span>{keyword.word}</span>
              <span className="bg-white/50 px-1.5 rounded-full text-xs">
                {keyword.count}
              </span>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
};

export default InstagramKeywords;
