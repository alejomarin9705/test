-- Crear el nuevo tipo ENUM primero
CREATE TYPE sentiment_type_new AS ENUM ('positivo', 'negativo', 'neutral');

-- Convertir la columna a TEXT, transformar los valores, y luego al nuevo tipo
ALTER TABLE comments_raw 
  ALTER COLUMN sentiment TYPE sentiment_type_new 
  USING (
    CASE 
      WHEN sentiment::text IN ('nostalgia', 'hype') THEN 'positivo'::sentiment_type_new
      WHEN sentiment::text = 'decepcion' THEN 'negativo'::sentiment_type_new
      ELSE 'neutral'::sentiment_type_new
    END
  );

-- Eliminar el tipo antiguo y renombrar el nuevo
DROP TYPE sentiment_type;
ALTER TYPE sentiment_type_new RENAME TO sentiment_type;