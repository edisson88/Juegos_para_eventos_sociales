// Banco de preguntas para "Encuentra a alguien que..." (Bingo de Amigos)
// Las primeras 25 forman la grilla 5x5 principal acordada; las 8 siguientes son de reserva
// para intercambiar o mezclar nuevas rondas.

const DEFAULT_GRID_25 = [
  // Fila 1
  { id: 'q01', text: 'Es bueno(a) bailando.', category: 'Personalidad' },
  { id: 'q02', text: 'Le gusta la pizza hawaiana (con piña).', category: 'Comida' },
  { id: 'q03', text: 'Tiene un gato como mascota.', category: 'Curiosidades' },
  { id: 'q04', text: 'Juega videojuegos por la noche.', category: 'Ocio' },
  { id: 'q05', text: 'Se ha quedado dormido(a) en transporte público.', category: 'Experiencias' },

  // Fila 2
  { id: 'q06', text: 'Toma café todos los días.', category: 'Comida' },
  { id: 'q07', text: 'Es bueno(a) contando chistes.', category: 'Personalidad' },
  { id: 'q08', text: 'Prefiere la playa antes que la montaña.', category: 'Experiencias' },
  { id: 'q09', text: 'Usa gafas o lentes de contacto.', category: 'Curiosidades' },
  { id: 'q10', text: 'Ama leer libros.', category: 'Ocio' },

  // Fila 3
  { id: 'q11', text: 'Tiene un perro como mascota.', category: 'Curiosidades' },
  { id: 'q12', text: 'Practica un deporte que no sea fútbol.', category: 'Ocio' },
  { id: 'q13', text: 'Tiene una anécdota graciosa en una fiesta.', category: 'Experiencias' },
  { id: 'q14', text: 'Canta en la ducha.', category: 'Personalidad' },
  { id: 'q15', text: 'Ama la comida picante.', category: 'Comida' },

  // Fila 4
  { id: 'q16', text: 'Ha ido a un concierto en el último año.', category: 'Ocio' },
  { id: 'q17', text: 'Es zurdo(a).', category: 'Curiosidades' },
  { id: 'q18', text: 'Tiende su cama todas las mañanas.', category: 'Personalidad' },
  { id: 'q19', text: 'Ama el sushi.', category: 'Comida' },
  { id: 'q20', text: 'Se ha fracturado algún hueso alguna vez.', category: 'Experiencias' },

  // Fila 5
  { id: 'q21', text: 'Siempre llega tarde a los planes.', category: 'Personalidad' },
  { id: 'q22', text: 'Prefiere lo dulce antes que lo salado.', category: 'Comida' },
  { id: 'q23', text: 'Nació en una ciudad distinta a donde están hoy.', category: 'Curiosidades' },
  { id: 'q24', text: 'Prefiere las películas de terror.', category: 'Ocio' },
  { id: 'q25', text: 'Se trasnocha casi todos los días.', category: 'Personalidad' }
];

const RESERVE_QUESTIONS = [
  { id: 'r01', text: 'Es responsable y organizado(a).', category: 'Personalidad' },
  { id: 'r02', text: 'Siempre llega puntual a todo.', category: 'Personalidad' },
  { id: 'r03', text: 'Se despierta antes de las 6:00 a. m.', category: 'Personalidad' },
  { id: 'r04', text: 'Siempre es el alma de la fiesta.', category: 'Personalidad' },
  { id: 'r05', text: 'No le gusta el café.', category: 'Comida' },
  { id: 'r06', text: 'Se sabe al menos una coreografía de memoria.', category: 'Ocio' },
  { id: 'r07', text: 'Su color favorito es el amarillo.', category: 'Curiosidades' },
  { id: 'r08', text: 'Cumple años en la segunda mitad del año (jul–dic).', category: 'Curiosidades' }
];

function cloneList(list) {
  return list.map((item) => ({ ...item }));
}

function shuffleArray(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function createShuffledPool(allQuestions) {
  const shuffled = shuffleArray(cloneList(allQuestions));
  return {
    board: shuffled.slice(0, 25),
    reserve: shuffled.slice(25)
  };
}

module.exports = {
  DEFAULT_GRID_25,
  RESERVE_QUESTIONS,
  cloneList,
  shuffleArray,
  createShuffledPool
};
