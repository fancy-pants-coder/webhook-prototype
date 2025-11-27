export async function mockVerifySignature(request: Request): Promise<boolean> {
    // Mock signature verification
    // In reality, you'd check 'Stripe-Signature' or similar headers
    const sig = request.headers.get("X-Signature");
    if (sig === "fail") return false; // Allow testing failure
    return true;
}

function hexStringToArrayBuffer(hexString: string): ArrayBuffer {
    hexString = hexString.replace(/^0x/, ""); // In case 0x is present
    if (hexString.length % 2 != 0) {
        console.error("Invalid hexString");
        return new ArrayBuffer(0);
    }

    const bad = hexString.match(/[G-Z\s]/i);
    if (bad) {
        console.error("Invalid hexString");
        return new ArrayBuffer(0);
    }

    const pairs = hexString.match(/[\dA-F]{2}/gi);
    if (!pairs) {
        return new ArrayBuffer(0);
    }
    const integers = pairs.map(function (s) {
        return parseInt(s, 16);
    });

    const a = new Uint8Array(integers);
    return a.buffer;
}

export async function verifySignature(request: Request, secret: string): Promise<boolean> {
    const signature = request.headers.get("X-Signature");
    if (!signature) {
        return false;
    }

    const encoder = new TextEncoder();
    const key = await crypto.subtle.importKey(
        "raw",
        encoder.encode(secret),
        { name: "HMAC", hash: "SHA-256" },
        false,
        ["verify"]
    );

    const body = await request.clone().text();
    const verified = await crypto.subtle.verify(
        "HMAC",
        key,
        hexStringToArrayBuffer(signature),
        encoder.encode(body)
    );

    return verified;
}

export async function enrichIp(ip: string): Promise<any> {
    const response = await fetch(`https://ipinfo.io/${ip}/json`);
    if (!response.ok) {
        throw new Error(`Failed to fetch IP enrichment data: ${response.statusText}`);
    }
    return response.json();
}

export async function dispatch(url: string, payload: any): Promise<void> {
    const response = await fetch(url, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
    });

    if (!response.ok) {
        throw new Error(`Failed to dispatch to destination: ${response.statusText}`);
    }
}
