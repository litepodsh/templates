Bifrost is an OpenAI-compatible AI gateway written in Go. It runs as one container, with its configuration and request logs in SQLite in the `bifrost_data` volume.

## Sign in

Open the app's URL and sign in with `BIFROST_ADMIN_USERNAME` and `BIFROST_ADMIN_PASSWORD` from this app's environment. Dashboard auth is on from the first start, so the instance is never left open.

## Add a provider

In the dashboard go to **Model Providers**, pick a provider (OpenAI, Anthropic, Gemini, Bedrock, Ollama…) and add an API key. Keys are encrypted with `BIFROST_ENCRYPTION_KEY`.

## Call the gateway

Inference requires a virtual key. Create one under **Virtual Keys**, allow it the providers and models it may use, and select the provider keys it can draw on. Then point any OpenAI SDK at this app, with the model written as `provider/model`:

```sh
curl <this app's URL>/v1/chat/completions \
  -H "Authorization: Bearer <virtual key>" \
  -H "Content-Type: application/json" \
  -d '{"model": "openai/gpt-4o-mini", "messages": [{"role": "user", "content": "Hello"}]}'
```

Drop-in routes for provider SDKs are also served: `/openai`, `/anthropic`, `/genai` and more.

## Things to know

- **Encryption key:** don't change `BIFROST_ENCRYPTION_KEY` after the first start, or stored provider keys become unreadable.
- **Admin password:** to change it, edit `BIFROST_ADMIN_PASSWORD` in this app's environment and redeploy. The old one stops working.
- **One replica:** SQLite serves a single instance. Don't scale this app out.
