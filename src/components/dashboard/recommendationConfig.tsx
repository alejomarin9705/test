import { Youtube, Facebook } from 'lucide-react';
import { RiSpotifyLine } from 'react-icons/ri';
import { FaInstagram, FaTiktok, FaReddit } from 'react-icons/fa';
import { PlatformName } from '@/contexts/RecommendationsContext';

export const platforms: PlatformName[] = ['YouTube', 'Instagram'];

export const platformIcons: Record<PlatformName, React.ReactNode> = {
  YouTube: <Youtube className="h-6 w-6" />,
  Spotify: <RiSpotifyLine className="h-6 w-6" />,
  Instagram: <FaInstagram className="h-6 w-6" />,
  TikTok: <FaTiktok className="h-6 w-6" />,
  Reddit: <FaReddit className="h-6 w-6" />,
  Facebook: <Facebook className="h-6 w-6" />
};

export const platformColors: Record<PlatformName, {
  border: string;
  bg: string;
  icon: string;
  glow: string;
  tabActive: string;
}> = {
  YouTube: {
    border: 'border-red-500/40',
    bg: 'bg-gradient-to-br from-red-500/10 to-red-500/5',
    icon: 'text-red-500',
    glow: 'hover:shadow-red-500/20',
    tabActive: 'data-[state=active]:bg-red-500/20 data-[state=active]:text-red-400 data-[state=active]:border-red-500/50'
  },
  Spotify: {
    border: 'border-spotify/40',
    bg: 'bg-gradient-to-br from-spotify/10 to-spotify/5',
    icon: 'text-spotify',
    glow: 'hover:shadow-spotify/20',
    tabActive: 'data-[state=active]:bg-spotify/20 data-[state=active]:text-spotify data-[state=active]:border-spotify/50'
  },
  Instagram: {
    border: 'border-pink-500/40',
    bg: 'bg-gradient-to-br from-pink-500/10 to-purple-500/5',
    icon: 'text-pink-500',
    glow: 'hover:shadow-pink-500/20',
    tabActive: 'data-[state=active]:bg-pink-500/20 data-[state=active]:text-pink-400 data-[state=active]:border-pink-500/50'
  },
  TikTok: {
    border: 'border-foreground/40',
    bg: 'bg-gradient-to-br from-foreground/10 to-foreground/5',
    icon: 'text-foreground',
    glow: 'hover:shadow-foreground/20',
    tabActive: 'data-[state=active]:bg-foreground/20 data-[state=active]:text-foreground data-[state=active]:border-foreground/50'
  },
  Reddit: {
    border: 'border-orange-500/40',
    bg: 'bg-gradient-to-br from-orange-500/10 to-orange-500/5',
    icon: 'text-orange-500',
    glow: 'hover:shadow-orange-500/20',
    tabActive: 'data-[state=active]:bg-orange-500/20 data-[state=active]:text-orange-400 data-[state=active]:border-orange-500/50'
  },
  Facebook: {
    border: 'border-blue-500/40',
    bg: 'bg-gradient-to-br from-blue-500/10 to-blue-500/5',
    icon: 'text-blue-500',
    glow: 'hover:shadow-blue-500/20',
    tabActive: 'data-[state=active]:bg-blue-500/20 data-[state=active]:text-blue-400 data-[state=active]:border-blue-500/50'
  }
};

export const statusColors: Record<string, {
  bg: string;
  text: string;
}> = {
  positivo: {
    bg: 'bg-green-500/20',
    text: 'text-green-400'
  },
  neutral: {
    bg: 'bg-yellow-500/20',
    text: 'text-yellow-400'
  },
  negativo: {
    bg: 'bg-red-500/20',
    text: 'text-red-400'
  }
};

export const platformMap: Record<string, PlatformName> = {
  youtube: 'YouTube',
  spotify: 'Spotify',
  instagram: 'Instagram',
  tiktok: 'TikTok',
  reddit: 'Reddit',
  facebook: 'Facebook'
};
