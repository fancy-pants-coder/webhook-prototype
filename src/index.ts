import { Hono } from "hono";
import { verifySignature, enrichIp, dispatch } from "./utils";

interface Env {
    DB: D1Database;
    KV_CACHE: KVNamespace;
    QUEUE: Queue;
}

const app = new Hono<{ Bindings: Env }>();

// 1. Ingestion Layer
app.post("/", async (c) => {
    const userId = c.req.header("X-User-ID");
    if (!userId) {
        return c.text("Missing X-User-ID header", 400);
    }

    const user = await c.env.DB.prepare("SELECT * FROM users WHERE id = ?").bind(userId).first<any>();

    if (!user) {
        return c.text("User not found", 404);
    }

    const isValid = await verifySignature(c.req.raw, user.secret_key);
    if (!isValid) {
        return c.text("Invalid Signature", 401);
    }

    const body = await c.req.json();

    const message = {
        user_id: userId,
        payload: body,
        timestamp: Date.now(),
        trace_id: crypto.randomUUID(),
    };

    // Push to Queue
    await c.env.QUEUE.send(message);

    return c.text("Accepted", 200);
});

export default {
    fetch: app.fetch,

    // 2. Processing Layer (Queue Consumer)
    async queue(batch: MessageBatch<any>, env: Env): Promise<void> {
        for (const message of batch.messages) {
            const { user_id, payload, trace_id } = message.body;
            console.log(`[Queue] Processing message ${message.id} for user ${user_id}`);

            try {
                // A. Load User Config
                // Check KV first (TODO: Implement KV config caching if needed, for now direct D1 is fine for prototype)
                // For prototype, we'll just query D1 directly as it's fast enough locally
                const user = await env.DB.prepare("SELECT * FROM users WHERE id = ?").bind(user_id).first<any>();

                if (!user) {
                    console.error(`User ${user_id} not found`);
                    continue;
                }

                // B. Enrichment
                if (user.enrich_ip && payload.ip) {
                    // Check Cache
                    let enrichment = await env.KV_CACHE.get(`ip:${payload.ip}`, "json");

                    if (!enrichment) {
                        console.log(`[Enrichment] Cache miss for ${payload.ip}, fetching...`);
                        enrichment = await enrichIp(payload.ip);
                        await env.KV_CACHE.put(`ip:${payload.ip}`, JSON.stringify(enrichment), { expirationTtl: 86400 });
                    } else {
                        console.log(`[Enrichment] Cache hit for ${payload.ip}`);
                    }

                    payload.enrichment = enrichment;
                }

                // C. Dispatch
                await dispatch(user.destination_url, payload);

                // D. Log Success
                await env.DB.prepare("INSERT INTO logs (user_id, status, details) VALUES (?, ?, ?)")
                    .bind(user_id, "success", `Dispatched trace ${trace_id}`)
                    .run();

                // Acknowledge message (implicit success)
                message.ack();

            } catch (err: any) {
                console.error(`[Error] Failed to process message: ${err.message}`);

                // Log Failure
                await env.DB.prepare("INSERT INTO logs (user_id, status, details) VALUES (?, ?, ?)")
                    .bind(user_id, "error", err.message)
                    .run();

                // Retry logic is handled by the Queue system (throwing error triggers retry)
                // For this prototype, we'll just log and retry
                message.retry();
            }
        }
    },
};
