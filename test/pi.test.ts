// Runs the real Pi CLI with this extension against a local stand-in for the API.
import assert from "node:assert/strict";
import { execFile, spawn } from "node:child_process";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { createServer, type IncomingHttpHeaders } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createInterface } from "node:readline";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

const run = promisify(execFile);
const root = fileURLToPath(new URL("..", import.meta.url));
const cli = join(root, "node_modules/@earendil-works/pi-coding-agent/dist/cli.js");
const requests: { url?: string; headers: IncomingHttpHeaders; body: any }[] = [];
let agentDir: string;
let baseUrl: string;

const server = createServer(async (req, res) => {
	let raw = "";
	for await (const chunk of req) raw += chunk;
	requests.push({ url: req.url, headers: req.headers, body: raw ? JSON.parse(raw) : undefined });
	if (req.url === "/v1/models") {
		res.setHeader("content-type", "application/json");
		res.end(JSON.stringify({ data: [{ id: "test-model", context_length: 200_000, max_output_tokens: 8_000 }] }));
		return;
	}
	res.setHeader("content-type", "text/event-stream");
	const chunk = (delta: object, finish_reason: string | null) =>
		`data: ${JSON.stringify({ id: "1", object: "chat.completion.chunk", model: "test-model", choices: [{ index: 0, delta, finish_reason }] })}\n\n`;
	res.end(`: heartbeat\n\n${chunk({ role: "assistant", content: "olá do QG" }, null)}${chunk({}, "stop")}data: [DONE]\n\n`);
});

function options() {
	return {
		cwd: agentDir,
		timeout: 60_000,
		env: { ...process.env, PI_CODING_AGENT_DIR: agentDir, QUEBRAGALHO_API_KEY: "test-key", QUEBRAGALHO_BASE_URL: baseUrl, PI_TELEMETRY: "0" },
	};
}

function pi(...args: string[]) {
	const child = run(process.execPath, [cli, ...args], options());
	child.child.stdin?.end();
	return child;
}

/** Opens Pi in RPC mode, as an editor would, and runs /qg. Resolves with the notification it shows. */
async function runQgCommand(): Promise<string> {
	const child = spawn(process.execPath, [cli, "--mode", "rpc", "--no-session"], options());
	try {
		child.stdin.write(`${JSON.stringify({ type: "prompt", message: "/qg" })}\n`);
		for await (const line of createInterface({ input: child.stdout })) {
			const event = JSON.parse(line);
			if (event.type === "extension_ui_request" && event.method === "notify") return event.message;
		}
		throw new Error("Pi exited without a notification");
	} finally {
		child.kill();
	}
}

before(async () => {
	await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
	agentDir = await mkdtemp(join(tmpdir(), "pi-qg-"));
	baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}/v1`;
	await writeFile(join(agentDir, "settings.json"), JSON.stringify({ packages: [root] }));
});

after(async () => {
	server.close();
	await rm(agentDir, { recursive: true, force: true });
});

test("loads the catalog, then answers through chat completions", async () => {
	assert.match(await runQgCommand(), /1 model available/);
	const list = await pi("--list-models", "test-model");
	assert.match(list.stdout, /quebragalho\s+test-model/);

	const answer = await pi("-p", "--no-session", "--model", "quebragalho/test-model", "oi");
	assert.match(answer.stdout, /olá do QG/);

	const chat = requests.find((request) => request.url === "/v1/chat/completions");
	assert.ok(chat);
	assert.equal(chat.headers.authorization, "Bearer test-key");
	assert.ok(chat.headers["x-qg-conversation-id"]);
	assert.equal(chat.body.model, "test-model");
	assert.equal(chat.body.max_completion_tokens, undefined);
});
