import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "@/contexts/AuthContext";
import { PoliticianProvider } from "@/contexts/PoliticianContext";
import { RecommendationsProvider } from "@/contexts/RecommendationsContext";
import Landing from "./pages/Landing";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Onboarding from "./pages/Onboarding";
import Dashboard from "./pages/Dashboard";
import PoliticianProfile from "./pages/PoliticianProfile";
import InstagramCallback from "./pages/InstagramCallback";
import PrivacyPolicy from "./pages/PrivacyPolicy";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 30, // 30 minutos - datos frescos por más tiempo
      gcTime: 1000 * 60 * 60,    // 1 hora - mantener en cache
      refetchOnWindowFocus: false, // No refetch al cambiar de pestaña
      refetchOnMount: false,       // No refetch al montar si hay datos
      retry: 1,
    },
  },
});

const App = () => (
  <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <PoliticianProvider>
        <RecommendationsProvider>
          <TooltipProvider>
            <Toaster />
            <Sonner />
            <BrowserRouter>
              <Routes>
                <Route path="/" element={<Landing />} />
                <Route path="/login" element={<Login />} />
                <Route path="/registro" element={<Register />} />
                <Route path="/onboarding" element={<Onboarding />} />
                <Route path="/dashboard" element={<Dashboard />} />
                <Route path="/perfil" element={<PoliticianProfile />} />
                <Route path="/instagram/callback" element={<InstagramCallback />} />
                <Route path="/privacy-policy" element={<PrivacyPolicy />} />
                {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
                <Route path="*" element={<NotFound />} />
              </Routes>
            </BrowserRouter>
          </TooltipProvider>
        </RecommendationsProvider>
      </PoliticianProvider>
    </AuthProvider>
  </QueryClientProvider>
);

export default App;
