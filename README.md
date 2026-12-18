# ¡STOP! — Multijugador Local

Juego multijugador del clásico **Stop** para jugar en red local (mismo Wi-Fi) desde computador o celular, construido con Node.js, Express y Socket.IO.

## Requisitos previos

- [Node.js](https://nodejs.org/) (v18 o superior) instalado en el equipo que hará de servidor.
- Todos los jugadores conectados a la **misma red Wi-Fi**.

## Cómo levantar el servidor

1. Abre una terminal en la raíz del proyecto y entra a la carpeta `stop-local`:

   ```bash
   cd stop-local
   ```

2. Instala las dependencias (solo la primera vez):

   ```bash
   npm install
   ```

3. Inicia el servidor:

   ```bash
   node server.js
   ```

   También puedes usar:

   ```bash
   npm start
   ```

4. En la consola aparecerá automáticamente la URL de tu red local, por ejemplo:

   ```text
   Local:             http://localhost:3000
   Red Wi-Fi (Wi-Fi): http://192.168.x.x:3000
   ```

5. Comparte la URL de **Red Wi-Fi** con tus compañeros para que ingresen desde el navegador de su celular o PC.

## Cómo detener el servidor

En la terminal donde está corriendo el servidor, presiona `Ctrl + C`.

## Notas útiles

- **Anfitrión (★):** El primer jugador que ingresa a la sala recibe el rol de anfitrión para editar categorías, iniciar rondas, validar/anular palabras y reiniciar la partida. Si se desconecta, el rol pasa automáticamente al siguiente jugador.
- **Firewall en Windows:** Si otros dispositivos en el mismo Wi-Fi no logran abrir la URL, asegúrate de permitir el acceso de **Node.js** en redes privadas en el Firewall de Windows (puerto `3000`).
