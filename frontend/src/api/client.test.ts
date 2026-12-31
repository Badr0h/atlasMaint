import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError, apiFetch, loginRequest, UNAUTHORIZED_EVENT } from './client';

const fetchMock = vi.fn<typeof fetch>();
let bus: EventTarget;

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
const sentHeaders = () => new Headers(fetchMock.mock.calls[0][1]?.headers);

beforeEach(() => {
  bus = new EventTarget();
  vi.stubGlobal('window', bus);
  vi.stubGlobal('fetch', fetchMock);
});

afterEach(() => {
  fetchMock.mockReset();
  vi.unstubAllGlobals();
});

describe('apiFetch', () => {
  it('envoie le jeton dans l’en-tête Authorization', async () => {
    fetchMock.mockResolvedValue(json({ ok: true }));

    await expect(apiFetch('/api/x', {}, 'abc')).resolves.toEqual({ ok: true });
    expect(sentHeaders().get('Authorization')).toBe('Bearer abc');
    expect(sentHeaders().get('Content-Type')).toBe('application/json');
  });

  it('laisse le navigateur fixer le type d’un envoi de fichier', async () => {
    fetchMock.mockResolvedValue(json({}));

    await apiFetch('/api/x', { method: 'POST', body: new FormData() });

    expect(sentHeaders().has('Content-Type')).toBe(false);
  });

  it('renvoie undefined sur une réponse 204', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }));

    await expect(apiFetch('/api/x')).resolves.toBeUndefined();
  });

  it('transmet le message et le code métier d’une erreur 409', async () => {
    fetchMock.mockResolvedValue(json({ message: 'Redondance', code: 'REDUNDANCY_BLOCKED' }, 409));

    const error = await apiFetch('/api/x').catch((e: unknown) => e);

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 409, message: 'Redondance', code: 'REDUNDANCY_BLOCKED' });
  });

  it('donne un message lisible pour un 403 sans corps', async () => {
    fetchMock.mockResolvedValue(new Response('', { status: 403 }));

    await expect(apiFetch('/api/x')).rejects.toThrow('Action non autorisée pour votre rôle');
  });

  it('signale la fin de session sur un 401 avec jeton, pas sans jeton', async () => {
    const onUnauthorized = vi.fn();
    bus.addEventListener(UNAUTHORIZED_EVENT, onUnauthorized);
    fetchMock.mockImplementation(async () => new Response('', { status: 401 }));

    await apiFetch('/api/x').catch(() => undefined);
    expect(onUnauthorized).not.toHaveBeenCalled();

    await apiFetch('/api/x', {}, 'expiré').catch(() => undefined);
    expect(onUnauthorized).toHaveBeenCalledOnce();
  });
});

describe('loginRequest', () => {
  it('retombe sur le thème clair si le serveur envoie une valeur inconnue', async () => {
    fetchMock.mockResolvedValue(json({ token: 't', id: 1, email: 'a@b.c', fullName: 'A', roles: [], theme: 'X' }));

    await expect(loginRequest('a@b.c', 'x')).resolves.toMatchObject({ token: 't', theme: 'LIGHT' });
  });
});
