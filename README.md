# Juegos para Eventos Sociales

Colección de juegos multijugador para eventos sociales desde computador o celular (en línea o en red Wi-Fi local), construidos con Node.js, Express y Socket.IO.

## 🌐 Jugar en línea (sin mismo Wi-Fi)

Desplegado en Render para jugar desde cualquier celular o computador con internet:

- **Menú principal:** https://juegos-para-eventos-sociales.onrender.com
- **✋ ¡STOP!:** https://juegos-para-eventos-sociales.onrender.com/stop
- **🎭 ¡Charadas!:** https://juegos-para-eventos-sociales.onrender.com/charadas
- **🧩 ¡Bingo de Amigos!:** https://juegos-para-eventos-sociales.onrender.com/bingo

> *Nota:* Al estar en el plan gratuito de Render, si nadie ha entrado en los últimos 15 minutos, la primera carga puede tardar ~30–50 segundos mientras despierta el servidor.

Todas las dependencias de Node.js viven en la raíz del proyecto para compartirlas entre todos los juegos.

## Estructura del proyecto

```text
Juegos_para_eventos_sociales/
├── package.json       # Dependencias compartidas y scripts para lanzar el menú o cada juego
├── render.yaml        # Configuración de despliegue en Render
├── server.js          # Servidor unificado con menú principal (/) y todos los juegos en la misma IP
├── public/            # Interfaz del menú principal
├── node_modules/      # Dependencias instaladas en la raíz (ignorado por Git)
├── stop-local/        # Juego ¡STOP! multijugador local (/stop)
│   ├── server.js
│   ├── spellchecker.js
│   └── public/
├── charadas-local/    # Juego ¡Charadas! por equipos (/charadas)
│   ├── server.js
│   ├── wordbank.js
│   └── public/
└── bingo-amigos-local/# Juego ¡Bingo de Amigos! "Encuentra a alguien que..." (/bingo)
    ├── server.js
    ├── questions.js
    └── public/
```

## Requisitos previos

- [Node.js](https://nodejs.org/) (v18 o superior) instalado en el equipo que hará de servidor.
- Todos los jugadores conectados a la **misma red Wi-Fi**.

## Instalación (solo la primera vez)

En la raíz del proyecto, instala las dependencias compartidas:

```bash
npm install
```

## Inicio rápido (Menú unificado en una sola IP)

Para lanzar **todos los juegos a la vez** en la misma dirección IP con un menú principal:

```bash
npm start
```

En la consola aparecerá la URL de tu red Wi-Fi (por ejemplo `http://192.168.x.x:3000`). Compártela con todos los jugadores para que escojan el juego desde el menú:

- **Menú principal:** `http://<tu-ip>:3000/`
- **¡STOP!:** `http://<tu-ip>:3000/stop`
- **¡Charadas!:** `http://<tu-ip>:3000/charadas`
- **¡Bingo de Amigos!:** `http://<tu-ip>:3000/bingo`

*(También puedes lanzar cada juego por separado con `npm run stop`, `npm run charadas` o `npm run bingo`.)*

## Juegos disponibles

### ¡STOP! (`stop-local`)

Juego multijugador del clásico **Stop** en red local.

1. Inicia el servidor desde la raíz del proyecto:

   ```bash
   npm run stop
   ```

2. En la consola aparecerá automáticamente la URL de tu red local, por ejemplo:

   ```text
   Local:             http://localhost:3000
   Red Wi-Fi (Wi-Fi): http://192.168.x.x:3000
   ```

3. Comparte la URL de **Red Wi-Fi** con tus compañeros para que ingresen desde el navegador de su celular o PC.

- **Anfitrión (★):** El primer jugador que ingresa a la sala recibe el rol de anfitrión para editar categorías, iniciar rondas, validar/anular palabras y reiniciar la partida. Si se desconecta, el rol pasa automáticamente al siguiente jugador.

### ¡Charadas! (`charadas-local`)

Juego multijugador de **Charadas por equipos** (**Grupo A** vs **Grupo B**) en red local.

1. Inicia el servidor desde la raíz del proyecto:

   ```bash
   npm run charadas
   ```

2. Comparte la URL de **Red Wi-Fi** con todos los jugadores para que ingresen y elijan su grupo (**Grupo A** o **Grupo B**).

- **Turnos y roles:** Los turnos se alternan entre Grupo A y Grupo B rotando automáticamente quién actúa.
  - **🎭 Actor:** Ve la tarjeta secreta y marca aciertos o saltos.
  - **🤔 Adivinadores:** Compañeros del equipo activo (no ven la palabra secreta, solo la pista de categoría/modo y el cronómetro).
  - **👀 Jurado:** Equipo contrario (puede desplegar la palabra secreta con un botón para vigilar el turno sin mostrar su pantalla).
- **Modos de palabras:**
  - **🎲 Sustantivo + Adjetivo aleatorio:** Combina sustantivos y adjetivos con concordancia de género en español (ej. *Elefante borracho*, *Abuela karateca*).
  - **🗂️ Banco por Categorías:** Películas y Series, Acciones y Situaciones, Profesiones, Animales, Objetos y Lugares, más frases personalizadas del grupo.
  - **🔀 Mixto:** Combina ambos modos en cada turno.

### ¡Bingo de Amigos! (`bingo-amigos-local`)

Juego rompehielos **"Encuentra a alguien que..."** en formato tablero **5×5** (25 casillas).

1. Inicia el menú unificado (`npm start`) o solo este juego con:

   ```bash
   npm run bingo
   ```

2. Todos los jugadores entran con su nombre y aparecen automáticamente como opciones seleccionables.
3. En cada casilla puedes **tocar para abrir la pregunta completa y elegir al amigo**, o activar el **pincel rápido** arriba para marcar varias casillas de la misma persona con un solo toque (se puede repetir la misma persona).
4. Quien llene las **25/25 casillas** grita **🎉 ¡BINGO!**: todos ven su cartón completo en vivo para comprobarlo, y el anfitrión (★) puede confirmar al ganador o anular casillas falsas para seguir jugando.

## Cómo agregar un nuevo juego

1. Crea una carpeta nueva en la raíz (por ejemplo, `mi-juego/`).
2. Usa las dependencias compartidas de la raíz (`express`, `socket.io`, etc.) directamente con `require(...)` — Node.js las resolverá automáticamente desde la raíz.
3. Agrega un script en `package.json` para lanzarlo fácilmente:

   ```json
   "scripts": {
     "stop": "node stop-local/server.js",
     "mi-juego": "node mi-juego/server.js"
   }
   ```

## Cómo detener el servidor

En la terminal donde está corriendo el servidor, presiona `Ctrl + C`.

## Notas útiles

- **Firewall en Windows:** Si otros dispositivos en el mismo Wi-Fi no logran abrir la URL, asegúrate de permitir el acceso de **Node.js** en redes privadas en el Firewall de Windows (puerto `3000`).
