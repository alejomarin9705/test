-- Crear el tipo ENUM para feelings
CREATE TYPE feeling_type AS ENUM ('nostalgia', 'hype', 'decepcion', 'neutral');

-- Agregar columna feeling a comments_raw
ALTER TABLE comments_raw ADD COLUMN feeling feeling_type;