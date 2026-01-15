import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Lightbulb } from 'lucide-react';
import { mockInsight } from '@/data/mockData';

const InsightSection = () => {
  // Convert markdown bold to HTML
  const formatInsight = (text: string) => {
    return text.split('\n\n').map((paragraph, index) => {
      const formattedText = paragraph.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
      return (
        <p
          key={index}
          className="text-sm leading-relaxed mb-3 last:mb-0"
          dangerouslySetInnerHTML={{ __html: formattedText }}
        />
      );
    });
  };

  return (
    <Card className="border-border bg-card border-primary/20">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          <Lightbulb className="h-5 w-5 text-primary" />
          Insight
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="text-muted-foreground">
          {formatInsight(mockInsight)}
        </div>
        <p className="mt-4 text-xs text-muted-foreground/60 italic">
          Análisis generado con datos simulados
        </p>
      </CardContent>
    </Card>
  );
};

export default InsightSection;
