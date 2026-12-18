// Banco de palabras en español para ¡Charadas! Multijugador Local
// Incluye generador aleatorio de Sustantivo + Adjetivo con concordancia de género
// y banco curado por categorías.

const NOUNS = [
  // Personas y personajes
  { text: 'Astronauta', gender: 'm' },
  { text: 'Abuela', gender: 'f' },
  { text: 'Abuelo', gender: 'm' },
  { text: 'Vampiro', gender: 'm' },
  { text: 'Bruja', gender: 'f' },
  { text: 'Payaso', gender: 'm' },
  { text: 'Pirata', gender: 'm' },
  { text: 'Sirena', gender: 'f' },
  { text: 'Ninja', gender: 'm' },
  { text: 'Robot', gender: 'm' },
  { text: 'Zombi', gender: 'm' },
  { text: 'Fantasma', gender: 'm' },
  { text: 'Superhéroe', gender: 'm' },
  { text: 'Princesa', gender: 'f' },
  { text: 'Rey', gender: 'm' },
  { text: 'Detective', gender: 'm' },
  { text: 'Bombero', gender: 'm' },
  { text: 'Policía', gender: 'm' },
  { text: 'Chef', gender: 'm' },
  { text: 'Dentista', gender: 'm' },
  { text: 'Mago', gender: 'm' },
  { text: 'Bailarina', gender: 'f' },
  { text: 'Cantante', gender: 'm' },
  { text: 'Futbolista', gender: 'm' },
  { text: 'Boxeador', gender: 'm' },
  { text: 'Vaquero', gender: 'm' },
  { text: 'Extraterrestre', gender: 'm' },
  { text: 'Momia', gender: 'f' },
  { text: 'Espía', gender: 'm' },
  { text: 'Bebé', gender: 'm' },
  { text: 'Profesor', gender: 'm' },
  { text: 'Enfermera', gender: 'f' },
  { text: 'Mesero', gender: 'm' },
  { text: 'Peluquera', gender: 'f' },
  { text: 'Árbitro', gender: 'm' },
  { text: 'Hada', gender: 'f' },
  // Animales actuables
  { text: 'Elefante', gender: 'm' },
  { text: 'Pingüino', gender: 'm' },
  { text: 'Gallina', gender: 'f' },
  { text: 'Gorila', gender: 'm' },
  { text: 'Jirafa', gender: 'f' },
  { text: 'Canguro', gender: 'm' },
  { text: 'Pulpo', gender: 'm' },
  { text: 'Dinosaurio', gender: 'm' },
  { text: 'Tiburón', gender: 'm' },
  { text: 'Gato', gender: 'm' },
  { text: 'Perro', gender: 'm' },
  { text: 'Vaca', gender: 'f' },
  { text: 'Serpiente', gender: 'f' },
  { text: 'Tortuga', gender: 'f' },
  { text: 'Rana', gender: 'f' },
  { text: 'Mono', gender: 'm' },
  { text: 'Oso', gender: 'm' },
  { text: 'León', gender: 'm' },
  { text: 'Cocodrilo', gender: 'm' },
  { text: 'Flamenco', gender: 'm' },
  { text: 'Avestruz', gender: 'm' },
  { text: 'Mosquito', gender: 'm' },
  { text: 'Cangrejo', gender: 'm' },
  { text: 'Pato', gender: 'm' },
  { text: 'Caballo', gender: 'm' },
  { text: 'Abeja', gender: 'f' },
  { text: 'Búho', gender: 'm' },
  { text: 'Perezoso', gender: 'm' }
];

