import { once } from 'node:events';
import express from 'express';
import { afterAll, beforeAll, beforeEach, expect, test, vi } from 'vitest';
import { exchangeToken } from './auth/auth-middleware.js';

vi.mock('./auth/auth-middleware.js', () => ({
    validateAccessToken: (req, _res, next) => {
        req.auth = { token: 'test-token' };
        next();
    },
    exchangeToken: vi.fn().mockResolvedValue('test-obo-token'),
}));

vi.mock('./dekorator.js', () => ({ getHtmlWithDekorator: vi.fn() }));

const apiOrigin = 'https://farskapsportal-api.example.invalid';
const request = globalThis.fetch;
const fetchUpstream = vi.fn();
let server;
let origin;

beforeAll(async () => {
    vi.stubEnv('FARSKAPSPORTAL_API_URL', apiOrigin);
    vi.stubGlobal('fetch', fetchUpstream);

    const listen = express.application.listen;
    vi.spyOn(express.application, 'listen').mockImplementation(function () {
        server = listen.call(this, 0, '127.0.0.1');
        return server;
    });

    await import('./server.js');
    if (!server.listening) await once(server, 'listening');
    origin = `http://127.0.0.1:${server.address().port}`;
});

beforeEach(() => {
    exchangeToken.mockClear();
    fetchUpstream.mockReset().mockImplementation(() => new Response('test document'));
});

afterAll(async () => {
    if (server?.listening) {
        await new Promise((resolve, reject) =>
            server.close((error) => (error ? reject(error) : resolve())),
        );
    }
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
});

test('henter dokumentet når erklærings-ID-en er numerisk', async () => {
    const response = await request(`${origin}/api/farskapserklaering/123/dokument`);

    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toBe('application/pdf');
    expect(await response.text()).toBe('test document');
    expect(fetchUpstream).toHaveBeenCalledExactlyOnceWith(
        `${apiOrigin}/api/v1/farskapsportal/farskapserklaering/123/dokument`,
        expect.objectContaining({ method: 'get' }),
    );
});

test.each(['abc', '0', '2147483648'])(
    'avviser ugyldig erklærings-ID %s uten tokenbytte eller API-kall',
    async (erklaeringId) => {
        const response = await request(`${origin}/api/farskapserklaering/${erklaeringId}/dokument`);
        await response.body?.cancel();

        expect({
            status: response.status,
            tokenbytter: exchangeToken.mock.calls.length,
            apiKall: fetchUpstream.mock.calls.length,
        }).toEqual({ status: 400, tokenbytter: 0, apiKall: 0 });
    },
);
