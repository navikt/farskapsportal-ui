import express from 'express';
import compression from 'compression';
import { getHtmlWithDekorator } from './dekorator.js';
import * as headers from './headers.js';
import { validateAccessToken, exchangeToken } from './auth/auth-middleware.js';

const buildPath = '../build';
const apiUrl = `${process.env.FARSKAPSPORTAL_API_URL}/api/v1/farskapsportal`;
const MAX_JAVA_INT = 2 ** 31 - 1;
const app = express();
const parserErrorStatuses = {
    'charset.unsupported': 415,
    'encoding.unsupported': 415,
    'entity.parse.failed': 400,
    'entity.too.large': 413,
    'entity.verify.failed': 403,
    'request.aborted': 400,
    'request.size.invalid': 400,
    'stream.encoding.set': 500,
    'stream.not.readable': 500,
};

app.use(express.text());
headers.setup(app);

app.set('trust proxy', 1);
app.use(compression());

// Parse application/json
app.use(express.json());
app.use((req, res, next) => {
    res.removeHeader('X-Powered-By');
    res.set('X-Frame-Options', 'SAMEORIGIN');
    res.set('X-XSS-Protection', '1; mode=block');
    res.set('X-Content-Type-Options', 'nosniff');
    res.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    next();
});

// Static files
app.use(express.static(buildPath, { index: false }));

app.get('/', (req, res) => res.redirect('/nb/oversikt'));
app.get('/nb', (req, res) => res.redirect('/nb/oversikt'));
app.get('/nn', (req, res) => res.redirect('/nn/oversikt'));
app.get('/en', (req, res) => res.redirect('/en/oversikt'));

// Nais functions
app.get(['/internal/isAlive', '/internal/isReady'], (req, res) => res.sendStatus(200));

// Api calls
app.get('/api/brukerinformasjon', validateAccessToken, async (req, res) => {
    try {
        const oboToken = await exchangeToken(req.auth.token);

        const response = await fetch(`${apiUrl}/brukerinformasjon`, {
            method: 'get',
            headers: {
                Authorization: `Bearer ${oboToken}`,
            },
        });
        const json = await response.json();
        res.status(response.status).send(json);
    } catch (error) {
        console.log(`Error while calling api: ${error}`);
        res.sendStatus(500);
    }
});

app.post('/api/personopplysninger/far', validateAccessToken, async (req, res) => {
    try {
        const oboToken = await exchangeToken(req.auth.token);
        const response = await fetch(`${apiUrl}/personopplysninger/far`, {
            method: 'post',
            headers: {
                Authorization: `Bearer ${oboToken}`,
                'Content-Type': 'application/json;charset=UTF-8',
            },
            body: JSON.stringify(req.body),
        });

        if (response.status === 200) {
            res.sendStatus(response.status);
        } else {
            const json = await response.json();
            res.status(response.status).send(json);
        }
    } catch (error) {
        console.log(`Error while calling api: ${error}`);
        res.sendStatus(500);
    }
});

app.post('/api/farskapserklaering/ny', validateAccessToken, async (req, res) => {
    try {
        const oboToken = await exchangeToken(req.auth.token);
        const response = await fetch(`${apiUrl}/farskapserklaering/ny`, {
            method: 'post',
            headers: {
                Authorization: `Bearer ${oboToken}`,
                'Content-Type': 'application/json;charset=UTF-8',
            },
            body: JSON.stringify(req.body),
        });

        const json = await response.json();
        res.status(response.status).send(json);
    } catch (error) {
        console.log(`Error while calling api: ${error}`);
        res.sendStatus(500);
    }
});

app.put('/api/farskapserklaering/redirect', validateAccessToken, async (req, res) => {
    try {
        const oboToken = await exchangeToken(req.auth.token);
        const response = await fetch(
            req.query.id_farskapserklaering
                ? `${apiUrl}/farskapserklaering/redirect?id_farskapserklaering=${req.query.id_farskapserklaering}&status_query_token=${req.query.status_query_token}`
                : `${apiUrl}/farskapserklaering/redirect?status_query_token=${req.query.status_query_token}`,
            {
                method: 'put',
                headers: {
                    Authorization: `Bearer ${oboToken}`,
                },
            },
        );
        const json = await response.json();
        res.status(response.status).send(json);
    } catch (error) {
        console.log(`Error while calling api: ${error}`);
        res.sendStatus(500);
    }
});

