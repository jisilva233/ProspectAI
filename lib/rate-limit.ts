/**
 * Rate limiter em memória baseado em janela deslizante.
 * Adequado para deploy standalone (Node.js persistente).
 */

interface RequestRecord {
  timestamps: number[];
}

const store = new Map<string, RequestRecord>();

// Limpa entradas expiradas a cada 10 minutos para evitar memory leak
setInterval(() => {
  const now = Date.now();
  for (const [key, record] of store.entries()) {
    record.timestamps = record.timestamps.filter((t) => now - t < 3_600_000);
    if (record.timestamps.length === 0) store.delete(key);
  }
}, 600_000);

/**
 * Verifica se o usuário excedeu o limite de requisições.
 * @param userId  ID do usuário autenticado
 * @param action  Identificador da ação (ex: "search", "report")
 * @param limit   Número máximo de requisições permitidas na janela
 * @param windowMs Janela de tempo em ms (padrão: 1 hora)
 * @returns { allowed: boolean; remaining: number; retryAfterMs: number }
 */
export function checkRateLimit(
  userId: string,
  action: string,
  limit: number,
  windowMs = 3_600_000
): { allowed: boolean; remaining: number; retryAfterMs: number } {
  const key = `${userId}:${action}`;
  const now = Date.now();

  let record = store.get(key);
  if (!record) {
    record = { timestamps: [] };
    store.set(key, record);
  }

  // Remove timestamps fora da janela
  record.timestamps = record.timestamps.filter((t) => now - t < windowMs);

  if (record.timestamps.length >= limit) {
    const oldest = record.timestamps[0];
    const retryAfterMs = windowMs - (now - oldest);
    return { allowed: false, remaining: 0, retryAfterMs };
  }

  record.timestamps.push(now);
  return { allowed: true, remaining: limit - record.timestamps.length, retryAfterMs: 0 };
}