const ADJECTIVES = [
  { m: 'borracho', f: 'borracha' },
  { m: 'enamorado', f: 'enamorada' },
  { m: 'sonámbulo', f: 'sonámbula' },
  { m: 'invisible', f: 'invisible' },
  { m: 'furioso', f: 'furiosa' },
  { m: 'asustado', f: 'asustada' },
  { m: 'mareado', f: 'mareada' },
  { m: 'hipnotizado', f: 'hipnotizada' },
  { m: 'alérgico', f: 'alérgica' },
  { m: 'friolento', f: 'friolenta' },
  { m: 'acorralado', f: 'acorralada' },
  { m: 'nervioso', f: 'nerviosa' },
  { m: 'presumido', f: 'presumida' },
  { m: 'tímido', f: 'tímida' },
  { m: 'dramático', f: 'dramática' },
  { m: 'paranoico', f: 'paranoica' },
  { m: 'electrizado', f: 'electrizada' },
  { m: 'congelado', f: 'congelada' },
  { m: 'desesperado', f: 'desesperada' },
  { m: 'hambriento', f: 'hambrienta' },
  { m: 'cansado', f: 'cansada' },
  { m: 'confundido', f: 'confundida' },
  { m: 'hiperactivo', f: 'hiperactiva' },
  { m: 'torpe', f: 'torpe' },
  { m: 'elegante', f: 'elegante' },
  { m: 'rockero', f: 'rockera' },
  { m: 'karateca', f: 'karateca' },
  { m: 'millonario', f: 'millonaria' },
  { m: 'gigante', f: 'gigante' },
  { m: 'diminuto', f: 'diminuta' },
  { m: 'veloz', f: 'veloz' },
  { m: 'lento', f: 'lenta' },
  { m: 'bailarín', f: 'bailarina' },
  { m: 'cantante', f: 'cantante' },
  { m: 'boxeador', f: 'boxeadora' },
  { m: 'sospechoso', f: 'sospechosa' },
  { m: 'coqueto', f: 'coqueta' },
  { m: 'celoso', f: 'celosa' },
  { m: 'llorón', f: 'llorona' },
  { m: 'chismoso', f: 'chismosa' },
  { m: 'perezoso', f: 'perezosa' },
  { m: 'gruñón', f: 'gruñona' },
  { m: 'feliz', f: 'feliz' },
  { m: 'triste', f: 'triste' },
  { m: 'enfermo', f: 'enferma' },
  { m: 'despistado', f: 'despistada' },
  { m: 'valiente', f: 'valiente' },
  { m: 'cobarde', f: 'cobarde' },
  { m: 'loco', f: 'loca' },
  { m: 'sabio', f: 'sabia' },
  { m: 'surfista', f: 'surfista' },
  { m: 'patinador', f: 'patinadora' },
  { m: 'fotogénico', f: 'fotogénica' },
  { m: 'miedoso', f: 'miedosa' },
  { m: 'gloton', f: 'glotona', mDisplay: 'glotón' },
  { m: 'sin equilibrio', f: 'sin equilibrio' },
  { m: 'en cámara lenta', f: 'en cámara lenta' },
  { m: 'con hipo', f: 'con hipo' },
  { m: 'con cosquillas', f: 'con cosquillas' },
  { m: 'en patines', f: 'en patines' }
];

