import assert from "node:assert/strict";
import { test } from "node:test";
import { DEFAULT_CONTEXT_WINDOW, DEFAULT_MAX_TOKENS, parseCatalog, toPiModel } from "../extensions/models.ts";

test("maps a full catalog entry", () => {
	const model = toPiModel({
		id: "example-model",
		display_name: "Example Model",
		context_length: 1_000_000,
		max_output_tokens: 64_000,
		capabilities: { tools: true, vision: true, reasoning: true },
		reasoning_efforts: ["low", "high"],
		pricing: { currency: "USD", input: "0.25", output: "1.25", cached_input: "0.025" },
	});
	assert.ok(model);
	assert.equal(model.name, "Example Model");
	assert.equal(model.reasoning, true);
	assert.equal(model.contextWindow, 1_000_000);
	assert.equal(model.maxTokens, 64_000);
	assert.deepEqual(model.input, ["text", "image"]);
	assert.deepEqual(model.cost, { input: 0.25, output: 1.25, cacheRead: 0.025, cacheWrite: 0.25 });
	assert.equal(model.thinkingLevelMap?.high, "high");
	assert.equal(model.thinkingLevelMap?.medium, null);
});

test("falls back when the spec is null", () => {
	const model = toPiModel({ id: "x", context_length: null, max_output_tokens: null, capabilities: null, pricing: null });
	assert.ok(model);
	assert.equal(model.contextWindow, DEFAULT_CONTEXT_WINDOW);
	assert.equal(model.maxTokens, DEFAULT_MAX_TOKENS);
	assert.deepEqual(model.input, ["text"]);
	assert.equal(model.reasoning, false);
	assert.equal(model.thinkingLevelMap, undefined);
});

test("leaves out models Pi cannot chat with", () => {
	const body = {
		data: [
			{ id: "image", type: "image" },
			{ id: "video", type: "video" },
			{ id: "no-tools", capabilities: { tools: false } },
			{ id: "chat", type: null },
			null,
		],
	};
	assert.deepEqual(parseCatalog(body).map((model) => model.id), ["chat"]);
});

test("rejects an unexpected body", () => {
	assert.throws(() => parseCatalog({ error: "nope" }), /unexpected response/);
});

test("reads efforts given as objects", () => {
	const model = toPiModel({ id: "x", supported_reasoning_levels: [{ effort: "medium" }] });
	assert.equal(model?.reasoning, true);
	assert.equal(model?.thinkingLevelMap?.medium, "medium");
	assert.equal(model?.thinkingLevelMap?.high, null);
});
