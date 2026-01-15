import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useInstagramAnalysis } from "@/contexts/InstagramAnalysisContext";
import { BrainCircuit } from "lucide-react";

const InstagramSummary = () => {
  const { analysisResult } = useInstagramAnalysis();

  if (!analysisResult) return null;

  return (
    <Card className="col-span-1 md:col-span-2">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          <BrainCircuit className="w-5 h-5 text-primary" />
          Resumen de Análisis con IA
        </CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-gray-700 leading-relaxed">
          {analysisResult.summary}
        </p>
      </CardContent>
    </Card>
  );
};

export default InstagramSummary;
