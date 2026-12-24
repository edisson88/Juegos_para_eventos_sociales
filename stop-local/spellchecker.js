const fs = require('fs');
const path = require('path');
const nspell = require('nspell');

const CUSTOM_WORDS_PATH = path.join(__dirname, 'custom-words.json');

// Palabras frecuentes en STOP que a veces faltan en el diccionario Hunspell base (es_ES)
const BUILTIN_EXTRA_WORDS = [
  // Animales
  'pingüino', 'pingüinos', 'koala', 'koalas', 'tucán', 'tucanes', 'capibara', 'capibaras',
  'chigüiro', 'chigüiros', 'guacamaya', 'guacamayas', 'guacamayo', 'guacamayos',
  'suricata', 'suricatas', 'ajolote', 'ajolotes', 'mantarraya', 'mantarrayas',
  'ornitorrinco', 'mapache', 'chimpancé', 'orangután', 'guepardo', 'colibrí',
  // Frutas y comidas
  'maracuyá', 'guanábana', 'lulo', 'curuba', 'pitaya', 'pitahaya', 'feijoa', 'uchuva',
  'kiwi', 'kiwis', 'chontaduro', 'borojó', 'granadilla', 'gulupa', 'mamoncillo', 'lichi',
  'carambolo', 'carambola', 'zapote', 'guama', 'corozo', 'anón', 'chirimoya', 'tamarindo',
  'banano', 'palta', 'aguacate', 'papaya', 'guayaba', 'sandía', 'arándano', 'frambuesa',
  // Colores
  'cian', 'vinotinto', 'fucsia', 'magenta', 'turquesa', 'beige', 'beis', 'aguamarina',
  'terracota', 'borgoña', 'lavanda', 'índigo', 'esmeralda', 'coral', 'mostaza', 'salmón',
  // Ciudades y países frecuentes
  'Bogotá', 'Medellín', 'Cali', 'Barranquilla', 'Cartagena', 'Bucaramanga', 'Pereira',
  'Manizales', 'Cúcuta', 'Ibagué', 'Villavicencio', 'Pasto', 'Armenia', 'Montería',
  'Neiva', 'Popayán', 'Sincelejo', 'Valledupar', 'Tunja', 'Riohacha', 'Quibdó',
  'Florencia', 'Yopal', 'Mocoa', 'Leticia', 'Soacha', 'Envigado', 'Itagüí', 'Bello',
  'Guayaquil', 'Cuenca', 'Arequipa', 'Cusco', 'Trujillo', 'Maracaibo', 'Valencia',
  'Valparaíso', 'Concepción', 'Córdoba', 'Rosario', 'Mendoza', 'Montevideo', 'Asunción',
  'Guadalajara', 'Monterrey', 'Cancún', 'Tijuana', 'Puebla', 'Mérida', 'Oaxaca',
  'Tegucigalpa', 'Managua', 'Belmopán', 'Bridgetown', 'Catar', 'Qatar', 'Dubái', 'Tokio',
  'Seúl', 'Pekín', 'Shanghái', 'Sídney', 'Estambul', 'Ámsterdam', 'Zúrich', 'Múnich',
  'Viena', 'Praga', 'Varsovia', 'Oslo', 'Estocolmo', 'Helsinki', 'Reikiavik', 'Dublín',
  'Lisboa', 'Atenas', 'El', 'Cairo', 'Nairobi', 'Toronto', 'Montreal', 'Miami', 'Chicago',
  // Nombres propios comunes en español
  'Sofía', 'Valeria', 'Valentina', 'Camila', 'Gabriela', 'Isabella', 'Isabela', 'Mariana',
  'Lucía', 'Daniela', 'Paula', 'Laura', 'Sara', 'Salomé', 'Antonia', 'Renata', 'Catalina',
  'Juliana', 'Natalia', 'Carolina', 'Alejandra', 'Andrea', 'Melissa', 'Manuela', 'Martina',
  'Victoria', 'Elena', 'Adriana', 'Tatiana', 'Mónica', 'Verónica', 'Paola', 'Diana',
  'Karen', 'Yuliana', 'Ximena', 'Jimena', 'Fernanda', 'Claudia', 'Sandra', 'Patricia',
  'Sebastián', 'Santiago', 'Mateo', 'Samuel', 'Tomás', 'Emiliano', 'Nicolás', 'Martín',
  'Julián', 'Esteban', 'Alejandro', 'Andrés', 'Felipe', 'Camilo', 'Juan', 'José', 'Luis',
  'Carlos', 'Diego', 'Daniel', 'David', 'Miguel', 'Ángel', 'Gabriel', 'Rafael', 'Manuel',
  'Pedro', 'Pablo', 'Jorge', 'Javier', 'Fernando', 'Ricardo', 'Eduardo', 'Sergio', 'Óscar',
  'Héctor', 'Víctor', 'Iván', 'Cristian', 'Christian', 'Kevin', 'Brayan', 'Brandon',
  'Jhon', 'John', 'Edisson', 'Edison', 'Mauricio', 'Rodrigo', 'Gonzalo', 'Guillermo',
  'Gustavo', 'Fabián', 'Leonardo', 'Hernán', 'Germán', 'César', 'Rubén', 'Raúl', 'Saúl',
  'Simón', 'Matías', 'Joaquín', 'Benjamín', 'Lucas', 'Thiago', 'Dylan', 'Ian', 'Gael',
  // Apellidos comunes en español
  'García', 'Rodríguez', 'Martínez', 'Hernández', 'López', 'González', 'Pérez', 'Sánchez',
  'Ramírez', 'Cruz', 'Flores', 'Gómez', 'Morales', 'Vázquez', 'Vásquez', 'Jiménez', 'Reyes',
  'Díaz', 'Torres', 'Gutiérrez', 'Ruiz', 'Mendoza', 'Aguilar', 'Ortiz', 'Moreno', 'Castillo',
  'Romero', 'Álvarez', 'Méndez', 'Chávez', 'Rivera', 'Juárez', 'Domínguez', 'Herrera',
  'Medina', 'Ramos', 'Castro', 'Ortega', 'Vargas', 'Guzmán', 'Muñoz', 'Rojas', 'Contreras',
  'Salazar', 'Luna', 'Delgado', 'Mejía', 'Vega', 'Cabrera', 'Campos', 'Fuentes', 'Carrillo',
  'Ríos', 'Núñez', 'Navarro', 'Peña', 'Suárez', 'Molina', 'Silva', 'Gil', 'Serrano',
  'Blanco', 'Marín', 'Iglesias', 'Cortés', 'Garrido', 'Lozano', 'Cano', 'Prieto', 'Arias',
  'Restrepo', 'Ospina', 'Cardona', 'Giraldo', 'Quintero', 'Valencia', 'Jaramillo', 'Bedoya',
  'Betancur', 'Arango', 'Botero', 'Echeverri', 'Escobar', 'Henao', 'Londoño', 'Montoya',
  'Osorio', 'Patiño', 'Rendón', 'Saldarriaga', 'Toro', 'Uribe', 'Vélez', 'Yepes', 'Zapata',
  'Zuluaga', 'Duque', 'Buitrago', 'Castaño', 'Castañeda', 'Rincón', 'Pardo', 'Pinzón',
  'Beltrán', 'Becerra', 'Pacheco', 'Barrera', 'Cárdenas', 'Camacho', 'Acosta', 'Ávila',
  'Parra', 'Pineda', 'Pulido', 'Rocha', 'Sandoval', 'Solano', 'Trujillo', 'Zambrano'
];