app.post('/api/redirect-url/ny', validateAccessToken, async (req, res) => {
    try {
        const oboToken = await exchangeToken(req.auth.token);
        const response = await fetch(
            `${apiUrl}/redirect-url/ny?id_farskapserklaering=${req.query.id_farskapserklaering}`,
            {
                method: 'post',
                headers: {
                    Authorization: `Bearer ${oboToken}`,
                },
            },
        );
        const text = await response.text();
        res.status(response.status).send(text);
    } catch (error) {
        console.log(`Error while calling api: ${error}`);
        res.sendStatus(500);
    }
});

app.put('/api/farskapserklaering/oppdatere', validateAccessToken, async (req, res) => {
    try {
        const oboToken = await exchangeToken(req.auth.token);
        const response = await fetch(`${apiUrl}/farskapserklaering/oppdatere`, {
            method: 'put',
            headers: {
                Authorization: `Bearer ${oboToken}`,
                'Content-Type': 'application/json;charset=UTF-8',
            },
            body: JSON.stringify(req.body),
        });

        const json = await response.json();
        res.status(response.status).send(json);
    } catch (error) {
        console.log(`Error while calling api: ${error}`);
        res.sendStatus(500);
    }
});

app.get('/api/farskapserklaering/:erklaeringId/dokument', validateAccessToken, async (req, res) => {
    const { erklaeringId } = req.params;
    if (!/^[1-9][0-9]{0,9}$/.test(erklaeringId) || Number(erklaeringId) > MAX_JAVA_INT) {
        return res.sendStatus(400);
    }

    try {
        const oboToken = await exchangeToken(req.auth.token);
        const response = await fetch(`${apiUrl}/farskapserklaering/${erklaeringId}/dokument`, {
            method: 'get',
            headers: {
                Authorization: `Bearer ${oboToken}`,
            },
        });
        const buffer = Buffer.from(await response.arrayBuffer());
        res.contentType('application/pdf');
        res.status(response.status).send(buffer);
    } catch (error) {
        console.log(`Error while calling api: ${error}`);
        res.sendStatus(500);
    }
});

// Match everything except internal og static
app.use(/^(?!.*\/(internal|static)\/).*$/, (req, res) =>
    getHtmlWithDekorator(`${buildPath}/index.html`)
        .then((html) => {
            res.send(
                html
                    .replace('{{{NAIS_APP_NAME}}}', process.env.NAIS_APP_NAME ?? '')
                    .replace('{{{NAIS_TEAM}}}', process.env.NAIS_TEAM ?? '')
                    .replace('{{{NAIS_NAMESPACE}}}', process.env.NAIS_NAMESPACE ?? '')
                    .replace('{{{NAIS_CLUSTER_NAME}}}', process.env.NAIS_CLUSTER_NAME ?? '')
                    .replace('{{{NAIS_APP_IMAGE_TAG}}}', resolveImageTag()),
            );
        })
        .catch((e) => {
            const error = `Failed to get decorator: ${e}`;
            console.error(error);
            res.status(500).send(error);
        }),
);

app.use((error, _req, res, next) => {
    const status = Object.hasOwn(parserErrorStatuses, error.type)
        ? parserErrorStatuses[error.type]
        : undefined;
    if (status) {
        console.error('Request body parsing failed', { type: error.type, status });
        return res.sendStatus(status);
    }
    next(error);
});

const port = process.env.PORT || 8080;
app.listen(port, () => console.log(`App listening on port: ${port}`));

process.on('SIGTERM', () => setTimeout(() => console.log('Har sovet i 30 sekunder'), 30000));

const resolveImageTag = () => {
    const imageRef = process.env.NAIS_APP_IMAGE ?? '';
    const imageWithoutDigest = imageRef.split('@')[0];
    return imageWithoutDigest.includes(':')
        ? (imageWithoutDigest.split(':').at(-1) ?? '')
        : imageWithoutDigest;
};
