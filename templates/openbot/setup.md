# Link the server to your OpenBot account

1. Deploy the template and run `openbot login` in the OpenBot container's terminal. Enter your email and the verification code sent by OpenBot.
2. Sign in to [OpenBot Web](https://openbot.run/app) or the OpenBot desktop or mobile app with the same account and select the new server.
3. Connect a model provider in OpenBot.
4. For the phone app, run `openbot mobile-connect` in the container's terminal and scan the code that it shows in [OpenBot for iPhone](https://openbot.run/app).

The server uses outbound connections and needs no public port or LitePod domain. The `openbot-data` volume stores workspaces, conversations, and credentials. Keep the entire volume together when backing it up.

This template uses Podman's default seccomp profile. OpenBot needs unprivileged user namespaces for the Electron sandbox. If the container stops at its start, `podman logs openbot` shows the error of `unshare`; the [user namespace check](https://github.com/nightly-labs/openbot/blob/v0.89.0/docs/docker.md#user-namespace-check) lists its causes, and the [container security notes](https://github.com/nightly-labs/openbot/blob/v0.89.0/docs/docker.md#security) explain why the sandbox stays on.
