import { getStore } from "@netlify/blobs";

const STORE_NAME = "tetris-peatonal-scores";
const MAX_ITEMS = 10;

const jsonHeaders = {
  "Content-Type": "application/json; charset=utf-8",
  "Cache-Control": "no-store"
};

export async function handler(event) {
  if (event.httpMethod !== "GET") {
    return jsonResponse(405, { ok: false, error: "Este endpoint acepta solo GET." });
  }

  const challengeId = sanitizeChallengeId(event.queryStringParameters?.challengeId);
  if (!challengeId) {
    return jsonResponse(400, { ok: false, error: "El challengeId es obligatorio." });
  }

  try {
    const store = getStore(STORE_NAME);
    const { blobs } = await store.list();
    const scores = await readScores(store, blobs);
    const leaderboard = scores
      .filter((score) => score.challengeId === challengeId)
      .sort((a, b) => {
        if (b.score !== a.score) return b.score - a.score;
        return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      })
      .slice(0, MAX_ITEMS)
      .map((score, index) => ({
        position: index + 1,
        playerName: score.playerName,
        score: score.score,
        level: score.level,
        lines: score.lines,
        createdAt: score.createdAt
      }));

    return jsonResponse(200, { ok: true, leaderboard });
  } catch (error) {
    return jsonResponse(500, {
      ok: false,
      error: "No se pudo cargar el ranking global en este momento."
    });
  }
}

async function readScores(store, blobs) {
  const entries = await Promise.all(
    blobs.map(async (blob) => {
      try {
        return await store.get(blob.key, { type: "json", consistency: "strong" });
      } catch (error) {
        return null;
      }
    })
  );

  return entries.filter(isScore);
}

function isScore(value) {
  return (
    value &&
    typeof value.playerName === "string" &&
    Number.isFinite(value.score) &&
    Number.isFinite(value.level) &&
    Number.isFinite(value.lines) &&
    typeof value.createdAt === "string" &&
    typeof value.challengeId === "string"
  );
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
