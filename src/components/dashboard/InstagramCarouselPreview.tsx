import { useState } from "react";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
  type CarouselApi,
} from "@/components/ui/carousel";
import type { CarouselChild } from "@/hooks/useInstagramInsights";

interface Props {
  children: CarouselChild[];
  fallbackUrl?: string;
  caption?: string;
}

export function InstagramCarouselPreview({ children, fallbackUrl, caption }: Props) {
  const [api, setApi] = useState<CarouselApi>();
  const [current, setCurrent] = useState(0);

  // Track current slide
  const onSelect = () => {
    if (!api) return;
    setCurrent(api.selectedScrollSnap());
  };

  // Update current when api changes
  if (api) {
    api.on("select", onSelect);
  }

  // If no children, show fallback image
  if (!children || children.length === 0) {
    return fallbackUrl ? (
      <img
        src={fallbackUrl}
        alt={caption || "Instagram post"}
        className="w-full h-auto object-cover max-h-80"
        onError={(e) => {
          e.currentTarget.style.display = "none";
        }}
      />
    ) : null;
  }

  return (
    <div className="relative">
      <Carousel setApi={setApi} className="w-full">
        <CarouselContent>
          {children.map((child, index) => (
            <CarouselItem key={child.id}>
              <div className="flex items-center justify-center">
                {child.media_type === "VIDEO" ? (
                  <video
                    src={child.media_url}
                    poster={child.thumbnail_url}
                    controls
                    className="w-full h-auto object-cover max-h-80 rounded-lg"
                  >
                    Tu navegador no soporta el tag de video.
                  </video>
                ) : (
                  <img
                    src={child.media_url}
                    alt={`Slide ${index + 1}`}
                    className="w-full h-auto object-cover max-h-80 rounded-lg"
                    onError={(e) => {
                      e.currentTarget.style.display = "none";
                    }}
                  />
                )}
              </div>
            </CarouselItem>
          ))}
        </CarouselContent>
        <CarouselPrevious className="left-2 bg-black/50 border-none text-white hover:bg-black/70" />
        <CarouselNext className="right-2 bg-black/50 border-none text-white hover:bg-black/70" />
      </Carousel>

      {/* Position indicators */}
      <div className="flex justify-center gap-1.5 mt-3">
        {children.map((_, i) => (
          <button
            key={i}
            onClick={() => api?.scrollTo(i)}
            className={`w-2 h-2 rounded-full transition-colors ${
              i === current ? "bg-pink-500" : "bg-muted-foreground/30"
            }`}
            aria-label={`Ir a slide ${i + 1}`}
          />
        ))}
      </div>
    </div>
  );
}