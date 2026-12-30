import type { ProviderModelConfig } from "@earendil-works/pi-coding-agent";

type ChatModelConfig = Extract<ProviderModelConfig, { type?: "chat" }>;
type JsonObject = Record<string, unknown>;

/** Used only when the catalog has no value (the API sends `null` for unknown specs). */
export const DEFAULT_CONTEXT_WINDOW = 128_000;
export const DEFAULT_MAX_TOKENS = 16_384;

const THINKING_LEVELS = ["minimal", "low", "medium", "high", "xhigh", "max"] as const;

function isObject(value: unknown): value is JsonObject {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}

function positive(value: unknown): number | undefined {
	return typeof value === "number" && Number.isFinite(value) && value > 0 ? value : undefined;
}

/** Prices are decimal strings in USD per million tokens, the unit Pi uses. */
function price(...values: unknown[]): number {
	for (const value of values) {
		const n = typeof value === "string" && value.trim() !== "" ? Number(value) : value;
		if (typeof n === "number" && Number.isFinite(n) && n >= 0) return n;
	}
	return 0;
}

function strings(value: unknown): string[] {
	return Array.isArray(value) ? value.filter((v): v is string => typeof v === "string") : [];
}

/** Efforts come as plain names or as `{ effort }` objects. */
function reasoningEfforts(entry: JsonObject): string[] {
	const names = strings(entry.reasoning_efforts);
	if (names.length > 0 || !Array.isArray(entry.supported_reasoning_levels)) return names;
	return strings(entry.supported_reasoning_levels.map((level) => (isObject(level) ? level.effort : level)));
}

/** Offer only the efforts the catalog lists; with no list, keep Pi's defaults. */
function thinkingLevelMap(efforts: string[]): ChatModelConfig["thinkingLevelMap"] {
	if (efforts.length === 0) return undefined;
	const map: NonNullable<ChatModelConfig["thinkingLevelMap"]> = {};
	for (const level of THINKING_LEVELS) map[level] = efforts.includes(level) ? level : null;
	return map;
}

/** Convert one `/v1/models` entry. Returns undefined for anything Pi cannot chat with. */
export function toPiModel(entry: unknown): ChatModelConfig | undefined {
	if (!isObject(entry) || typeof entry.id !== "string" || entry.id === "") return undefined;
	if (entry.type === "image" || entry.type === "video") return undefined;
	const capabilities = isObject(entry.capabilities) ? entry.capabilities : {};
	if (capabilities.tools === false) return undefined;

	const pricing = isObject(entry.pricing) ? entry.pricing : {};
	const contextWindow = positive(entry.context_length) ?? DEFAULT_CONTEXT_WINDOW;
	const maxTokens = Math.min(positive(entry.max_output_tokens) ?? DEFAULT_MAX_TOKENS, contextWindow);
	const efforts = reasoningEfforts(entry);
	const vision = capabilities.vision === true || strings(entry.input_modalities).includes("image");
	const levels = thinkingLevelMap(efforts);

	return {
		type: "chat",
		id: entry.id,
		name: typeof entry.display_name === "string" && entry.display_name ? entry.display_name : entry.id,
		reasoning: capabilities.reasoning === true || entry.reasoning === true || efforts.length > 0,
		...(levels && { thinkingLevelMap: levels }),
		input: vision ? ["text", "image"] : ["text"],
		cost: {
			input: price(pricing.input),
			output: price(pricing.output),
			cacheRead: price(pricing.cached_input, pricing.input),
			// The API publishes no cache-write price, so it counts as normal input.
			cacheWrite: price(pricing.input),
		},
		contextWindow,
		maxTokens,
	};
}

export function parseCatalog(body: unknown): ChatModelConfig[] {
	if (!isObject(body) || !Array.isArray(body.data)) {
		throw new Error("Quebra-Galho: unexpected response from /v1/models.");
	}
	return body.data.map(toPiModel).filter((model) => model !== undefined);
}

export async function fetchCatalog(baseUrl: string, apiKey: string, signal: AbortSignal): Promise<ChatModelConfig[]> {
	const response = await fetch(`${baseUrl.replace(/\/+$/, "")}/models`, {
		headers: { Authorization: `Bearer ${apiKey}`, Accept: "application/json" },
		signal,
	}).catch((error: unknown) => {
		if (signal.aborted) throw error;
		throw new Error("Quebra-Galho: could not reach the API. Check your connection.", { cause: error });
	});
	if (!response.ok) {
		await response.body?.cancel();
		const hint = response.status === 401 ? " Check your API key: https://app.quebragalho.dev/api-keys" : "";
		throw new Error(`Quebra-Galho: /v1/models returned HTTP ${response.status}.${hint}`);
	}
	return parseCatalog(await response.json());
}
