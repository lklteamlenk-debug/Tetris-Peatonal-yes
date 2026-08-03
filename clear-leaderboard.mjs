import { getStore } from "@netlify/blobs";

const STORE_NAME = "tetris-peatonal-scores";

const jsonHeaders = {
  "Content-Type": "application/json; charset=utf-8",
  "Cache-Control": "no-store"
};

export async function handler(event) {
  if (event.httpMethod !== "POST") {
    return jsonResponse(405, { ok: false, error: "Este endpoint acepta solo POST." });
  }

  const receivedToken = getHeader(event.headers, "x-admin-token");
  const expectedToken = process.env.ADMIN_TOKEN;

  if (!expectedToken || receivedToken !== expectedToken) {
    return jsonResponse(401, { ok: false, error: "Token de administración inválido." });
  }

  try {
    const body = parseBody(event.body);
    const challengeId = sanitizeChallengeId(body?.challengeId);

    if (!challengeId) {
      return jsonResponse(400, { ok: false, error: "El challengeId es obligatorio." });
    }

    const store = getStore(STORE_NAME);
    const { blobs } = await store.list();
    let deleted = 0;

    await Promise.all(
      blobs.map(async (blob) => {
        try {
          const score = await store.get(blob.key, { type: "json", consistency: "strong" });
          if (score?.challengeId === challengeId) {
            await store.delete(blob.key);
            deleted += 1;
          }
        } catch (error) {
          // Ignora entradas corruptas o inaccesibles para no bloquear la limpieza del reto.
        }
      })
    );

    return jsonResponse(200, { ok: true, deleted });
  } catch (error) {
    return jsonResponse(400, {
      ok: false,
      error: error?.message || "No se pudo limpiar el ranking."
    });
  }
}

function parseBody(rawBody) {
  if (!rawBody) {
    throw new Error("Faltan datos de limpieza.");
  }
  try {
    return JSON.parse(rawBody);
  } catch (error) {
    throw new Error("El cuerpo de la solicitud debe ser JSON válido.");
  }
}

function getHeader(headers, name) {
  const target = name.toLowerCase();
  const foundKey = Object.keys(headers || {}).find((key) => key.toLowerCase() === target);
  return foundKey ? headers[foundKey] : "";
}

function sanitizeChallengeId(value) {
  const challengeId = String(value || "").trim();
  if (!/^[a-zA-Z0-9._-]{1,80}$/.test(challengeId)) return "";
  return challengeId;
}

function jsonResponse(statusCode, payload) {
  return {
    statusCode,
    headers: jsonHeaders,
    body: JSON.stringify(payload)
  };
}