const CATEGORIES = {
  peliculas: {
    id: 'peliculas',
    name: 'Películas y Series',
    icon: '🎬',
    items: [
      'Titanic',
      'El Rey León',
      'Harry Potter',
      'Spider-Man',
      'Toy Story',
      'Shrek',
      'Jurassic Park',
      'Buscando a Nemo',
      'Mi Pobre Angelito',
      'La Casa de Papel',
      'El Chavo del 8',
      'Stranger Things',
      'El Juego del Calamar',
      'Coco',
      'Encanto',
      'Rápidos y Furiosos',
      'Los Simpson',
      'Dragon Ball',
      'Avatar',
      'Frozen',
      'Piratas del Caribe',
      'Matrix',
      'Batman',
      'Forrest Gump',
      'Monsters Inc.',
      'Ratatouille',
      'Intensamente',
      'E.T. el Extraterrestre',
      'Tiburón',
      'Kung Fu Panda'
    ]
  },
  acciones: {
    id: 'acciones',
    name: 'Acciones y Situaciones',
    icon: '🏃',
    items: [
      'Cambiar un pañal',
      'Caminar sobre brasas',
      'Pescar un tiburón',
      'Hacer una pizza',
      'Quedarse sin papel higiénico',
      'Bañar a un gato',
      'Matar un mosquito',
      'Subir una montaña',
      'Manejar con sueño',
      'Tomarse una selfie',
      'Armar una carpa',
      'Planchar una camisa',
      'Inflar un globo gigante',
      'Perder el bus',
      'Caminar con tacones',
      'Comer algo muy picante',
      'Destapar una botella difícil',
      'Pisar un Lego descalzo',
      'Cruzar un puente colgante',
      'Esquivar rayos láser',
      'Ordenar un cuarto desordenado',
      'Atraparse un dedo con la puerta',
      'Buscar señal en el celular',
      'Hacer ejercicio en casa',
      'Caminar contra el viento',
      'Comer espagueti sin ensuciarse',
      'Escapar de una abeja',
      'Abrir un frasco muy apretado',
      'Quedarse encerrado en un ascensor',
      'Bajar una escalera a oscuras'
    ]
  },
  profesiones: {
    id: 'profesiones',
    name: 'Profesiones y Oficios',
    icon: '🎭',
    items: [
      'Dentista',
      'Cirujano',
      'Bombero',
      'Astronauta',
      'DJ de discoteca',
      'Árbitro de fútbol',
      'Chef de sushi',
      'Peluquero',
      'Detective privado',
      'Cajero de supermercado',
      'Piloto de avión',
      'Fotógrafo de bodas',
      'Mesero con bandeja llena',
      'Entrenador de gimnasio',
      'Director de orquesta',
      'Mago de escenario',
      'Albañil',
      'Pintor de retratos',
      'Cantante de ópera',
      'Domador de leones',
      'Mecánico de autos',
      'Salvavidas',
      'Conductor de bus',
      'Profesor estricto',
      'Veterinario',
      'Carpintero',
      'Presentador de noticias',
      'Escultor'
    ]
  },
  animales: {
    id: 'animales',
    name: 'Animales',
    icon: '🐾',
    items: [
      'Pingüino',
      'Canguro',
      'Pulpo',
      'Jirafa',
      'Camaleón',
      'Gorila',
      'Flamenco',
      'Cocodrilo',
      'Murciélago',
      'Oso perezoso',
      'Avestruz',
      'Elefante',
      'Tiburón',
      'Pavo real',
      'Cangrejo',
      'Oso hormiguero',
      'Rana',
      'Colibrí',
      'Serpiente',
      'León',
      'Delfín',
      'Tortuga',
      'Gallina',
      'Zorrillo',
      'Gato',
      'Caballo',
      'Búho',
      'Chimpancé'
    ]
  },
  objetos: {
    id: 'objetos',
    name: 'Objetos y Lugares',
    icon: '📦',
    items: [
      'Aspiradora',
      'Montaña rusa',
      'Licuadora',
      'Escaleras eléctricas',
      'Silla mecedora',
      'Paracaídas',
      'Telescopio',
      'Lavadora',
      'Cajero automático',
      'Microondas',
      'Reloj despertador',
      'Gimnasio',
      'Sala de cine',
      'Aeropuerto',
      'Playa',
      'Peluquería',
      'Hospital',
      'Biblioteca',
      'Supermercado',
      'Estadio de fútbol',
      'Guitarra eléctrica',
      'Sombrilla en tormenta',
      'Máquina de escribir',
      'Patinete eléctrico',
      'Cama elástica',
      'Hamaca',
      'Tijeras',
      'Secador de pelo'
    ]
  }
};

function getCategoryList() {
  return Object.values(CATEGORIES).map((c) => ({
    id: c.id,
    name: c.name,
    icon: c.icon,
    count: c.items.length
  }));
}