const ACCENT_MAP = {
  a: ['á'],
  e: ['é'],
  i: ['í'],
  o: ['ó'],
  u: ['ú', 'ü']
};

const PROPER_NOUN_KEYWORDS = [
  'nombre', 'apellido', 'ciudad', 'pais', 'lugar', 'pueblo', 'municipio',
  'departamento', 'estado', 'capital', 'cantante', 'artista', 'actor',
  'actriz', 'famoso', 'famosa', 'personaje', 'marca', 'pelicula', 'serie',
  'novela', 'equipo', 'cancion', 'banda', 'grupo', 'libro', 'autor'
];

function isProperNounCategory(categoryName) {
  if (!categoryName || typeof categoryName !== 'string') return false;
  const norm = categoryName
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
  const parts = norm.split(/[^a-z]+/).filter(Boolean);
  return parts.some((part) => PROPER_NOUN_KEYWORDS.includes(part));
}

function validateProperNoun(rawText) {
  const trimmed = typeof rawText === 'string' ? rawText.trim() : '';
  if (!trimmed) {
    return { valid: false, dictStatus: 'empty', suggestion: null, unknownTokens: [] };
  }
  if (/\d/.test(trimmed)) {
    return { valid: false, dictStatus: 'invalid_chars', suggestion: null, unknownTokens: [] };
  }

  const tokens = extractTokens(trimmed);
  const lettersOnly = tokens.join('');
  if (lettersOnly.length < 2) {
    return { valid: false, dictStatus: 'too_short', suggestion: null, unknownTokens: [] };
  }

  // Filtro anti-basura: sin vocales (ej: "dkfjg") o 3+ letras iguales seguidas (ej: "ddddd")
  if (!/[aeiouáéíóúü]/i.test(lettersOnly) || /(.)\1{2,}/i.test(lettersOnly)) {
    return { valid: false, dictStatus: 'gibberish', suggestion: null, unknownTokens: [] };
  }

  return { valid: true, dictStatus: 'proper_noun', suggestion: null, unknownTokens: [] };
}

