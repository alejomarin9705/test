import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useAnalysis } from '@/contexts/AnalysisContext';
import { Youtube, Activity, Minus } from 'lucide-react';
import { RadialBarChart, RadialBar, PolarAngleAxis, ResponsiveContainer } from 'recharts';

interface GaugeChartProps {
  score: number;
  color: string;
  bgColor: string;
  icon: React.ReactNode;
  label: string;
  detail: string;
  statusLabel: string;
  statusColor: string;
}

const GaugeChart = ({ score, color, bgColor, icon, label, detail, statusLabel, statusColor }: GaugeChartProps) => {
  const data = [{ value: score, fill: color }];
  
  return (
    <div className="flex flex-col items-center">
      <div className="relative w-full max-w-[180px] h-[120px]">
        <ResponsiveContainer width="100%" height="100%">
          <RadialBarChart
            cx="50%"
            cy="100%"
            innerRadius="70%"
            outerRadius="100%"
            startAngle={180}
            endAngle={0}
            data={data}
            barSize={12}
          >
            <PolarAngleAxis
              type="number"
              domain={[0, 100]}
              angleAxisId={0}
              tick={false}
            />
            <RadialBar
              background={{ fill: bgColor }}
              dataKey="value"
              cornerRadius={10}
              animationBegin={0}
              animationDuration={1000}
              animationEasing="ease-out"
            />
          </RadialBarChart>
        </ResponsiveContainer>
        
        {/* Score centrado */}
        <div className="absolute inset-0 flex flex-col items-center justify-end pb-2">
          <div className="flex items-center gap-1.5 mb-1">
            {icon}
            <span className="text-xs font-medium text-muted-foreground">{label}</span>
          </div>
          <span className="text-3xl font-bold text-foreground">{score}</span>
        </div>
      </div>
      
      {/* Status y detalle */}
      <div className="mt-2 text-center">
        <span className={`text-sm font-semibold ${statusColor}`}>{statusLabel}</span>
        <p className="text-xs text-muted-foreground mt-0.5">{detail}</p>
      </div>
    </div>
  );
};

const PlatformDistributionChart = () => {
  const { analysisResult } = useAnalysis();

  // Si no hay análisis de ninguna plataforma, mostrar estado vacío
  if (!analysisResult) {
    return (
      <Card className="bg-card border-border">
        <CardHeader className="pb-2">
          <CardTitle className="text-lg font-semibold text-foreground flex items-center gap-2">
            <Activity className="h-5 w-5 text-primary" />
            Health Score por Plataforma
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-[200px] flex flex-col items-center justify-center text-center">
            <Minus className="h-12 w-12 text-muted-foreground/40 mb-3" />
            <p className="text-sm text-muted-foreground">
              Analiza un video para ver el health score
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  // Calcular Health Score para YouTube (basado en comentarios positivos)
  const youtubeTotal = analysisResult?.summary?.total || 0;
  const youtubePositive = analysisResult?.summary?.positivo || 0;
  const youtubeScore = youtubeTotal > 0 ? Math.round((youtubePositive / youtubeTotal) * 100) : 0;

  const getScoreColor = (score: number) => {
    if (score >= 70) return 'text-green-500';
    if (score >= 40) return 'text-yellow-500';
    return 'text-red-500';
  };

  const getScoreLabel = (score: number) => {
    if (score >= 70) return 'Excelente';
    if (score >= 40) return 'Regular';
    return 'Bajo';
  };

  const hasYoutube = youtubeTotal > 0;

  return (
    <Card className="bg-card border-border">
      <CardHeader className="pb-2">
        <CardTitle className="text-lg font-semibold text-foreground flex items-center gap-2">
          <Activity className="h-5 w-5 text-primary" />
          Health Score por Plataforma
        </CardTitle>
        <p className="text-xs text-muted-foreground">
          Rendimiento basado en sentimiento positivo
        </p>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Gauges Grid */}
        <div className="grid gap-6 grid-cols-1 max-w-[200px] mx-auto">
          {/* YouTube Gauge */}
          {hasYoutube && (
            <GaugeChart
              score={youtubeScore}
              color="hsl(0, 84%, 60%)"
              bgColor="hsl(0, 84%, 60%, 0.15)"
              icon={<Youtube className="h-4 w-4 text-red-500" />}
              label="YouTube"
              detail={`${youtubePositive}/${youtubeTotal} positivos`}
              statusLabel={getScoreLabel(youtubeScore)}
              statusColor={getScoreColor(youtubeScore)}
            />
          )}
        </div>
      </CardContent>
    </Card>
  );
};

export default PlatformDistributionChart;
