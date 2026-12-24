import test from 'node:test';
import assert from 'node:assert/strict';
import { createSmokeServer } from './smoke-server.mjs';

async function withServer(options, callback) {
	const server = createSmokeServer(options);
	await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
	const baseUrl = `http://127.0.0.1:${server.address().port}`;
	try {
		await callback(baseUrl);
	} finally {
		await new Promise((resolve) => server.close(resolve));
	}
}

test('GET /health returns status without test output', async () => {
	await withServer({ runJob: async () => ({ status: 'passed' }) }, async (baseUrl) => {
		const response = await fetch(`${baseUrl}/health`);
		assert.equal(response.status, 200);
		const body = await response.json();
		assert.equal(body.ok, true);
		assert.equal(typeof body.running, 'boolean');
		assert.equal('output' in body.lastRun, false);
	});
});

test('POST /run rejects a missing bearer token without starting a test', async () => {
	let called = false;
	await withServer({ runToken: 'expected-token', runJob: async () => { called = true; return { status: 'passed' }; } }, async (baseUrl) => {
		const response = await fetch(`${baseUrl}/run`, { method: 'POST' });
		assert.equal(response.status, 401);
		assert.equal(called, false);
	});
});

test('POST /run rejects an incorrect bearer token without starting a test', async () => {
	let called = false;
	await withServer({ runToken: 'expected-token', runJob: async () => { called = true; return { status: 'passed' }; } }, async (baseUrl) => {
		const response = await fetch(`${baseUrl}/run`, { method: 'POST', headers: { Authorization: 'Bearer wrong-token' } });
		assert.equal(response.status, 401);
		assert.equal(called, false);
	});
});

test('POST /run is disabled when no trigger token is configured', async () => {
	let called = false;
	await withServer({ runToken: '', runJob: async () => { called = true; return { status: 'passed' }; } }, async (baseUrl) => {
		const response = await fetch(`${baseUrl}/run`, { method: 'POST', headers: { Authorization: 'Bearer anything' } });
		assert.equal(response.status, 503);
		assert.equal(called, false);
	});
});

test('POST /run accepts the configured bearer token', async () => {
	let calls = 0;
	const result = { status: 'passed', code: 0, output: 'private test output', finishedAt: '2026-12-24T00:00:00.000Z' };
	await withServer({ runToken: 'expected-token', runJob: async () => { calls++; return result; } }, async (baseUrl) => {
		const response = await fetch(`${baseUrl}/run`, { method: 'POST', headers: { Authorization: 'Bearer expected-token' } });
		assert.equal(response.status, 200);
		assert.deepEqual(await response.json(), result);
		assert.equal(calls, 1);
	});
});
