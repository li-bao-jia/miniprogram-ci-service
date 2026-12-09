const assert = require('node:assert/strict');
const {once} = require('node:events');
const http = require('node:http');
const {before, after, test} = require('node:test');
const app = require('../src/app');

let server;
let baseUrl;

before(async () => {
    server = http.createServer(app);
    server.listen(0, '127.0.0.1');
    await once(server, 'listening');
    baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
    if (server && server.listening) {
        await new Promise((resolve, reject) => {
            server.close(error => error ? reject(error) : resolve());
        });
    }
});

test('health check reports a running HTTP service', async () => {
    const response = await fetch(`${baseUrl}/health`);
    assert.equal(response.status, 200);
    assert.equal((await response.json()).state, true);
});

test('preview reports unfinished functionality instead of success', async () => {
    const response = await fetch(`${baseUrl}/preview`, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: '{}'
    });
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), {
        state: false,
        message: '功能完善中',
        data: {}
    });
});

test('upload without required fields returns a business failure', async () => {
    const response = await fetch(`${baseUrl}/upload`, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: '{}'
    });
    assert.equal(response.status, 200);
    const result = await response.json();
    assert.equal(result.state, false);
    assert.equal(result.message, '无效的项目类型');
});
