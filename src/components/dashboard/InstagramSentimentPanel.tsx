import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useInstagramAnalysis } from "@/contexts/InstagramAnalysisContext";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";

const InstagramSentimentPanel = () => {
  const { analysisResult } = useInstagramAnalysis();

  if (!analysisResult) return null;

  const sentimentData = [
    { name: 'Positivo', value: analysisResult.summary.positivo, color: '#22c55e' },
    { name: 'Neutral', value: analysisResult.summary.neutral, color: '#94a3b8' },
    { name: 'Negativo', value: analysisResult.summary.negativo, color: '#ef4444' },
  ];

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Sentimiento</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="h-[200px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={sentimentData}
                cx="50%"
                cy="50%"
                innerRadius={60}
                outerRadius={80}
                paddingAngle={5}
                dataKey="value"
              >
                {sentimentData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>
        <div className="flex justify-center gap-4 mt-4 text-sm">
          {sentimentData.map((item) => (
            <div key={item.name} className="flex items-center gap-1">
              <div className="w-3 h-3 rounded-full" style={{ backgroundColor: item.color }} />
              <span>{item.name} ({item.value}%)</span>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
};

export default InstagramSentimentPanel;
