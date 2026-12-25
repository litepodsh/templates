**Only test systems you own or have written permission to test.** ARTEX runs real security tools against the targets you give it.

## First sign-in

1. Open the `artex` service's logs and copy the token from the line that says `Setup token for the /setup page`. A new one is printed on every start until you set a password.
2. Open the app, paste the token and choose the admin password. The username is always `ARTEX`.
3. Add an LLM in **System > LLM**, or set `ANTHROPIC_API_KEY` or `OPENAI_API_KEY` in `.env` and redeploy. Your provider bills every task.

For a model on a private address, such as Ollama, add its `host:port` to `ARTEX_LLM_PRIVATE_ENDPOINTS`.

## Running a task

Write a goal of at least 80 characters that names the target and what counts as success.

A task can't reach any host until you approve it in the task's **Scope**. Approving a tool call does not open the network by itself.

`ARTEX_TASK_BUDGET_TOKENS` and `ARTEX_TASK_BUDGET_TURNS` cap what each task can spend; `0` is unlimited. `ARTEX_NOISE_PROFILE` slows down requests to targets.

## Resource limits

You need at least 2 CPUs, 4 GB of free RAM and about 12 GB of disk. The panel image alone is a 2 GB download that unpacks to 5.5 GB.

Each task gets its own container with `ARTEX_WORKER_MEMORY_MIB` of memory. They all run inside `docker-in-docker`, so `TASKS_CPU_LIMIT` and `TASKS_MEMORY_LIMIT` cap them combined. Keep `TASKS_CPU_LIMIT` at 2 or more.

The task images download in the background on first start. If a task fails with `No such image`, wait for `ARTEX task images ready` in the `docker-in-docker` logs.

The panel logs `EGRESS ENFORCEMENT IS OFF` on start. That refers to an optional host firewall this template doesn't use; the per-task scope is still enforced.

## Security

- Tasks use their own Docker daemon, not your host's Podman, so they can't see your other apps' containers or volumes. `docker-in-docker` still runs `privileged`, so prefer a server without sensitive apps.
- Put the panel behind HTTPS and a strong password. Anyone who signs in can launch scans from your server.
- Check that your hosting provider allows security testing from its network.
- Back up `ARTEX_SECRET_KEY` along with the volumes. Without it, the stored LLM keys can't be decrypted.

## Not included

- **Traffic recording for commands run inside task containers.** They can't reach the panel's recording proxy from `docker-in-docker`. Their connections are still limited to the task's scope and logged. Requests made with ARTEX's own web tools are recorded.
- **Proxying your own browser through port 8788.** That proxy has no password, so the template doesn't publish it. To record your own browsing, use ARTEX's browser extension, which connects to the panel's normal address.
