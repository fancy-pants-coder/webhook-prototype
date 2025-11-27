export async function mockVerifySignature(request: Request): Promise<boolean> {
    // Mock signature verification
    // In reality, you'd check 'Stripe-Signature' or similar headers
    const sig = request.headers.get("X-Signature");
    if (sig === "fail") return false; // Allow testing failure
    return true;
}

export async function verifySignature(request: Request): Promise<boolean> {
    // TODO:  - implement production grade signature verification
    //        - have  verifySignature and mockVerifySignature
    //        - real crypto verification should be added
    //        - rate limiting
    //        - schema validation
    //        - idempotency checking
    return true;
}

export async function mockEnrichment(ip: string): Promise<any> {
    // Simulate API latency
    await new Promise((resolve) => setTimeout(resolve, 500));
    return {
        country: "US",
        city: "San Francisco",
        isp: "Cloudflare",
        ip: ip
    };
}

export async function mockDispatch(url: string, payload: any): Promise<void> {
    // Simulate network latency
    await new Promise((resolve) => setTimeout(resolve, 200));

    // Simulate failure for specific URL
    if (url.includes("fail")) {
        throw new Error("Failed to dispatch to destination");
    }

    console.log(`[Dispatch] Sent payload to ${url}`);
}
