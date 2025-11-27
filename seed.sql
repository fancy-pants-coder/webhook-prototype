INSERT INTO users (id, api_key, secret_key, destination_url, enrich_ip) VALUES
('user_123', 'sk_test_123', 'test_secret', 'https://example.com/webhook', TRUE),
('user_456', 'sk_test_456', 'test_secret_2','https://example.com/webhook-no-enrich', FALSE);
