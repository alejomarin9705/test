import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Facebook, Construction, Users, TrendingUp, ThumbsUp, Eye } from 'lucide-react';

const FacebookInsightsCard = () => {
  return (
    <Card className="border-border bg-card">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          <Facebook className="h-5 w-5 text-blue-500" />
          Facebook
          <Badge variant="outline" className="ml-2 border-orange-500/50 text-orange-500">
            <Construction className="h-3 w-3 mr-1" />
            Próximamente
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="flex flex-col items-center justify-center py-8 text-center">
          {/* Icono grande */}
          <div className="relative mb-6">
            <div className="flex h-20 w-20 items-center justify-center rounded-full bg-blue-500/10 border-2 border-dashed border-blue-500/30">
              <Facebook className="h-10 w-10 text-blue-500/50" />
            </div>
          </div>

          <h3 className="text-lg font-medium text-foreground mb-2">
            Análisis de Facebook
          </h3>

          <p className="mb-6 text-muted-foreground max-w-sm">
            Facebook mostrará alcance, engagement y rendimiento de publicaciones de tu página.
          </p>

          {/* Features que se desbloquearán */}
          <div className="mb-6 space-y-2 text-left bg-muted/30 rounded-lg p-4 w-full max-w-xs">
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-3">Próximas funciones:</p>
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Users className="h-4 w-4 text-blue-500/60" />
                <span>Seguidores de página</span>
              </div>
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Eye className="h-4 w-4 text-blue-500/60" />
                <span>Alcance de publicaciones</span>
              </div>
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <ThumbsUp className="h-4 w-4 text-blue-500/60" />
                <span>Reacciones e interacciones</span>
              </div>
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <TrendingUp className="h-4 w-4 text-blue-500/60" />
                <span>Tendencias de engagement</span>
              </div>
            </div>
          </div>

          {/* CTA deshabilitado */}
          <Button 
            disabled
            variant="outline"
            className="border-blue-500/30 text-blue-500/50 cursor-not-allowed"
          >
            <Facebook className="mr-2 h-4 w-4" />
            Conectar Facebook (próximamente)
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};

export default FacebookInsightsCard;
