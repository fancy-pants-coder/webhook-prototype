# Cloudflare Webhook Ingestion Prototype

A scalable, async-decoupled webhook ingestion system built on the Cloudflare Developer Platform. This prototype demonstrates a high-availability architecture designed to handle massive webhook traffic with low latency and high reliability.

## Architecture

The system follows the **Async-Decoupled** pattern:

1.  **Ingestion Layer (Edge Worker)**:
    *   **Role**: The entry point (`POST /`).
    *   **Responsibility**: Validates signatures, buffers the payload to a Queue, and immediately acknowledges (`200 OK`) the provider.
    *   **Tech**: Cloudflare Workers, Hono.

2.  **Buffering Layer (Queue)**:
    *   **Role**: A durable message queue.
    *   **Responsibility**: Decouples ingestion from processing, allowing the system to absorb traffic spikes without dropping events.
    *   **Tech**: Cloudflare Queues.

3.  **Processing Layer (Queue Consumer)**:
    *   **Role**: The asynchronous worker.
    *   **Responsibility**:
        *   **Enrichment**: Fetches additional data (e.g., IP geolocation) from external APIs.
        *   **Dispatch**: Forwards the enriched payload to the final destination (User's Backend).
        *   **Logging**: Records the transaction status in the database.
    *   **Tech**: Cloudflare Workers, D1 (Database), KV (Cache).

## Tech Stack

*   **Language**: TypeScript
*   **Framework**: Hono
*   **Platform**: Cloudflare Workers
*   **Storage**: D1 (SQL), KV (Key-Value), Queues

## Project Structure

*   `src/index.ts`: Main entry point containing both the HTTP handler (Ingestion) and Queue Consumer (Processing).
*   `src/utils.ts`: Helper functions for signature verification, enrichment, and dispatching. Currently contains "Mock" implementations for prototyping.
*   `schema.sql`: Database schema for Users and Logs.
*   `wrangler.toml`: Configuration file for Cloudflare resources.

## Getting Started

1.  **Install Dependencies**:
    ```bash
    npm install
    ```

2.  **Run Locally**:
    ```bash
    npx wrangler dev
    ```

3.  **Deploy**:
    ```bash
    npx wrangler deploy
    ```

## Current Status

This is a **Prototype** version.
*   **Signature Verification**: Currently uses a mock implementation (`mockVerifySignature`).
*   **Enrichment**: Simulates latency and returns static data.
*   **Dispatch**: Simulates network calls and logs to console.

## Next Steps

*   Implement real HMAC-SHA256 signature verification.
*   Integrate actual third-party APIs for enrichment (e.g., ipinfo.io).
*   Add rate limiting and schema validation (Zod).
