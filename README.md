# Juegos para Eventos Sociales

Colección de juegos multijugador locales para jugar en red local (mismo Wi-Fi) desde computador o celular, construidos con Node.js, Express y Socket.IO.

Todas las dependencias de Node.js viven en la raíz del proyecto para compartirlas entre todos los juegos.

## Estructura del proyecto

```text
Juegos_para_eventos_sociales/
├── package.json       # Dependencias compartidas y scripts para lanzar cada juego
├── node_modules/      # Dependencias instaladas en la raíz (ignorado por Git)
└── stop-local/        # Juego ¡STOP! multijugador local
    ├── server.js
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