function formatAdjective(adj, gender) {
  if (gender === 'f') return adj.f;
  return adj.mDisplay || adj.m;
}

function generateRandomCombo(usedKeys) {
  const maxAttempts = 60;
  for (let i = 0; i < maxAttempts; i++) {
    const noun = NOUNS[Math.floor(Math.random() * NOUNS.length)];
    const adj = ADJECTIVES[Math.floor(Math.random() * ADJECTIVES.length)];
    const adjText = formatAdjective(adj, noun.gender);
    const text = `${noun.text} ${adjText}`;
    const key = `combo:${text.toLowerCase()}`;
    if (!usedKeys.has(key)) {
      usedKeys.add(key);
      return {
        key,
        text,
        badge: '🎲 Sustantivo + Adjetivo',
        source: 'combo',
        parts: { noun: noun.text, adjective: adjText }
      };
    }
  }

  // Fallback si ya se usaron muchísimas combinaciones
  const noun = NOUNS[Math.floor(Math.random() * NOUNS.length)];
  const adj = ADJECTIVES[Math.floor(Math.random() * ADJECTIVES.length)];
  const adjText = formatAdjective(adj, noun.gender);
  const text = `${noun.text} ${adjText}`;
  return {
    key: `combo:${text.toLowerCase()}:${Date.now()}`,
    text,
    badge: '🎲 Sustantivo + Adjetivo',
    source: 'combo',
    parts: { noun: noun.text, adjective: adjText }
  };
}

function buildCategoryPool(selectedCategoryIds, customPhrases) {
  const pool = [];

  for (const catId of selectedCategoryIds) {
    const cat = CATEGORIES[catId];
    if (!cat) continue;
    for (const item of cat.items) {
      pool.push({
        key: `cat:${cat.id}:${item.toLowerCase()}`,
        text: item,
        badge: `${cat.icon} ${cat.name}`,
        source: 'category',
        categoryId: cat.id
      });
    }
  }

  if (Array.isArray(customPhrases)) {
    for (const phrase of customPhrases) {
      const clean = typeof phrase === 'string' ? phrase.trim() : '';
      if (!clean) continue;
      pool.push({
        key: `custom:${clean.toLowerCase()}`,
        text: clean,
        badge: '✨ Personalizada',
        source: 'custom'
      });
    }
  }

  return pool;
}

function drawFromCategories(selectedCategoryIds, customPhrases, usedKeys) {
  const pool = buildCategoryPool(selectedCategoryIds, customPhrases);
  if (pool.length === 0) return null;

  let available = pool.filter((entry) => !usedKeys.has(entry.key));
  if (available.length === 0) {
    // Reiniciar solo las claves de categoría/personalizadas usadas
    for (const entry of pool) {
      usedKeys.delete(entry.key);
    }
    available = pool;
  }

  const pick = available[Math.floor(Math.random() * available.length)];
  usedKeys.add(pick.key);
  return pick;
}

function drawCard({ mode, selectedCategories, customPhrases, usedKeys }) {
  if (mode === 'combo') {
    return generateRandomCombo(usedKeys);
  }

  if (mode === 'categories') {
    const card = drawFromCategories(selectedCategories, customPhrases, usedKeys);
    if (card) return card;
    // Si no había categorías ni frases personalizadas seleccionadas, caer a combo
    return generateRandomCombo(usedKeys);
  }

  // Modo 'mixed': 50% Sustantivo + Adjetivo, 50% Categorías (si hay disponibles)
  const useCombo = Math.random() < 0.5;
  if (useCombo) {
    return generateRandomCombo(usedKeys);
  }
  const catCard = drawFromCategories(selectedCategories, customPhrases, usedKeys);
  return catCard || generateRandomCombo(usedKeys);
}

module.exports = {
  NOUNS,
  ADJECTIVES,
  CATEGORIES,
  getCategoryList,
  drawCard
};
