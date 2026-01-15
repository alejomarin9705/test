-- Renombrar tabla artists a politicians
ALTER TABLE public.artists RENAME TO politicians;

-- Renombrar tabla artist_sources a politician_sources
ALTER TABLE public.artist_sources RENAME TO politician_sources;

-- Renombrar columnas de clave foránea
ALTER TABLE public.politician_sources RENAME COLUMN artist_id TO politician_id;
ALTER TABLE public.comments_raw RENAME COLUMN artist_id TO politician_id;
ALTER TABLE public.metrics_snapshots RENAME COLUMN artist_id TO politician_id;

-- Crear nuevo bucket para politicians
INSERT INTO storage.buckets (id, name, public) VALUES ('politician-images', 'politician-images', true);

-- Políticas de Storage para el nuevo bucket
CREATE POLICY "Anyone can view politician images"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'politician-images');

CREATE POLICY "Authenticated users can upload politician images"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'politician-images' AND auth.role() = 'authenticated');

CREATE POLICY "Users can update their own politician uploads"
  ON storage.objects FOR UPDATE
  USING (bucket_id = 'politician-images' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can delete their own politician uploads"
  ON storage.objects FOR DELETE
  USING (bucket_id = 'politician-images' AND auth.uid()::text = (storage.foldername(name))[1]);
