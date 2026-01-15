import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { usePolitician } from "@/contexts/PoliticianContext";
import { Button } from "@/components/ui/button";
import { Music, LogOut, Youtube, Instagram, Facebook, User, ChevronDown } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Platform } from "@/types";

const DashboardHeader = () => {
  const { logout } = useAuth();
  const { currentPolitician, politicianSources, politicians, selectPolitician } = usePolitician();
  const navigate = useNavigate();

  const getPlatformIcon = (platform: Platform) => {
    switch (platform) {
      case "youtube":
        return <Youtube className="h-4 w-4 text-youtube" />;
      case "instagram":
        return <Instagram className="h-4 w-4 text-instagram" />;
      case "facebook":
        return <Facebook className="h-4 w-4 text-facebook" />;
      default:
        return null;
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate("/");
  };

  return (
    <header className="sticky top-0 z-50 border-b border-border bg-background/80 backdrop-blur-lg">
      <div className="container mx-auto flex h-16 items-center justify-between px-4">
        {/* Logo */}
        <Link to="/" className="flex items-center gap-2">
          <Music className="h-6 w-6 text-primary" />
          <span className="text-xl font-bold">SocialPulse</span>
        </Link>

        {/* Profile Info */}
        <div className="flex items-center gap-4">
          {/* Profile Avatar & Name */}
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate("/perfil")}
              className="rounded-full focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 transition-transform hover:scale-105"
            >
              {currentPolitician?.image_url ? (
                <img
                  src={currentPolitician.image_url}
                  alt={currentPolitician.name}
                  className="h-8 w-8 rounded-full object-cover cursor-pointer"
                />
              ) : (
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 cursor-pointer">
                  <User className="h-4 w-4 text-primary" />
                </div>
              )}
            </button>

            {politicians.length > 1 ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="h-auto p-0 font-medium hover:bg-transparent text-white">
                    {currentPolitician?.name}
                    <ChevronDown className="ml-1 h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  {politicians.map((politician) => (
                    <DropdownMenuItem
                      key={politician.id}
                      onClick={() => selectPolitician(politician.id)}
                      className={politician.id === currentPolitician?.id ? "bg-accent" : ""}
                    >
                      {politician.name}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <span className="font-medium text-white">{currentPolitician?.name}</span>
            )}
          </div>

        {/* Platform Icons - filtered to show only one per platform */}
        <div className="flex items-center gap-2">
          {politicianSources
            .filter((source, index, self) =>
              index === self.findIndex((s) => s.platform === source.platform)
            )
            .map((source) => (
              <a
                key={source.id}
                href={source.url}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-lg p-2 hover:bg-secondary transition-colors"
              >
                {getPlatformIcon(source.platform)}
              </a>
            ))}
        </div>

          {/* Logout */}
          <Button variant="ghost" size="sm" onClick={handleLogout} className="text-white">
            <LogOut className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </header>
  );
};

export default DashboardHeader;
