import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import {
  BarChart3,
  MessageSquare,
  TrendingUp,
  Zap,
  Music,
  Youtube,
  Instagram,
  Facebook,
  ChevronDown,
} from "lucide-react";

const Landing = () => {
  return (
    <div className="min-h-screen bg-background dark">
      {/* Navigation */}
      <nav className="fixed top-0 left-0 right-0 z-50 border-b border-primary/20 bg-card/95 backdrop-blur-xl">
        <div className="container mx-auto flex h-16 items-center justify-between px-4">
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg gradient-primary">
              <Music className="h-5 w-5 text-primary-foreground" />
            </div>
            <span className="text-xl font-bold">SocialPulse</span>
          </div>
          <div className="flex items-center gap-4">
            <Link to="/login">
              <Button variant="ghost" className="hover:bg-primary/10">
                Iniciar Sesión
              </Button>
            </Link>
            <Link to="/registro">
              <Button className="gradient-primary glow-primary">Comenzar Gratis</Button>
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative flex min-h-[90vh] items-center justify-center overflow-hidden pt-16">
        {/* Grid pattern background */}
        <div className="absolute inset-0 grid-pattern opacity-50" />

        {/* Multiple glow effects */}
        <div className="hero-glow top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2" />
        <div className="hero-glow-pink top-1/3 left-1/4 -translate-x-1/2" />
        <div className="hero-glow-blue top-1/2 right-1/4 translate-x-1/2" />

        {/* Gradient overlay */}
        <div className="absolute inset-0 bg-gradient-to-b from-primary/5 via-transparent to-background" />

        <div className="container relative z-10 mx-auto px-4 text-center">
          <div className="mx-auto max-w-4xl">
            {/* Platform badges */}
            <div className="flex flex-wrap justify-center gap-4">
              <div className="flex items-center gap-2 rounded-full border border-primary/30 bg-card/80 px-4 py-2 backdrop-blur-sm transition-all hover:border-primary/50 hover:scale-105">
                <svg className="h-4 w-4 text-[#FF0000]" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M19.615 3.184c-3.604-.246-11.631-.245-15.23 0-3.897.266-4.356 2.62-4.385 8.816.029 6.185.484 8.549 4.385 8.816 3.6.245 11.626.246 15.23 0 3.897-.266 4.356-2.62 4.385-8.816-.029-6.185-.484-8.549-4.385-8.816zm-10.615 12.816v-8l8 3.993-8 4.007z" />
                </svg>
                <span className="text-sm text-foreground/80">YouTube</span>
              </div>
              
              <div className="flex items-center gap-2 rounded-full border border-primary/30 bg-card/80 px-4 py-2 backdrop-blur-sm transition-all hover:border-primary/50 hover:scale-105">
                <svg className="h-4 w-4 text-[#E4405F]" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
                </svg>
                <span className="text-sm text-foreground/80">Instagram</span>
              </div>

              
              <div className="flex items-center gap-2 rounded-full border border-primary/30 bg-card/80 px-4 py-2 backdrop-blur-sm transition-all hover:border-primary/50 hover:scale-105">
                <svg className="h-4 w-4 text-[#1877F2]" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.791-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
                </svg>
                <span className="text-sm text-foreground/80">Facebook</span>
              </div>
            </div>

            <h1
              className="mb-6 text-5xl font-bold leading-tight tracking-tight md:text-7xl animate-fade-in text-white"
              style={{ animationDelay: "0.1s" }}
            >
              Escucha lo que dicen
              <span className="block gradient-text py-2">sobre tu perfil</span>
            </h1>
            <p
              className="mb-10 text-xl text-muted-foreground md:text-2xl animate-fade-in max-w-2xl mx-auto"
              style={{ animationDelay: "0.2s" }}
            >
              Centraliza las conversaciones de todas las plataformas.
              <br />
              Entiende a tu audiencia. Toma decisiones informadas.
            </p>
            <div
              className="flex flex-col items-center justify-center gap-4 sm:flex-row animate-fade-in"
              style={{ animationDelay: "0.3s" }}
            >
              <Link to="/registro">
                <Button
                  size="lg"
                  className="gradient-primary px-8 py-6 text-lg glow-primary hover:scale-105 transition-transform"
                >
                  Comenzar Gratis
                </Button>
              </Link>
              <Link to="/login">
                <Button
                  size="lg"
                  variant="outline"
                  className="border-primary/50 bg-primary/10 px-8 py-6 text-lg hover:bg-primary/20 hover:border-primary text-foreground"
                >
                  Ya tengo cuenta
                </Button>
              </Link>
            </div>
          </div>
        </div>

        {/* Scroll indicator */}
        <div className="absolute bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2 animate-bounce-slow">
          <span className="text-sm text-muted-foreground">Descubre más</span>
          <ChevronDown className="h-5 w-5 text-primary" />
        </div>
      </section>

      {/* Features Section */}
      <section className="py-24 border-t border-border relative overflow-hidden">
        {/* Background glow */}
        <div className="hero-glow-pink opacity-50 top-0 left-1/4" />

        <div className="container mx-auto px-4 relative z-10">
          <div className="text-center mb-16">
            <span className="inline-block px-4 py-1.5 rounded-full text-sm font-medium bg-primary/10 text-primary border border-primary/20 mb-4">
              Funcionalidades
            </span>
            <h2 className="mb-4 text-3xl font-bold md:text-5xl text-white">Todo lo que necesitas saber</h2>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
              Responde las tres preguntas clave sobre la conversación de tu artista
            </p>
          </div>

          <div className="grid gap-8 md:grid-cols-3">
            {/* Feature 1 */}
            <div className="group rounded-2xl border border-border bg-card/50 backdrop-blur-sm p-8 feature-card-glow">
              <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-xl bg-gradient-to-br from-primary/20 to-primary/5 border border-primary/20 group-hover:scale-110 transition-transform">
                <MessageSquare className="h-7 w-7 text-primary" />
              </div>
              <h3 className="mb-3 text-xl font-semibold text-white">¿Qué está pasando?</h3>
              <p className="text-muted-foreground leading-relaxed">
                Ve los comentarios más recientes de todas las plataformas en tiempo real. Sin perderte ninguna
                conversación importante.
              </p>
            </div>

            {/* Feature 2 */}
            <div className="group rounded-2xl border border-border bg-card/50 backdrop-blur-sm p-8 feature-card-glow">
              <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-xl bg-gradient-to-br from-primary/20 to-primary/5 border border-primary/20 group-hover:scale-110 transition-transform">
                <BarChart3 className="h-7 w-7 text-primary" />
              </div>
              <h3 className="mb-3 text-xl font-semibold text-white">¿Dónde sucede?</h3>
              <p className="text-muted-foreground leading-relaxed">
                YouTube, Instagram, Facebook — todas las métricas de engagement unificadas en un dashboard
                claro.
              </p>
            </div>

            {/* Feature 3 */}
            <div className="group rounded-2xl border border-border bg-card/50 backdrop-blur-sm p-8 feature-card-glow">
              <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-xl bg-gradient-to-br from-primary/20 to-primary/5 border border-primary/20 group-hover:scale-110 transition-transform">
                <TrendingUp className="h-7 w-7 text-primary" />
              </div>
              <h3 className="mb-3 text-xl font-semibold text-white">¿Sobre qué hablan?</h3>
              <p className="text-muted-foreground leading-relaxed">
                Descubre las palabras clave, el sentimiento dominante y obtén insights accionables para tu estrategia.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-24 border-t border-border relative overflow-hidden">
        {/* Background effects */}
        <div className="hero-glow opacity-30 top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" />

        <div className="container mx-auto px-4 text-center relative z-10">
          <div className="mx-auto max-w-2xl">
            <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl gradient-primary glow-primary">
              <Zap className="h-8 w-8 text-primary-foreground" />
            </div>
            <h2 className="mb-4 text-3xl font-bold md:text-5xl text-white">Empieza a escuchar hoy</h2>
            <p className="mb-8 text-lg text-muted-foreground">
              Configura tu artista en menos de 2 minutos. Solo necesitas los links públicos de sus redes sociales.
            </p>
            <Link to="/registro">
              <Button
                size="lg"
                className="gradient-primary px-10 py-7 text-lg glow-primary hover:scale-105 transition-transform"
              >
                Crear mi cuenta gratis
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border py-8 bg-card/30">
        <div className="container mx-auto px-4">
          <div className="flex flex-col items-center justify-between gap-4 md:flex-row">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg gradient-primary">
                <Music className="h-4 w-4 text-primary-foreground" />
              </div>
              <span className="font-semibold">SocialPulse</span>
            </div>
            <p className="text-sm text-muted-foreground">
              © 2024 SocialPulse. Social listening para la industria musical.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Landing;
