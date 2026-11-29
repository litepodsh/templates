LiteLLM is an OpenAI-compatible gateway in front of OpenAI, Anthropic, Gemini, Bedrock, Ollama and 100+ other providers. Models, virtual keys, teams, budgets and spend logs live in the bundled PostgreSQL.

## Sign in

Open `<this app's URL>/ui` and sign in with `LITELLM_UI_USERNAME` and `LITELLM_UI_PASSWORD` from this app's environment.

## Add a model

In the UI go to **Models + Endpoints → Add Model**, pick the provider, paste its API key and choose the models. Keys entered there are encrypted with `LITELLM_SALT_KEY`.

## Call the gateway

Create a virtual key under **Virtual Keys** (or use `LITELLM_MASTER_KEY` for admin tests) and point any OpenAI SDK at this app:

```sh
curl <this app's URL>/v1/chat/completions \
  -H "Authorization: Bearer <virtual key>" \
  -H "Content-Type: application/json" \
  -d '{"model": "gpt-4o-mini", "messages": [{"role": "user", "content": "Hello"}]}'
```

```python
from openai import OpenAI
client = OpenAI(base_url="<this app's URL>", api_key="<virtual key>")
```

## Things to know

- **Salt key:** don't change `LITELLM_SALT_KEY` after the first start. Credentials already stored become unreadable and must be entered again.
- **Master key:** it can do everything. Hand out virtual keys to apps and people, not the master key.
- **API docs:** the Swagger UI is at `/` and the health check at `/health/liveliness`.