let spell = null;
let ready = false;
let customWords = new Set();
const tokenCache = new Map();
const MAX_CACHE_SIZE = 3000;

function capitalize(word) {
  if (!word) return word;
  return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
}

function loadCustomWordsFromDisk() {
  try {
    if (!fs.existsSync(CUSTOM_WORDS_PATH)) return [];
    const raw = fs.readFileSync(CUSTOM_WORDS_PATH, 'utf8');
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map((w) => (typeof w === 'string' ? w.trim() : ''))
      .filter((w) => w.length > 0);
  } catch (err) {
    console.warn('No se pudo leer custom-words.json:', err.message);
    return [];
  }
}

function saveCustomWordsToDisk() {
  try {
    const sorted = Array.from(customWords).sort((a, b) => a.localeCompare(b, 'es'));
    fs.writeFileSync(CUSTOM_WORDS_PATH, JSON.stringify(sorted, null, 2) + '\n', 'utf8');
  } catch (err) {
    console.warn('No se pudo guardar custom-words.json:', err.message);
  }
}

function registerWordInSpell(word) {
  if (!spell || !word) return;
  spell.add(word);
  spell.add(word.toLowerCase());
  spell.add(capitalize(word));
}

async function initSpellchecker() {
  if (ready) return;
  const mod = await import('dictionary-es');
  const dict = mod.default || mod;
  spell = nspell(dict);

  for (const w of BUILTIN_EXTRA_WORDS) {
    registerWordInSpell(w);
  }

  const diskWords = loadCustomWordsFromDisk();
  customWords = new Set(diskWords);
  for (const w of customWords) {
    registerWordInSpell(w);
  }

  tokenCache.clear();
  ready = true;
}

function isReady() {
  return ready;
}

function addCustomWord(rawPhrase) {
  if (!ready || typeof rawPhrase !== 'string') return false;
  const tokens = extractTokens(rawPhrase);
  if (tokens.length === 0) return false;

  let added = false;
  for (const token of tokens) {
    const clean = token.trim();
    if (clean.length < 2) continue;
    registerWordInSpell(clean);
    if (!customWords.has(clean)) {
      customWords.add(clean);
      added = true;
    }
  }

  if (added) {
    tokenCache.clear();
    saveCustomWordsToDisk();
  }
  return added;
}

function isExactInDict(token) {
  if (!spell) return true;
  if (spell.correct(token)) return true;
  const lower = token.toLowerCase();
  if (spell.correct(lower)) return true;
  const cap = capitalize(lower);
  if (spell.correct(cap)) return true;
  return false;
}

