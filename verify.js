// Native fetch is available in Node 18+
// Actually, newer node has fetch built-in.

async function runTest() {
    console.log("1. Sending Webhook...");
    const response = await fetch("http://localhost:8787", {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "X-Signature": "valid", // Mock signature
            "X-User-ID": "user_123"
        },
        body: JSON.stringify({
            event: "payment_received",
            ip: "1.2.3.4",
            amount: 100
        })
    });

    console.log(`Ingest Status: ${response.status}`);
    const text = await response.text();
    console.log(`Ingest Response: ${text}`);

    if (response.status !== 200) {
        console.error("Ingest failed!");
        return;
    }

    console.log("2. Waiting for Queue Processing (5s)...");
    await new Promise(r => setTimeout(r, 5000));

    console.log("3. Checking Logs...");
    // We can't easily query D1 from here without wrangler, so we'll just trust the logs for now
    // or we can try to run a wrangler command to check.

    console.log("To verify logs, run: npx wrangler d1 execute webhook-db --local --command='SELECT * FROM logs'");
}

runTest().catch(console.error);
