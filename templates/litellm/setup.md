LiteLLM is an OpenAI-compatible gateway in front of OpenAI, Anthropic, Gemini, Bedrock, Ollama and 100+ other providers. Models, virtual keys, teams, budgets and spend logs live in the bundled PostgreSQL.

## Sign in

Open `<this app's URL>/ui` and sign in with `LITELLM_UI_USERNAME` and `LITELLM_UI_PASSWORD` from this app's environment.

## Add a model

In the UI go to **Models + Endpoints → Add Model**, pick the provider, paste its API key and choose the models. Keys entered there are encrypted with `LITELLM_SALT_KEY`.

## Optional ChatGPT subscription

Use this only on a private gateway approved for ChatGPT. Every caller with access to a `chatgpt/` model uses the same account and quota. Restrict those models to your own virtual key.

1. Enable device code login in ChatGPT security settings or ask your workspace admin to enable it.
2. Before adding the model, open the LitePod **Terminal** for the `litellm` service and run this once:

```sh
umask 077
chmod 700 "$CHATGPT_TOKEN_DIR"
python3 -c "from litellm.llms.chatgpt.authenticator import Authenticator; Authenticator().get_access_token()"
```

3. Open the URL printed in the terminal and enter the temporary code. Keep the terminal open until the command finishes. Never share the code.
4. Add a model available to your account using the [LiteLLM ChatGPT provider](https://docs.litellm.ai/docs/providers/chatgpt) and the model ID `chatgpt/<model>`. If you already added the model before signing in, restart the proxy.

LiteLLM writes and refreshes `auth.json` in the `litellm_chatgpt_auth` named volume. Keep it writable and protect it like a password. Recreating the container preserves the login. Removing the volume requires signing in again.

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
