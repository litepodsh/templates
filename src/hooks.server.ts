import { validateCache } from '$lib/server/dragonfly';
import {
	getTemplate,
	listTemplates,
	templatesUsingDomainMarkers,
	templatesUsingHostNetwork,
} from '$lib/server/catalog';
import { startGrpcServer, type GrpcCatalog } from '$lib/server/grpc';
import {
	consumeSearchRateLimit,
	isSearchRateLimitAllowlisted,
	logSearchRateLimitAllowlist,
} from '$lib/server/search-rate-limit';
import { findCachedTemplates } from '$lib/server/template-search-cache';

const routeModules = import.meta.glob('./routes/api/v1/**/+server.ts', { eager: true });

/** Same data, feature gates and search limit as the REST routes under /api/v1/templates. */
const grpcCatalog: GrpcCatalog = {
	list: ({ query, category, arch, limit }) =>
		!query && category.length === 0 && arch.length === 0
			? listTemplates()
			: findCachedTemplates({ query, category, arch, limit }),
	get: getTemplate,
	hidden: async (features) => {
		const hidden = new Set<string>();
		if (!features.has('domain-markers')) for (const id of await templatesUsingDomainMarkers()) hidden.add(id);
		if (!features.has('host-network')) for (const id of await templatesUsingHostNetwork()) hidden.add(id);
		return hidden;
	},
	allowSearch: (client) =>
		isSearchRateLimitAllowlisted({ request: new Request('http://grpc.invalid') }, client)
			? Promise.resolve({ allowed: true })
			: consumeSearchRateLimit('api', client),
};

/** Dev re-runs `init` on hook reloads; keep the first gRPC server instead of failing on the busy port. */
const grpcStarted = globalThis as typeof globalThis & { __templatesGrpc?: boolean };

/** Logs runtime configuration and validates the cache once, before the server handles requests. */
export const init = () => {
	logSearchRateLimitAllowlist();
	void validateCache();
	if (grpcStarted.__templatesGrpc) return;
	grpcStarted.__templatesGrpc = true;
	const port = Number(process.env.GRPC_PORT ?? 50051);
	startGrpcServer(grpcCatalog, port).then(
		({ port }) => console.info(`[grpc] listening on :${port}`),
		(error) => console.error(`[grpc] could not listen on :${port}; REST keeps working.`, error),
	);
};
