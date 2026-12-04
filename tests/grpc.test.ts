import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import * as grpc from '@grpc/grpc-js';
import { loadCatalogProto, startGrpcServer, type GrpcCatalog } from '../src/lib/server/grpc';
import type { TemplateDetail, TemplateSummary } from '../src/lib/types';

const mailpit: TemplateSummary = {
	id: 'mailpit',
	name: 'Mailpit',
	description: 'Email testing',
	version: '1.27',
	appVersion: '1.27.0',
	categories: ['email'],
	tags: ['smtp'],
	platforms: ['linux/amd64', 'linux/arm64'],
	icon: { path: '/api/v1/templates/mailpit/icon', contentType: 'image/svg+xml' },
	license: 'MIT',
	ports: [{ container: 8025, description: 'Web UI', primary: true }],
	requiresHttps: false,
	urlPersisted: false,
	ui: '/api/v1/templates/mailpit',
};
const marked: TemplateSummary = { ...mailpit, id: 'marked', name: 'Marked', platforms: ['linux/amd64'] };
const detail: TemplateDetail = {
	...mailpit,
	manifest: { filename: 'template.toml', content: '[template]\nid = "mailpit"\n' },
	compose: { filename: 'compose.yml', content: 'services: {}\n' },
	env: null,
	setup: { filename: 'setup.md', content: '# Setup ✓' },
};

let searches = 0;
const catalog: GrpcCatalog = {
	list: async ({ query, arch }) =>
		[mailpit, marked].filter(
			(t) => (!query || t.id.includes(query)) && (arch.length === 0 || t.platforms.some((p) => arch.includes(p.split('/')[1]))),
		),
	get: async (id) => (id === 'mailpit' ? detail : null),
	hidden: async (features) => new Set(features.has('domain-markers') ? [] : ['marked']),
	allowSearch: async () => (++searches > 3 ? { allowed: false, retryAfterSeconds: 9 } : { allowed: true }),
};

let server: grpc.Server;
let client: grpc.Client & Record<string, Function>;
function call<T>(method: string, request: object): Promise<T> {
	return new Promise((resolve, reject) =>
		client[method](request, (error: grpc.ServiceError | null, response: T) => (error ? reject(error) : resolve(response))),
	);
}

beforeAll(async () => {
	const started = await startGrpcServer(catalog, 0, '127.0.0.1');
	server = started.server;
	const CatalogService = loadCatalogProto();
	client = new CatalogService(`127.0.0.1:${started.port}`, grpc.credentials.createInsecure()) as never;
});
afterAll(() => {
	client.close();
	server.forceShutdown();
});

describe('gRPC CatalogService', () => {
	test('lists templates with platforms, hiding gated ones', async () => {
		const gated = await call<{ templates: TemplateSummary[] }>('ListTemplates', {});
		expect(gated.templates.map((t) => t.id)).toEqual(['mailpit']);

		const all = await call<{ templates: TemplateSummary[] }>('ListTemplates', { features: ['domain-markers,host-network'] });
		expect(all.templates.map((t) => t.id)).toEqual(['mailpit', 'marked']);
		expect(all.templates[0]).toMatchObject({
			platforms: ['linux/amd64', 'linux/arm64'],
			appVersion: '1.27.0',
			icon: { path: '/api/v1/templates/mailpit/icon', contentType: 'image/svg+xml' },
			ports: [{ container: 8025, description: 'Web UI', primary: true }],
		});
	});

	test('filters by architecture', async () => {
		const arm = await call<{ templates: TemplateSummary[] }>('ListTemplates', { arch: ['arm64'], features: ['domain-markers'] });
		expect(arm.templates.map((t) => t.id)).toEqual(['mailpit']);
	});

	test('returns a template with its files as plain text', async () => {
		const response = await call<{ template: TemplateSummary; compose: { content: string }; setup: { content: string }; env?: unknown }>(
			'GetTemplate',
			{ id: 'mailpit' },
		);
		expect(response.template.id).toBe('mailpit');
		expect(response.compose.content).toBe('services: {}\n');
		expect(response.setup.content).toBe('# Setup ✓');
		expect(response.env).toBeFalsy();
	});

	test('maps errors to gRPC status codes', async () => {
		await expect(call('GetTemplate', { id: 'nope' })).rejects.toMatchObject({ code: grpc.status.NOT_FOUND });
		await expect(call('GetTemplate', { id: 'marked' })).rejects.toMatchObject({ code: grpc.status.NOT_FOUND });
		await expect(call('ListTemplates', { limit: 101 })).rejects.toMatchObject({ code: grpc.status.INVALID_ARGUMENT });
		searches = 3;
		await expect(call('ListTemplates', { query: 'mail' })).rejects.toMatchObject({ code: grpc.status.RESOURCE_EXHAUSTED });
	});
});
