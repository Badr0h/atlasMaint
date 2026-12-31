import { afterEach, describe, expect, it, vi } from 'vitest';
import { UNAUTHORIZED_EVENT } from '../api/client';
import { runEventStream } from './realtime';

function stream(...chunks: string[]) {
  const encoder = new TextEncoder();
  return new Response(
    new ReadableStream({
      start(controller) {
        for (const chunk of chunks) controller.enqueue(encoder.encode(chunk));
        controller.close();
      },
    }),
  );
}

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('runEventStream', () => {
  it('recompose les trames coupées et ignore celles qui ne sont pas du JSON', async () => {
    vi.useFakeTimers();
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => stream(': ping\n\nevent: notification\r\ndata: {"id"', ':1}\r\n\r\ndata: pas-du-json\n\n')),
    );
    const controller = new AbortController();
    const events: [string, unknown][] = [];
    const status: boolean[] = [];

    const done = runEventStream(
      'jeton',
      controller.signal,
      (event, data) => events.push([event, data]),
      (connected) => {
        status.push(connected);
        if (!connected) controller.abort();
      },
    );
    await vi.runAllTimersAsync();
    await done;

    expect(events).toEqual([['notification', { id: 1 }]]);
    expect(status).toEqual([true, false]);
  });

  it('arrête la reconnexion et signale la fin de session sur un 401', async () => {
    const bus = new EventTarget();
    const onUnauthorized = vi.fn();
    bus.addEventListener(UNAUTHORIZED_EVENT, onUnauthorized);
    const fetchMock = vi.fn(async () => new Response(null, { status: 401 }));
    vi.stubGlobal('window', bus);
    vi.stubGlobal('fetch', fetchMock);

    await runEventStream('jeton', new AbortController().signal, vi.fn(), vi.fn());

    expect(fetchMock).toHaveBeenCalledOnce();
    expect(onUnauthorized).toHaveBeenCalledOnce();
  });
});
