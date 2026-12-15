#!/bin/sh
set -eu

: "${REX_CHANNEL:=stable}"
case "$REX_CHANNEL" in
  stable|preview|snapshot) ;;
  *) echo "Invalid REX_CHANNEL: $REX_CHANNEL (use stable, preview, or snapshot)" >&2; exit 1 ;;
esac

if [ -z "${REX_SSH_PUBLIC_KEY:-}" ]; then
  echo "REX_SSH_PUBLIC_KEY is required. Set it to an SSH public key and redeploy." >&2
  exit 1
fi

# Persist Rex's account state in the named volume.
adduser -D -h /var/lib/rex -s /bin/sh rex
install -d -m 0700 -o rex -g rex /var/lib/rex/.ssh
printf '%s\n' "$REX_SSH_PUBLIC_KEY" > /var/lib/rex/.ssh/authorized_keys
chown rex:rex /var/lib/rex/.ssh/authorized_keys
chmod 0600 /var/lib/rex/.ssh/authorized_keys

apk add --no-cache openssh-server ca-certificates curl
curl -fsSL https://pkgs.superlogical.com/rex/install.sh | sh -s -- --tarball --channel "$REX_CHANNEL"

ssh-keygen -A
cat > /etc/ssh/sshd_config <<'SSHD_CONFIG'
Port 22
ListenAddress 0.0.0.0
PermitRootLogin no
PasswordAuthentication no
KbdInteractiveAuthentication no
PubkeyAuthentication yes
AuthorizedKeysFile .ssh/authorized_keys
AllowUsers rex
UsePAM no
Subsystem sftp internal-sftp
SSHD_CONFIG

exec /usr/sbin/sshd -D -e
