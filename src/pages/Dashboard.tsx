import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Loader2, Youtube, Instagram, Facebook, Construction } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { usePolitician } from '@/contexts/PoliticianContext';
import { AnalysisProvider } from '@/contexts/AnalysisContext';
import { InstagramAnalysisProvider } from '@/contexts/InstagramAnalysisContext';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import DashboardHeader from '@/components/dashboard/DashboardHeader';
import ExecutiveSummary from '@/components/dashboard/ExecutiveSummary';
import KPICards from '@/components/dashboard/KPICards';
import YouTubeVideoSelector from '@/components/dashboard/YouTubeVideoSelector';
import PlatformTabHeader from '@/components/dashboard/PlatformTabHeader';
import CommentsSection from '@/components/dashboard/CommentsSection';
import KeywordsSection from '@/components/dashboard/KeywordsSection';
import SentimentSection from '@/components/dashboard/SentimentSection';
import PlatformDistributionChart from '@/components/dashboard/PlatformDistributionChart';
import AIRecommendations from '@/components/dashboard/AIRecommendations';
import InstagramInsightsCard from '@/components/dashboard/InstagramInsightsCard';
import InstagramCommentsSection from '@/components/dashboard/InstagramCommentsSection';
import InstagramSentimentPanel from '@/components/dashboard/InstagramSentimentPanel';
import InstagramKeywords from '@/components/dashboard/InstagramKeywords';
import FacebookInsightsCard from '@/components/dashboard/FacebookInsightsCard';

const Dashboard = () => {
  const navigate = useNavigate();
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const { hasCompletedOnboarding, hasFetchedPoliticians, isLoading: politicianLoading } = usePolitician();

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      navigate('/login');
    } else if (!authLoading && !politicianLoading && isAuthenticated && hasFetchedPoliticians && !hasCompletedOnboarding) {
      navigate('/onboarding');
    }
  }, [isAuthenticated, authLoading, politicianLoading, hasFetchedPoliticians, hasCompletedOnboarding, navigate]);

  if (authLoading || politicianLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background dark">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!isAuthenticated || !hasCompletedOnboarding) {
    return null;
  }

  return (
    <AnalysisProvider>
      <InstagramAnalysisProvider>
        <div className="min-h-screen bg-background dark">
          <DashboardHeader />
          
          <main className="container mx-auto px-4 py-8">
              {/* 1. Resumen Ejecutivo - NUEVO, arriba de todo */}
              <section className="mb-8">
                <ExecutiveSummary />
              </section>

              {/* 2. KPIs simplificados */}
              <section className="mb-8">
                <KPICards />
              </section>

              {/* 3. Tabs por Plataforma con subtítulos */}
              <Tabs defaultValue="youtube" className="mb-8">
                <TabsList className="grid w-full grid-cols-3 mb-6">
                  <TabsTrigger value="youtube" className="flex items-center gap-2">
                    <Youtube className="h-4 w-4" />
                    <span className="hidden sm:inline">YouTube</span>
                  </TabsTrigger>
                  <TabsTrigger value="instagram" className="flex items-center gap-2 relative">
                    <Instagram className="h-4 w-4" />
                    <span className="hidden sm:inline">Instagram</span>
                    <Badge variant="outline" className="absolute -top-2 -right-2 text-[10px] px-1 py-0 h-4 border-orange-500/50 text-orange-500 bg-background">
                      <Construction className="h-2.5 w-2.5" />
                    </Badge>
                  </TabsTrigger>
                  <TabsTrigger value="facebook" className="flex items-center gap-2 relative">
                    <Facebook className="h-4 w-4" />
                    <span className="hidden sm:inline">Facebook</span>
                    <Badge variant="outline" className="absolute -top-2 -right-2 text-[10px] px-1 py-0 h-4 border-orange-500/50 text-orange-500 bg-background">
                      <Construction className="h-2.5 w-2.5" />
                    </Badge>
                  </TabsTrigger>
                </TabsList>

                {/* YouTube Tab */}
                <TabsContent value="youtube" forceMount className="data-[state=inactive]:hidden space-y-6">
                  <PlatformTabHeader 
                    question="¿Qué emociones genera mi contenido?"
                    note="Análisis basado en comentarios reales de videos oficiales"
                    icon={<Youtube className="h-5 w-5 text-red-500" />}
                  />
                  <YouTubeVideoSelector />
                  <div className="grid gap-6 lg:grid-cols-3">
                    <div className="lg:col-span-2">
                      <CommentsSection />
                    </div>
                    <div className="space-y-6">
                      <KeywordsSection />
                      <SentimentSection />
                      <PlatformDistributionChart />
                      <AIRecommendations activePlatform="youtube" />
                    </div>
                  </div>
                </TabsContent>

                {/* Instagram Tab */}
                <TabsContent value="instagram" forceMount className="data-[state=inactive]:hidden space-y-6">
                  <PlatformTabHeader 
                    question="¿Cómo reacciona mi audiencia visual?"
                    note="Análisis de posts, reels y comentarios en Instagram"
                    icon={<Instagram className="h-5 w-5 text-pink-500" />}
                  />
                  <InstagramInsightsCard />
                  <div className="grid gap-6 lg:grid-cols-3">
                    <div className="lg:col-span-2">
                      <InstagramCommentsSection />
                    </div>
                    <div className="space-y-6">
                      <InstagramSentimentPanel />
                      <InstagramKeywords />
                      <AIRecommendations activePlatform="instagram" />
                    </div>
                  </div>
                </TabsContent>

                {/* Facebook Tab */}
                <TabsContent value="facebook" forceMount className="data-[state=inactive]:hidden space-y-6">
                  <PlatformTabHeader 
                    question="¿Qué opina mi base de seguidores?"
                    note="Análisis de página y comunidad en Facebook"
                    icon={<Facebook className="h-5 w-5 text-blue-500" />}
                  />
                  <FacebookInsightsCard />
                </TabsContent>
              </Tabs>
            </main>
        </div>
      </InstagramAnalysisProvider>
    </AnalysisProvider>
  );
};

export default Dashboard;
