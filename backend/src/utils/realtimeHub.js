const clients = new Map();
let nextClientId = 1;


export function attachPaymentSseStream(req, res, studentId = null, ownerId = null) {
  const clientId = nextClientId++;

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache, no-transform");
  res.setHeader("Connection", "keep-alive");
  res.setHeader("X-Accel-Buffering", "no");
  if (typeof res.flushHeaders === "function") {
    res.flushHeaders();
  }

  res.write(`event: connected\ndata: ${JSON.stringify({ ok: true, clientId })}\n\n`);

  const heartbeat = setInterval(() => {
    try {
      res.write(": ping\n\n");
    } catch {
      clearInterval(heartbeat);
      clients.delete(clientId);
    }
  }, 20000);

  clients.set(clientId, { res, studentId, ownerId });

  req.on("close", () => {
    clearInterval(heartbeat);
    clients.delete(clientId);
  });
}

/** Broadcasts a payment update in real time to matching SSE subscribers. */
export function broadcastPaymentEvent(payload) {
  const serialized = `event: payment\ndata: ${JSON.stringify(payload)}\n\n`;
  for (const [clientId, client] of clients.entries()) {
    if (client.studentId && client.studentId !== payload.studentId) {
      continue;
    }
    if (!client.studentId && client.ownerId && payload.ownerId && client.ownerId !== payload.ownerId) {
      continue;
    }
    try {
      client.res.write(serialized);
    } catch {
      clients.delete(clientId);
    }
  }
}
