import { randomUUID } from "node:crypto";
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

  try {
    const body = parseBody(event.body);
    const validation = validateScorePayload(body);

    if (!validation.ok) {
      return jsonResponse(400, { ok: false, error: validation.error });
    }

    const savedScore = {
      id: randomUUID(),
      playerName: validation.value.playerName,
      score: validation.value.score,
      level: validation.value.level,
      lines: validation.value.lines,
      playTimeSeconds: validation.value.playTimeSeconds,
      createdAt: new Date().toISOString(),
      challengeId: validation.value.challengeId
    };

    const key = `score_${Date.now()}_${randomUUID()}`;
    const store = getStore(STORE_NAME);
    await store.setJSON(key, savedScore, { onlyIfNew: true });

    return jsonResponse(200, {
      ok: true,
      saved: true,
      score: savedScore
    });
  } catch (error) {
    return jsonResponse(400, {
      ok: false,
      error: error?.message || "No se pudo procesar el resultado."
    });
  }
}

function parseBody(rawBody) {
  if (!rawBody) {
    throw new Error("Faltan datos del resultado.");
  }
  try {
    return JSON.parse(rawBody);
  } catch (error) {
    throw new Error("El cuerpo de la solicitud debe ser JSON válido.");
  }
}

function validateScorePayload(body) {
  const playerName = sanitizePlayerName(body?.playerName);
  const challengeId = sanitizeChallengeId(body?.challengeId);
  const score = toInteger(body?.score);
  const level = toInteger(body?.level);
  const lines = toInteger(body?.lines);
  const playTimeSeconds = toInteger(body?.playTimeSeconds);

  if (!playerName) return invalid("El nombre del jugador es obligatorio.");
  if (playerName.length > 18) return invalid("El nombre no puede superar 18 caracteres.");
  if (!challengeId) return invalid("El challengeId es obligatorio.");
  if (!Number.isFinite(score) || score <= 0) return invalid("El puntaje debe ser un número positivo.");
  if (!Number.isFinite(level) || level <= 0) return invalid("El nivel debe ser un número positivo.");
  if (!Number.isFinite(lines) || lines < 0) return invalid("Las líneas deben ser un número positivo o cero.");
  if (!Number.isFinite(playTimeSeconds) || playTimeSeconds <= 0) {
    return invalid("El tiempo de juego debe ser un número positivo.");
  }

  if (score > 999999) return invalid("Puntaje rechazado por superar el máximo permitido.");
  if (playTimeSeconds < 20 && score > 5000) return invalid("Puntaje rechazado por datos sospechosos.");
  if (level > 30) return invalid("Nivel rechazado por superar el máximo permitido.");
  if (lines > 300) return invalid("Cantidad de líneas rechazada por superar el máximo permitido.");
  if (playTimeSeconds > 60 * 60 * 4) return invalid("Tiempo de juego rechazado por datos sospechosos.");

  return {
    ok: true,
    value: {
      playerName,
      challengeId,
      score,
      level,
      lines,
      playTimeSeconds
    }
  };
}

function invalid(error) {
  return { ok: false, error };
}

function sanitizePlayerName(value) {
  return String(value || "")
    .normalize("NFKC")
    .replace(/[^\p{L}\p{N} ._' -]/gu, "")
    .replace(/\s+/g, " ")
    .trim();
}

function sanitizeChallengeId(value) {
  const challengeId = String(value || "").trim();
  if (!/^[a-zA-Z0-9._-]{1,80}$/.test(challengeId)) return "";
  return challengeId;
}

function toInteger(value) {
  const number = Number(value);
  if (!Number.isFinite(number)) return Number.NaN;
  return Math.floor(number);
}

function jsonResponse(statusCode, payload) {
  return {
    statusCode,
    headers: jsonHeaders,
    body: JSON.stringify(payload)
  };
}
