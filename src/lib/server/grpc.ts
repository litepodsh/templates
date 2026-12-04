import path from 'node:path';
import * as grpc from '@grpc/grpc-js';
import * as protoLoader from '@grpc/proto-loader';
import type { TemplateDetail, TemplateSummary } from '../types';

/** What the gRPC service reads; `hooks.server.ts` wires it to the same functions as the REST routes. */
export type GrpcCatalog = {
	list(input: { query?: string; category: string[]; arch: string[]; limit?: number }): Promise<TemplateSummary[]>;
	get(id: string): Promise<TemplateDetail | null>;
	/** Ids to hide from a client lacking some of these capabilities (see the REST feature gates). */
	hidden(features: Set<string>): Promise<Set<string>>;
	allowSearch(client: string): Promise<{ allowed: true } | { allowed: false; retryAfterSeconds: number }>;
};

const MAX_LIMIT = 100;
export const PROTO_PATH = path.resolve(process.cwd(), 'proto/templates/v1/catalog.proto');

/** camelCase fields line up with `TemplateSummary` (`appVersion`, `requiresHttps`, …). */
export function loadCatalogProto(protoPath = PROTO_PATH) {
	const definition = protoLoader.loadSync(protoPath, { arrays: true, longs: Number, oneofs: true });
	const root = grpc.loadPackageDefinition(definition) as unknown as {
		templates: { v1: { CatalogService: grpc.ServiceClientConstructor } };
	};
	return root.templates.v1.CatalogService;
}

function features(values: string[] | undefined): Set<string> {
	return new Set((values ?? []).flatMap((value) => value.split(',')).map((value) => value.trim()));
}

// shortcut: rate-limits by peer address; behind a proxy every client shares one bucket.
// Read a forwarded header once a trusted proxy fronts the gRPC port.
function clientOf(call: grpc.ServerUnaryCall<unknown, unknown>): string {
	const peer = call.getPeer().replace(/^ipv[46]:/, '');
	return peer.startsWith('[') ? peer.slice(1, peer.indexOf(']')) : peer.replace(/:\d+$/, '');
}

type Failure = { code: grpc.status; details: string };
function unary<Req, Res>(handler: (call: grpc.ServerUnaryCall<Req, Res>) => Promise<Res | Failure>) {
	return (call: grpc.ServerUnaryCall<Req, Res>, callback: grpc.sendUnaryData<Res>) => {
		handler(call).then(
			(result) =>
				result && typeof result === 'object' && 'code' in result && 'details' in result
					? callback(result as Failure)
					: callback(null, result as Res),
			(error) => {
				console.error('[grpc]', error);
				callback({ code: grpc.status.INTERNAL, details: 'Internal error' });
			},
		);
	};
}

type ListRequest = { query?: string; category?: string[]; arch?: string[]; limit?: number; features?: string[] };
type GetRequest = { id?: string; features?: string[] };

export function createGrpcServer(catalog: GrpcCatalog): grpc.Server {
	const server = new grpc.Server();
	server.addService(loadCatalogProto().service, {
		ListTemplates: unary<ListRequest, { templates: TemplateSummary[] }>(async (call) => {
			const { query: rawQuery, category = [], arch = [], limit: rawLimit } = call.request;
			const query = rawQuery?.trim() || undefined;
			const limit = rawLimit || undefined;
			if (limit !== undefined && limit > MAX_LIMIT) {
				return { code: grpc.status.INVALID_ARGUMENT, details: `limit must be between 1 and ${MAX_LIMIT}` };
			}
			if (query || category.length > 0 || arch.length > 0) {
				const result = await catalog.allowSearch(clientOf(call));
				if (!result.allowed) {
					return {
						code: grpc.status.RESOURCE_EXHAUSTED,
						details: `Too many searches. Try again in ${result.retryAfterSeconds} seconds.`,
					};
				}
			}
			const hidden = await catalog.hidden(features(call.request.features));
			const templates = await catalog.list({ query, category, arch, limit });
			return { templates: templates.filter((template) => !hidden.has(template.id)) };
		}),
		GetTemplate: unary<GetRequest, object>(async (call) => {
			const id = call.request.id ?? '';
			const template = await catalog.get(id);
			const hidden = template ? await catalog.hidden(features(call.request.features)) : null;
			if (!template || hidden?.has(template.id)) {
				return { code: grpc.status.NOT_FOUND, details: `Template "${id}" not found` };
			}
			const { manifest, compose, env, setup, ...summary } = template;
			return { template: summary, manifest, compose, env, setup };
		}),
	});
	return server;
}

/** Plaintext gRPC; put TLS in front (Caddy `h2c`) when exposing it publicly. */
export function startGrpcServer(catalog: GrpcCatalog, port: number, host = '0.0.0.0') {
	const server = createGrpcServer(catalog);
	return new Promise<{ server: grpc.Server; port: number }>((resolve, reject) =>
		server.bindAsync(`${host}:${port}`, grpc.ServerCredentials.createInsecure(), (error, bound) =>
			error ? reject(error) : resolve({ server, port: bound }),
		),
	);
}
