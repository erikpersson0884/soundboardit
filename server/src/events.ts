import { Router, type Response } from 'express';

// Server-sent events: tell every open tab that the sound list changed
// so new uploads show up for all visitors in real time.
const clients = new Set<Response>();

export function broadcastChange(): void {
  for (const res of clients) res.write('data: changed\n\n');
}

export const eventsRouter = Router();

eventsRouter.get('/', (req, res) => {
  res.set({
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache, no-transform',
    Connection: 'keep-alive',
    'X-Accel-Buffering': 'no',
  });
  res.flushHeaders();
  res.write(': connected\n\n');
  clients.add(res);

  const heartbeat = setInterval(() => res.write(': ping\n\n'), 25_000);
  req.on('close', () => {
    clearInterval(heartbeat);
    clients.delete(res);
  });
});
