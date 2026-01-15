import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Sparkles, Loader2, RefreshCw, AlertTriangle, Youtube, CheckCircle2, Download, Facebook } from 'lucide-react';
import { platformIcons, platformColors, statusColors } from './recommendationConfig';
import { PlatformName, PlatformRecommendation } from '@/contexts/RecommendationsContext';

interface RecommendationCardProps {
  platform: PlatformName;
  recommendation: PlatformRecommendation | null;
  isLoading: boolean;
  onGenerate: (platform: PlatformName) => void;
  onDownloadPDF: (platform: PlatformName, rec: PlatformRecommendation) => void;
}

export const RecommendationCard = ({ 
  platform, 
  recommendation, 
  isLoading, 
  onGenerate, 
  onDownloadPDF 
}: RecommendationCardProps) => {
    const colors = platformColors[platform];
    const rec = recommendation;
    
    return (
        <Card id={`${platform.toLowerCase()}-recommendation`} className={`border-2 ${colors.border} ${colors.bg} backdrop-blur-sm 
                  transition-all duration-500 hover:border-primary/40 
                  hover:shadow-xl ${colors.glow}`}>
            <CardHeader className="pb-4 px-6">
                <CardTitle className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <div className={`p-2.5 rounded-xl ${colors.bg} ${colors.icon} border border-current/20`}>
                    {platformIcons[platform]}
                    </div>
                    <div>
                    <span className="text-xl font-bold">Recomendación {platform}</span>
                    <p className="text-sm text-muted-foreground font-normal">Análisis inteligente de tu contenido</p>
                    </div>
                </div>
                {rec && <div className="flex items-center gap-2">
                    <Button variant="outline" size="sm" onClick={() => onDownloadPDF(platform, rec)} className="gap-2 hover:bg-primary/10" title="Descargar PDF">
                        <Download className="h-4 w-4" />
                        <span className="hidden sm:inline">PDF</span>
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => onGenerate(platform)} disabled={isLoading} className="gap-2 hover:bg-primary/10">
                        <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
                        <span className="hidden sm:inline">Actualizar</span>
                    </Button>
                    </div>}
                </CardTitle>
            </CardHeader>
            <CardContent className="pt-0 px-6 pb-6">
                {/* Initial state - no recommendation yet */}
                {!rec && !isLoading && <div className="text-center py-12">
                    <div className="relative inline-block mb-5">
                    <Sparkles className={`h-16 w-16 ${colors.icon} opacity-70`} />
                    <div className="absolute inset-0 animate-pulse blur-xl bg-primary/30 rounded-full" />
                    </div>
                    <h3 className="text-lg font-semibold mb-2">Sin recomendaciones aún</h3>
                    <p className="text-muted-foreground mb-6 max-w-md mx-auto">
                    Genera un análisis inteligente basado en tus datos de {platform} para obtener recomendaciones personalizadas.
                    </p>
                    <Button onClick={() => onGenerate(platform)} size="lg" className="bg-gradient-to-r from-primary to-purple-500 hover:opacity-90 
                        shadow-lg shadow-primary/25 transition-all duration-300">
                    <Sparkles className="h-5 w-5 mr-2" />
                    Generar recomendación
                    </Button>
                </div>}

                {/* Loading state */}
                {isLoading && <div className="flex flex-col items-center justify-center py-16">
                    <div className="relative">
                    <Loader2 className={`h-12 w-12 animate-spin ${colors.icon}`} />
                    <div className="absolute inset-0 animate-ping blur-md bg-primary/20 rounded-full" />
                    </div>
                    <p className="text-lg text-muted-foreground mt-5">Analizando {platform}...</p>
                    <p className="text-sm text-muted-foreground/70 mt-1">Esto puede tomar unos segundos</p>
                </div>}

                {/* Recommendation content */}
                {rec && !isLoading && <div className="space-y-6">
                    {/* Video analizado (solo YouTube) */}
                    {platform === 'YouTube' && rec.videoTitle && <div className="flex items-center gap-3 bg-red-500/10 border border-red-500/20 rounded-xl px-5 py-4">
                        <Youtube className="h-5 w-5 text-red-400 flex-shrink-0" />
                        <div>
                        <span className="text-sm text-muted-foreground">Video analizado:</span>
                        <p className="font-medium text-foreground">{rec.videoTitle}</p>
                        </div>
                    </div>}

                    {/* Post analizado (solo Facebook) */}
                    {platform === 'Facebook' && rec.postTitle && <div className="flex items-center gap-3 bg-blue-500/10 border border-blue-500/20 rounded-xl px-5 py-4">
                        <Facebook className="h-5 w-5 text-blue-400 flex-shrink-0" />
                        <div>
                        <span className="text-sm text-muted-foreground">Post analizado:</span>
                        <p className="font-medium text-foreground line-clamp-2">{rec.postTitle}</p>
                        </div>
                    </div>}

                    {/* Status badges */}
                    <div className="flex items-center gap-3 flex-wrap">
                    <Badge variant="outline" className="text-sm px-4 py-2 rounded-full">
                        📊 {rec.percentage}% del volumen
                    </Badge>
                    <Badge className={`text-sm px-4 py-2 rounded-full ${statusColors[rec.status].bg} ${statusColors[rec.status].text} border-0`}>
                        {rec.status === 'positivo' && '✓ '}
                        {rec.status === 'negativo' && '⚠ '}
                        {rec.status === 'neutral' && '○ '}
                        {rec.status.charAt(0).toUpperCase() + rec.status.slice(1)}
                    </Badge>
                    </div>

                    {/* Analysis */}
                    <div className="bg-muted/30 rounded-xl p-5 border border-border/50">
                    <h4 className="font-semibold mb-3 flex items-center gap-2">
                        <Sparkles className="h-4 w-4 text-primary" />
                        Análisis
                    </h4>
                    <p className="text-base text-muted-foreground leading-relaxed">{rec.analysis}</p>
                    </div>

                    {/* Alert if exists */}
                    {rec.alert && rec.alert.trim() !== '' && <div className="flex items-start gap-4 bg-red-500/10 border border-red-500/30 rounded-xl p-5">
                        <AlertTriangle className="h-6 w-6 text-red-400 flex-shrink-0 mt-0.5" />
                        <div>
                        <h4 className="font-semibold text-red-400 mb-1">Alerta importante</h4>
                        <p className="text-sm text-red-300/90">{rec.alert}</p>
                        </div>
                    </div>}

                    {/* Actions */}
                    <div className="space-y-3">
                    <h4 className="font-semibold flex items-center gap-2">
                        <CheckCircle2 className="h-4 w-4 text-primary" />
                        Acciones recomendadas
                    </h4>
                    <div className="grid gap-3">
                        {rec.actions.map((action, idx) => <div key={idx} className="flex items-start gap-4 bg-primary/5 border border-primary/10 rounded-xl p-4">
                            <div className="flex items-center justify-center h-6 w-6 rounded-full bg-primary/20 text-primary text-sm font-semibold flex-shrink-0">
                            {idx + 1}
                            </div>
                            <p className="text-sm text-foreground/90 leading-relaxed pt-0.5">{action}</p>
                        </div>)}
                    </div>
                    </div>
                </div>}
            </CardContent>
        </Card>
    );
}
