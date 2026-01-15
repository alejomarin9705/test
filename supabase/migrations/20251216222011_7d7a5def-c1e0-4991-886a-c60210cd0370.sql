-- Create enums for platforms, metric types, and sentiments
CREATE TYPE public.platform_type AS ENUM ('youtube', 'spotify', 'instagram', 'facebook');
CREATE TYPE public.metric_type AS ENUM ('subscribers', 'listeners', 'views', 'followers');
CREATE TYPE public.sentiment_type AS ENUM ('nostalgia', 'hype', 'decepcion', 'neutral');

-- Create profiles table (linked to auth.users)
CREATE TABLE public.profiles (
  id UUID NOT NULL PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create artists table
CREATE TABLE public.artists (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  image_url TEXT,
  google_trends_name TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create artist_sources table
CREATE TABLE public.artist_sources (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  artist_id UUID NOT NULL REFERENCES public.artists(id) ON DELETE CASCADE,
  platform platform_type NOT NULL,
  url TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create comments_raw table
CREATE TABLE public.comments_raw (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  artist_id UUID NOT NULL REFERENCES public.artists(id) ON DELETE CASCADE,
  platform platform_type NOT NULL,
  text TEXT NOT NULL,
  date TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  source_url TEXT,
  sentiment sentiment_type,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create metrics_snapshots table
CREATE TABLE public.metrics_snapshots (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  artist_id UUID NOT NULL REFERENCES public.artists(id) ON DELETE CASCADE,
  platform platform_type NOT NULL,
  metric_type metric_type NOT NULL,
  value BIGINT NOT NULL DEFAULT 0,
  date TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create function to handle new user profile creation
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, email)
  VALUES (new.id, new.email);
  RETURN new;
END;
$$;

-- Create trigger for auto-creating profile on user signup
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Enable Row Level Security on all tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.artists ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.artist_sources ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.comments_raw ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.metrics_snapshots ENABLE ROW LEVEL SECURITY;

-- RLS Policies for profiles
CREATE POLICY "Users can view their own profile"
  ON public.profiles FOR SELECT
  USING (auth.uid() = id);

CREATE POLICY "Users can update their own profile"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id);

-- RLS Policies for artists
CREATE POLICY "Users can view their own artists"
  ON public.artists FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own artists"
  ON public.artists FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own artists"
  ON public.artists FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own artists"
  ON public.artists FOR DELETE
  USING (auth.uid() = user_id);

-- RLS Policies for artist_sources
CREATE POLICY "Users can view sources of their artists"
  ON public.artist_sources FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM public.artists 
    WHERE artists.id = artist_sources.artist_id 
    AND artists.user_id = auth.uid()
  ));

CREATE POLICY "Users can create sources for their artists"
  ON public.artist_sources FOR INSERT
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.artists 
    WHERE artists.id = artist_sources.artist_id 
    AND artists.user_id = auth.uid()
  ));

CREATE POLICY "Users can update sources of their artists"
  ON public.artist_sources FOR UPDATE
  USING (EXISTS (
    SELECT 1 FROM public.artists 
    WHERE artists.id = artist_sources.artist_id 
    AND artists.user_id = auth.uid()
  ));

CREATE POLICY "Users can delete sources of their artists"
  ON public.artist_sources FOR DELETE
  USING (EXISTS (
    SELECT 1 FROM public.artists 
    WHERE artists.id = artist_sources.artist_id 
    AND artists.user_id = auth.uid()
  ));

-- RLS Policies for comments_raw
CREATE POLICY "Users can view comments of their artists"
  ON public.comments_raw FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM public.artists 
    WHERE artists.id = comments_raw.artist_id 
    AND artists.user_id = auth.uid()
  ));

CREATE POLICY "Users can create comments for their artists"
  ON public.comments_raw FOR INSERT
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.artists 
    WHERE artists.id = comments_raw.artist_id 
    AND artists.user_id = auth.uid()
  ));

CREATE POLICY "Users can update comments of their artists"
  ON public.comments_raw FOR UPDATE
  USING (EXISTS (
    SELECT 1 FROM public.artists 
    WHERE artists.id = comments_raw.artist_id 
    AND artists.user_id = auth.uid()
  ));

CREATE POLICY "Users can delete comments of their artists"
  ON public.comments_raw FOR DELETE
  USING (EXISTS (
    SELECT 1 FROM public.artists 
    WHERE artists.id = comments_raw.artist_id 
    AND artists.user_id = auth.uid()
  ));

-- RLS Policies for metrics_snapshots
CREATE POLICY "Users can view metrics of their artists"
  ON public.metrics_snapshots FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM public.artists 
    WHERE artists.id = metrics_snapshots.artist_id 
    AND artists.user_id = auth.uid()
  ));

CREATE POLICY "Users can create metrics for their artists"
  ON public.metrics_snapshots FOR INSERT
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.artists 
    WHERE artists.id = metrics_snapshots.artist_id 
    AND artists.user_id = auth.uid()
  ));

CREATE POLICY "Users can update metrics of their artists"
  ON public.metrics_snapshots FOR UPDATE
  USING (EXISTS (
    SELECT 1 FROM public.artists 
    WHERE artists.id = metrics_snapshots.artist_id 
    AND artists.user_id = auth.uid()
  ));

CREATE POLICY "Users can delete metrics of their artists"
  ON public.metrics_snapshots FOR DELETE
  USING (EXISTS (
    SELECT 1 FROM public.artists 
    WHERE artists.id = metrics_snapshots.artist_id 
    AND artists.user_id = auth.uid()
  ));

-- Create storage bucket for artist images
INSERT INTO storage.buckets (id, name, public) VALUES ('artist-images', 'artist-images', true);

-- Storage policies for artist images
CREATE POLICY "Anyone can view artist images"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'artist-images');

CREATE POLICY "Authenticated users can upload artist images"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'artist-images' AND auth.role() = 'authenticated');

CREATE POLICY "Users can update their own uploads"
  ON storage.objects FOR UPDATE
  USING (bucket_id = 'artist-images' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can delete their own uploads"
  ON storage.objects FOR DELETE
  USING (bucket_id = 'artist-images' AND auth.uid()::text = (storage.foldername(name))[1]);