# Tetris Peatonal

Tetris Peatonal es un juego web temático para la cafetería La Peatona. La gente juega, suma puntos, puede guardar su resultado en un ranking global real del reto actual y compartir una tarjeta de resultado.

No usa Firebase, no usa Supabase, no usa Google Sheets, no usa Airtable y no depende de APIs externas.

## Tecnologías

- HTML, CSS y JavaScript vanilla.
- Netlify Functions.
- Netlify Blobs para guardar el ranking global.
- Sin React, sin Vite, sin frameworks y sin CDN externos.

## Cómo correrlo localmente

1. Instalá dependencias:

```bash
npm install
```

2. Ejecutá con Netlify Dev:

```bash
npx netlify dev
```

3. Abrí la URL local que muestre Netlify.

También podés abrir `index.html` directo en el navegador para probar el juego, pero el ranking global requiere Netlify Functions y Netlify Blobs, por eso conviene usar `netlify dev`.

## Cómo subirlo a Netlify

1. Subí esta carpeta a un repositorio de GitHub.
2. En Netlify, creá un nuevo sitio desde ese repositorio.
3. Netlify instalará la dependencia `@netlify/blobs`.
4. Netlify desplegará los archivos estáticos y las funciones.
5. El juego quedará disponible con ranking global real.

No hace falta conectar bases externas.

## Cómo funciona el ranking global

El ranking usa un store de Netlify Blobs llamado:

```txt
tetris-peatonal-scores
```

Cada partida guardada se almacena como un objeto independiente con una key única del estilo:

```txt
score_1760000000000_uuid
```

Cada puntaje guarda:

- `id`
- `playerName`
- `score`
- `level`
- `lines`
- `playTimeSeconds`
- `createdAt`
- `challengeId`

El endpoint `get-leaderboard` lee los puntajes, filtra por `challengeId`, ordena de mayor a menor y devuelve el top 10. Si hay empate, aparece primero quien lo hizo antes.

## Cambiar el reto actual

En la parte superior de `script.js`, cambiá:

```js
challengeId: "reto-actual-001"
```

Por ejemplo:

```js
challengeId: "reto-actual-002"
```

Al cambiar el `challengeId`, el juego mostrará un ranking nuevo para ese reto sin mezclar los puntajes anteriores.

## Cambiar textos

Los textos principales se editan en `GAME_CONFIG`, arriba de `script.js`:

```js
const GAME_CONFIG = {
  brandName: "La Peatona",
  gameTitle: "Tetris Peatonal",
  challengeId: "reto-actual-001",
  challengeTitle: "Reto actual",
  challengeText: "Hacé la mayor cantidad de puntos posible y compartí tu resultado con La Peatona.",
  footerText: "El reto puede cambiar cada semana. Revisá las redes de La Peatona.",
  leaderboardTitle: "Ranking global del reto actual",
  maxLeaderboardItems: 10
};
```

## Configurar ADMIN_TOKEN

El endpoint para limpiar rankings requiere un token secreto. En Netlify:

1. Entrá al sitio.
2. Abrí Project configuration.
3. Entrá a Environment variables.
4. Agregá una variable llamada `ADMIN_TOKEN`.
5. Guardá y redeployá el sitio.

No pongas el `ADMIN_TOKEN` en el frontend.

## Limpiar el ranking de un reto

Usá el endpoint:

```txt
/.netlify/functions/clear-leaderboard
```

Debe ser `POST`, incluir el header `x-admin-token` y enviar el `challengeId`.

Ejemplo:

```bash
curl -X POST "https://tu-sitio.netlify.app/.netlify/functions/clear-leaderboard" \
  -H "Content-Type: application/json" \
  -H "x-admin-token: TU_TOKEN_SECRETO" \
  -d '{"challengeId":"reto-actual-001"}'
```

Respuesta esperada:

```json
{
  "ok": true,
  "deleted": 3
}
```

## Endpoints

### Guardar puntaje

```txt
POST /.netlify/functions/submit-score
```

### Obtener ranking

```txt
GET /.netlify/functions/get-leaderboard?challengeId=reto-actual-001
```

### Limpiar ranking

```txt
POST /.netlify/functions/clear-leaderboard
```

Este último requiere `x-admin-token`.
