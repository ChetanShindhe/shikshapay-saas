const clients = new Map();
let nextClientId = 1;

/**
 * Attaches a Server-Sent Events stream for real-time payment/QR status updates.
 * Pass `studentId` to scope events to a single Parent Portal student, or omit for dashboard listeners.
 */
export function attachPaymentSseStream(req, res, studentId = null) {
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

  clients.set(clientId, { res, studentId });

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
    try {
      client.res.write(serialized);
    } catch {
      clients.delete(clientId);
    }
  }
}
