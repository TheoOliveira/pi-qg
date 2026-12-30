import type { ExtensionAPI, ProviderModelConfig } from "@earendil-works/pi-coding-agent";
import { fetchCatalog } from "./models.ts";

const PROVIDER_ID = "quebragalho";
const DEFAULT_BASE_URL = "https://api.quebragalho.dev/v1";
const CONVERSATION_HEADER = "X-QG-Conversation-ID";

export default function quebraGalho(pi: ExtensionAPI) {
	const baseUrl = process.env.QUEBRAGALHO_BASE_URL || DEFAULT_BASE_URL;

	pi.registerProvider(PROVIDER_ID, {
		name: "Quebra-Galho",
		baseUrl,
		apiKey: "$QUEBRAGALHO_API_KEY",
		api: "openai-completions",
		models: [],
		async refreshModels(context) {
			const key = context.credential?.type === "api_key" ? context.credential.key : undefined;
			if (!context.allowNetwork || !key) {
				return [...(context.stored?.models ?? [])] as ProviderModelConfig[];
			}
			const models = (await fetchCatalog(baseUrl, key, context.signal)).map((model) => ({
				...model,
				compat: { supportsStore: false, maxTokensField: "max_tokens" as const },
			}));
			// The store keeps full models, so the next start (or `pi -p`) has the catalog without a request.
			await context.publish({
				persist: {
					models: models.map((model) => ({
						...model,
						api: "openai-completions" as const,
						provider: PROVIDER_ID,
						baseUrl,
					})),
					checkedAt: Date.now(),
				},
			});
			return models;
		},
	});

	// A stable conversation ID keeps Quebra-Galho's prompt cache warm, which lowers the cost.
	pi.on("before_provider_headers", (event, ctx) => {
		if (ctx.model?.provider === PROVIDER_ID) {
			event.headers[CONVERSATION_HEADER] = ctx.sessionManager.getSessionId();
		}
	});

	pi.registerCommand("qg", {
		description: "Refresh the Quebra-Galho model catalog",
		handler: async (_args, ctx) => {
			const auth = await ctx.modelRegistry.getProviderAuth(PROVIDER_ID).catch(() => undefined);
			if (!auth) {
				ctx.ui.notify(
					"No Quebra-Galho API key. Run /login, or set QUEBRAGALHO_API_KEY. Keys: https://app.quebragalho.dev/api-keys",
					"warning",
				);
				return;
			}
			const result = await ctx.modelRegistry.refresh({
				providers: [PROVIDER_ID],
				allowNetwork: true,
				force: true,
				signal: AbortSignal.timeout(15_000),
			});
			const error = result.errors.get(PROVIDER_ID);
			if (error || result.aborted) {
				ctx.ui.notify(error?.message ?? "Quebra-Galho: the catalog request timed out.", "error");
				return;
			}
			const count = ctx.modelRegistry.getAll().filter((model) => model.provider === PROVIDER_ID).length;
			ctx.ui.notify(`Quebra-Galho: ${count} model${count === 1 ? "" : "s"} available. Pick one with /model.`, "info");
		},
	});
}
