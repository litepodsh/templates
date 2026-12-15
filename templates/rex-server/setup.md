## Before deploying

Set `REX_SSH_PUBLIC_KEY` in the template environment to the **public** SSH key
from the client that will connect (for example, `~/.ssh/id_ed25519.pub`). Do not
paste a private key. The container refuses to start without a key. SSH password
and root logins are disabled.

The container is Alpine 3.21. On first start it installs OpenSSH and the Rex
binary from Superlogical's official install script, using `--tarball` and the
selected `REX_CHANNEL`. This is non-interactive; no OpenRC/systemd service is
required in the container. The Rex user home and server state are kept in the
named `rex_server_data` volume.

## Connect

Expose/route container port 22 in LitePod. From a client with the matching
private key, connect with Rex over SSH:

```sh
rex -S ssh://rex@YOUR_HOST ls
```

In Rex for Mac, use **Add Remote Host…** and enter `ssh://rex@YOUR_HOST`.

This follows Rex's recommended SSH access method. Do not replace it with an
anonymous HTTP listener: Rex documents that anonymous connections grant full
control to anyone who can reach the port. Keep SSH restricted to trusted
networks and use a strong private key.

## Updates and logs

The `stable` channel is the default; `preview` and `snapshot` are available via
`REX_CHANNEL`. The installer runs each time the container starts and may update
the installed binary. View startup/install output in container logs. The named
volume preserves Rex server data across container recreation.
