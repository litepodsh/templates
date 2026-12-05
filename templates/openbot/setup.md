# Link the server to your OpenBot account

1. Deploy the template and run `openbot login` in the OpenBot container's terminal. Enter your email and the verification code sent by OpenBot.
2. Sign in to [OpenBot Web](https://openbot.run/app) or the OpenBot desktop or mobile app with the same account and select the new server.
3. Connect a model provider in OpenBot.

The server uses outbound connections and needs no public port or LitePod domain. The `openbot-data` volume stores workspaces, conversations, and credentials. Keep the entire volume together when backing it up.

This template uses Podman's default seccomp profile. OpenBot needs unprivileged user namespaces for the Electron sandbox. If the host blocks them, see the [upstream container security notes](https://github.com/nightly-labs/openbot/blob/v0.85.0/docs/docker.md#security).
