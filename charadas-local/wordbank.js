// Banco de palabras en español para ¡Charadas! Multijugador Local
// Todas las tarjetas son combinaciones de Sustantivo + Adjetivo o frases/situaciones actuables
// (nunca una sola palabra suelta).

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
  acciones: {
    id: 'acciones',
    name: 'Acciones y Situaciones',
    icon: '🏃',
    items: [
      'Cambiar un pañal con asco',
      'Caminar sobre brasas calientes',
      'Pescar un tiburón enorme',
      'Hacer una pizza lanzando la masa',
      'Quedarse sin papel higiénico',
      'Bañar a un gato furioso',
      'Matar un mosquito en la oscuridad',
      'Subir una montaña empinada',
      'Manejar con mucho sueño',
      'Tomarse una selfie perfecta',
      'Armar una carpa con viento fuerte',
      'Planchar una camisa de afán',
      'Inflar un globo hasta que explota',
      'Correr y perder el bus',
      'Caminar con tacones muy altos',
      'Comer algo extremadamente picante',
      'Destapar una botella sin destapador',
      'Pisar un Lego descalzo',
      'Cruzar un puente colgante',
      'Esquivar rayos láser como espía',
      'Atraparse un dedo con la puerta',
      'Buscar señal en el celular',
      'Caminar contra un huracán',
      'Comer espagueti sin ensuciarse',
      'Escapar de un enjambre de abejas',
      'Abrir un frasco muy apretado',
      'Quedarse encerrado en un ascensor',
      'Bajar una escalera a oscuras',
      'Subirse a una montaña rusa',
      'Pelear con una sombrilla en tormenta',
      'Saltar en una cama elástica',
      'Tratar de no quedarse dormido en clase',
      'Hacer ejercicio con pesas gigantes',
      'Patinar sobre hielo por primera vez',
      'Sacar una astilla del dedo',
      'Intentar atrapar un pez con las manos',
      'Colarse en una fila sin que se den cuenta',
      'Bailar salsa en un espacio muy pequeño',
      'Cargar diez bolsas del supermercado',
      'Apagar las velas de un pastel gigante'
    ]
  },
  profesiones: {
    id: 'profesiones',
    name: 'Personajes en Problemas',
    icon: '🎭',
    items: [
      'Dentista con miedo a la sangre',
      'Cirujano muy nervioso',
      'Bombero con la manguera enredada',
      'Astronauta flotando sin gravedad',
      'DJ animando una fiesta aburrida',
      'Árbitro sacando tarjeta roja',
      'Chef quemando la comida',
      'Peluquero cortando mal el pelo',
      'Detective buscando pistas con lupa',
      'Cajero pasando productos lentísimo',
      'Piloto aterrizando en tormenta',
      'Fotógrafo haciendo sonreír a un bebé',
      'Mesero cargando una bandeja gigante',
      'Entrenador de gimnasio muy estricto',
      'Director de orquesta apasionado',
      'Mago al que le sale mal el truco',
      'Cantante de ópera rompiendo copas',
      'Domador de leones asustado',
      'Mecánico debajo de un carro',
      'Salvavidas corriendo a rescatar',
      'Profesor regañando al salón',
      'Veterinario revisando un perro gigante',
      'Presentador de noticias con risa',
      'Escultor tallando una estatua'
    ]
  },
  animales: {
    id: 'animales',
    name: 'Animales en Acción',
    icon: '🐾',
    items: [
      'Pingüino resbalando en el hielo',
      'Canguro peleando boxeo',
      'Pulpo tocando la batería',
      'Jirafa tomando agua del suelo',
      'Camaleón cazando una mosca',
      'Gorila golpeándose el pecho',
      'Flamenco perdiendo el equilibrio',
      'Cocodrilo acechando en el agua',
      'Murciélago colgando boca abajo',
      'Oso perezoso cruzando una calle',
      'Avestruz escondiendo la cabeza',
      'Elefante asustado por un ratón',
      'Tiburón nadando alrededor de un bote',
      'Pavo real abriendo su cola',
      'Cangrejo caminando de lado',
      'Rana atrapando un insecto',
      'Mono pelando un banano',
      'Perro persiguiendo su propia cola',
      'Gato arañando un sofá',
      'Gallina poniendo un huevo gigante',
      'Oso buscando miel en un árbol',
      'Caballo saltando obstáculos'
    ]
  },
  peliculas: {
    id: 'peliculas',
    name: 'Películas y Series',
    icon: '🎬',
    items: [
      'El Rey León',
      'Harry Potter',
      'El Hombre Araña',
      'Toy Story',
      'Jurassic Park',
      'Buscando a Nemo',
      'Mi Pobre Angelito',
      'La Casa de Papel',
      'El Chavo del 8',
      'Stranger Things',
      'El Juego del Calamar',
      'Rápidos y Furiosos',
      'Los Simpson',
      'Dragon Ball',
      'Piratas del Caribe',
      'Forrest Gump',
      'Monsters Inc.',
      'Kung Fu Panda',
      'La Era de Hielo',
      'El Señor de los Anillos',
      'Volver al Futuro',
      'Hombres de Negro',
      'La Bella y la Bestia',
      'Los Increíbles',
      'Mi Villano Favorito',
      'Tom y Jerry'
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
