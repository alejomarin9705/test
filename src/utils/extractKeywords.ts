// Lista de stop words en español a ignorar
const STOP_WORDS = new Set([
  'el', 'la', 'los', 'las', 'un', 'una', 'unos', 'unas',
  'de', 'del', 'al', 'a', 'en', 'con', 'por', 'para',
  'que', 'es', 'se', 'no', 'si', 'su', 'sus', 'este',
  'esta', 'esto', 'muy', 'ya', 'como', 'pero', 'más',
  'me', 'te', 'le', 'lo', 'mi', 'tu', 'yo', 'él', 'ella',
  'y', 'o', 'e', 'u', 'ni', 'qué', 'quien', 'son', 'era',
  'hay', 'ser', 'tiene', 'tiene', 'todo', 'todos', 'cada',
  'así', 'tan', 'solo', 'vez', 'sin', 'hasta', 'desde',
  'sobre', 'entre', 'cuando', 'donde', 'cual', 'porque',
  'puede', 'hacer', 'hace', 'hecho', 'sido', 'bien', 'mal',
  'aquí', 'ahora', 'siempre', 'nunca', 'después', 'antes',
  'eso', 'esa', 'ese', 'estas', 'estos', 'ellos', 'ellas',
  'nos', 'les', 'mas', 'menos', 'otro', 'otra', 'otros',
  'jajaja', 'jaja', 'jajajaja', 'xd', 'xdd', 'jeje', 'jejeje',
  'the', 'and', 'you', 'for', 'are', 'this', 'that', 'with',
]);

export function extractKeywords(comments: string[], topN = 5): { word: string; count: number }[] {
  const wordCounts = new Map<string, number>();
  
  comments.forEach(text => {
    if (!text) return;
    
    // Limpiar texto: remover emojis, puntuación, convertir a minúsculas
    const words = text
      .toLowerCase()
      .replace(/[^\p{L}\s]/gu, ' ')  // Solo letras (unicode)
      .split(/\s+/)
      .filter(word => word.length > 2 && !STOP_WORDS.has(word));
    
    words.forEach(word => {
      wordCounts.set(word, (wordCounts.get(word) || 0) + 1);
    });
  });
  
  // Ordenar por frecuencia y retornar top N
  return Array.from(wordCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, topN)
    .map(([word, count]) => ({ word, count }));
}