function findAccentVariant(token) {
  const lower = token.toLowerCase();
  const candidates = [];

  // 1) Probar una tilde o diéresis en una vocal
  for (let i = 0; i < lower.length; i++) {
    const reps = ACCENT_MAP[lower[i]];
    if (!reps) continue;
    for (const r of reps) {
      candidates.push(lower.slice(0, i) + r + lower.slice(i + 1));
    }
  }

  // 2) Si contiene "gu" seguido de e/i, también probar diéresis + 1 tilde (ej. lingüística)
  const guRegex = /gu(?=[ei])/g;
  let match;
  while ((match = guRegex.exec(lower)) !== null) {
    const uIdx = match.index + 1;
    const withUmlaut = lower.slice(0, uIdx) + 'ü' + lower.slice(uIdx + 1);
    for (let i = 0; i < withUmlaut.length; i++) {
      if (i === uIdx) continue;
      const reps = ACCENT_MAP[withUmlaut[i]];
      if (!reps) continue;
      for (const r of reps) {
        if (r === 'ü') continue;
        candidates.push(withUmlaut.slice(0, i) + r + withUmlaut.slice(i + 1));
      }
    }
  }

  for (const cand of candidates) {
    if (spell.correct(cand)) return cand;
    const cap = capitalize(cand);
    if (spell.correct(cap)) return cap;
  }

  return null;
}

function checkToken(token) {
  if (!spell) {
    return { status: 'valid', match: token, suggestions: [] };
  }

  const cached = tokenCache.get(token);
  if (cached) return cached;

  let result;
  if (isExactInDict(token)) {
    result = { status: 'valid', match: token, suggestions: [] };
  } else {
    const accentMatch = findAccentVariant(token);
    if (accentMatch) {
      result = { status: 'accent', match: accentMatch, suggestions: [accentMatch] };
    } else {
      const suggestions = spell.suggest(token).slice(0, 3);
      result = { status: 'unknown', match: null, suggestions };
    }
  }

  if (tokenCache.size >= MAX_CACHE_SIZE) {
    tokenCache.clear();
  }
  tokenCache.set(token, result);
  return result;
}

function extractTokens(rawText) {
  if (!rawText || typeof rawText !== 'string') return [];
  return rawText
    .trim()
    .split(/[\s/\-,.;:()]+/)
    .map((t) => t.replace(/^[^a-zA-ZáéíóúüñÁÉÍÓÚÜÑ]+|[^a-zA-ZáéíóúüñÁÉÍÓÚÜÑ]+$/g, ''))
    .filter((t) => t.length > 0);
}

function validateAnswer(rawText, options = {}) {
  const { strictAccents = false } = options;
  const trimmed = typeof rawText === 'string' ? rawText.trim() : '';

  if (!trimmed) {
    return {
      valid: false,
      dictStatus: 'empty',
      suggestion: null,
      unknownTokens: []
    };
  }

  // Rechazar números o símbolos raros
  if (/\d/.test(trimmed)) {
    return {
      valid: false,
      dictStatus: 'invalid_chars',
      suggestion: null,
      unknownTokens: []
    };
  }

  const tokens = extractTokens(trimmed);
  const lettersOnly = tokens.join('');

  if (lettersOnly.length < 2) {
    return {
      valid: false,
      dictStatus: 'too_short',
      suggestion: null,
      unknownTokens: []
    };
  }

  if (!ready || !spell) {
    return {
      valid: true,
      dictStatus: 'skipped',
      suggestion: null,
      unknownTokens: []
    };
  }

  let hasAccentIssue = false;
  const unknownTokens = [];
  const correctedParts = [];

  for (const token of tokens) {
    const res = checkToken(token);
    if (res.status === 'valid') {
      correctedParts.push(token);
    } else if (res.status === 'accent') {
      hasAccentIssue = true;
      correctedParts.push(res.match);
    } else {
      unknownTokens.push({ token, suggestions: res.suggestions });
      correctedParts.push(res.suggestions[0] || token);
    }
  }

  if (unknownTokens.length > 0) {
    const hasAnySuggestion = unknownTokens.some((u) => u.suggestions.length > 0);
    return {
      valid: false,
      dictStatus: 'unknown',
      suggestion: hasAnySuggestion ? correctedParts.join(' ') : null,
      unknownTokens: unknownTokens.map((u) => u.token)
    };
  }

  if (hasAccentIssue) {
    return {
      valid: !strictAccents,
      dictStatus: 'accent',
      suggestion: correctedParts.join(' '),
      unknownTokens: []
    };
  }

  return {
    valid: true,
    dictStatus: 'valid',
    suggestion: null,
    unknownTokens: []
  };
}

module.exports = {
  initSpellchecker,
  isReady,
  isProperNounCategory,
  validateProperNoun,
  validateAnswer,
  addCustomWord
};
