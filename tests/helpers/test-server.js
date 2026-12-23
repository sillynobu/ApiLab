import http from 'node:http';
import net from 'node:net';

/**
 * Start a local HTTP server with deterministic routes for tests.
 * It binds only to 127.0.0.1 and uses an OS-assigned port.
 */
export async function startTestServer() {
  const state = {
    requests: [],
    activeHold: 0,
    maxActiveHold: 0,
  };

  const server = http.createServer((request, response) => {
    state.requests.push({
      method: request.method,
      url: request.url,
      headers: request.headers,
    });

    const url = new URL(request.url ?? '/', 'http://127.0.0.1');

    switch (url.pathname) {
      case '/ok': {
        response.writeHead(200, 'OK', { 'content-type': 'text/plain' });
        response.end('ok');
        break;
      }

      case '/created': {
        response.writeHead(201, 'Created', {
          'content-type': 'text/plain',
        });
        response.end('created');
        break;
      }

      case '/no-content': {
        response.writeHead(204, 'No Content');
        response.end();
        break;
      }

      case '/not-found': {
        response.writeHead(404, 'Not Found', {
          'content-type': 'text/plain',
        });
        response.end('missing');
        break;
      }

      case '/teapot': {
        response.writeHead(418, "I'm a Teapot", {
          'content-type': 'text/plain',
        });
        response.end('teapot');
        break;
      }

      case '/server-error': {
        response.writeHead(500, 'Internal Server Error', {
          'content-type': 'text/plain',
        });
        response.end('boom');
        break;
      }

      case '/redirect': {
        response.writeHead(302, 'Found', { location: '/ok' });
        response.end();
        break;
      }

      case '/redirect-chain': {
        response.writeHead(302, 'Found', { location: '/redirect' });
        response.end();
        break;
      }

      case '/redirect-to-missing': {
        response.writeHead(301, 'Moved Permanently', {
          location: '/not-found',
        });
        response.end();
        break;
      }

      case '/redirect-loop': {
        response.writeHead(302, 'Found', { location: '/redirect-loop' });
        response.end();
        break;
      }

      case '/slow': {
        const timer = setTimeout(() => {
          if (!response.destroyed) {
            response.writeHead(200, 'OK', {
              'content-type': 'text/plain',
            });
            response.end('slow');
          }
        }, 1000);
        response.on('close', () => clearTimeout(timer));
        break;
      }

      case '/stream': {
        response.writeHead(200, 'OK', {
          'content-type': 'text/plain',
        });
        response.write('partial');
        const interval = setInterval(() => {
          if (!response.destroyed) {
            response.write('.');
          }
        }, 50);
        interval.unref();
        response.on('close', () => clearInterval(interval));
        break;
      }

      case '/hold': {
        state.activeHold += 1;
        state.maxActiveHold = Math.max(
          state.maxActiveHold,
          state.activeHold,
        );

        let finished = false;
        const finish = () => {
          if (!finished) {
            finished = true;
            state.activeHold -= 1;
          }
        };

        const timer = setTimeout(() => {
          if (!response.destroyed) {
            response.writeHead(200, 'OK', {
              'content-type': 'text/plain',
            });
            response.end('held');
          }
          finish();
        }, 100);

        response.on('close', () => {
          clearTimeout(timer);
          finish();
        });
        break;
      }

      default: {
        response.writeHead(404, 'Not Found', {
          'content-type': 'text/plain',
        });
        response.end('not found');
      }
    }
  });

  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });

  const address = server.address();
  const baseUrl = `http://127.0.0.1:${address.port}`;

  return {
    baseUrl,
    port: address.port,
    state,
    async close() {
      if (typeof server.closeAllConnections === 'function') {
        server.closeAllConnections();
      }
      await new Promise((resolve) => server.close(() => resolve()));
    },
  };
}

export async function withTestServer(callback) {
  const server = await startTestServer();
  try {
    return await callback(server);
  } finally {
    await server.close();
  }
}

export async function getUnusedPort() {
  const server = net.createServer();
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  const { port } = server.address();
  await new Promise((resolve) => server.close(() => resolve()));
  return port;
}
