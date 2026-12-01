# Before deploying

This template runs an Android 14 emulator (QEMU) inside a container. It needs **hardware
virtualization (KVM) on an x86_64 server**. The image is `linux/amd64` only: ARM servers (Ampere,
Graviton, Apple Silicon) cannot run it, even with KVM. Without KVM the emulator stops at boot and
`~/logs/device.stdout.log` in the container shows:

```
ERROR | x86_64 emulation currently requires hardware acceleration!
```

LitePod cannot fix this from the UI: it is a one-time change on the server itself.

## Where to run these commands

- **On the server that runs the app**, not inside the container. If the app goes to a remote
  server, SSH into that server, not into the LitePod host.
- **As `root`** (`ssh root@your-server`, or `sudo -i` from a sudo user). The rootless user LitePod
  deploys with (for example `norootuser`) cannot change device permissions.
- **Only once per server.** If you already did it for the Windows template, skip to step 3.

## 1. Check that the server has KVM

```sh
ls -l /dev/kvm                          # must exist
grep -cE 'vmx|svm' /proc/cpuinfo        # must be greater than 0
```

If `/dev/kvm` does not exist, the server does not expose virtualization. On a VPS, ask the provider
for **nested virtualization**, or use a dedicated server.

## 2. Let the rootless Podman user open /dev/kvm

On most Debian/Ubuntu servers `/dev/kvm` is `root:kvm 0660`, so the rootless user is refused:

```sh
echo 'KERNEL=="kvm", GROUP="kvm", MODE="0666"' > /etc/udev/rules.d/99-kvm.rules
udevadm control --reload-rules && udevadm trigger --name-match=kvm
ls -l /dev/kvm                          # now: crw-rw-rw- 1 root kvm ... /dev/kvm
```

The upstream image tries to `chown` `/dev/kvm` at start, which rootless Podman does not allow. The
template skips that step when the device is already writable, so this rule is required.

## 3. Size it

Android 14 always gets **2.5 GB of guest RAM** (the emulator raises any lower `-memory` to 2560MB),
and the screen is drawn in software, so the container uses about **3.1 GB** once booted plus
roughly 2 CPU cores, more while the screen changes. `CONTAINER_MEMORY_LIMIT` (4g) caps it so that,
if memory runs out, only the emulator is killed. Below 4g it pushes its own memory into swap.

**The server needs about 4 GB of RAM that is actually free**, not swap. Check `free -g` first: a
server that has to swap the emulator out slows down every other app and may stop answering SSH.

Higher-resolution profiles use more than the default Nexus 5 (1080x1920): a Galaxy S10 reached
about 3.7 GB, so raise `CONTAINER_MEMORY_LIMIT` to 5g for one. The image is about 3 GB compressed. The device's `/data` partition is 6 GB and grows
as you install apps.

# After deploying

Android boots in one or two minutes. Open the app's domain, click **Connect** and type
`VNC_PASSWORD` (shown in the app's environment). The emulator window appears once Android has
booted. If a "System UI isn't responding" dialog shows up right after boot, tap **Wait**: the
software renderer is still catching up.

`EMULATOR_DEVICE` is only read when the device is created. The device
lives in the `docker_android_avd` and `docker_android_adb` volumes and survives restarts and
redeploys. Delete those volumes to start over with a factory-fresh device.

## ADB and scrcpy

ADB (port 5555) has **no authentication** on this image, so it is only published on the server's
loopback (`127.0.0.1:ADB_PORT`). Reach it from your machine through an SSH tunnel:

```sh
ssh -N -L 5555:127.0.0.1:5555 root@your-server     # leave it open
adb connect 127.0.0.1:5555
adb devices                                        # 127.0.0.1:5555  device
adb install app.apk
```

With ADB connected, [`scrcpy`](https://github.com/Genymobile/scrcpy) shows and controls the screen
locally. It is much smoother than the web viewer and supports the clipboard and keyboard:

```sh
scrcpy -s 127.0.0.1:5555
```

## Security

Anyone with the URL can see the web viewer's login page; the VNC password protects it, but VNC only
checks its first 8 characters. Put the app behind access protection if the device holds anything
sensitive, or remove its domain and use ADB + scrcpy over SSH only.

# Alternative: headless emulator (HQarroum/docker-android)

[HQarroum/docker-android](https://github.com/HQarroum/docker-android) (MIT) is a smaller Alpine image
with only the emulator and ADB: no web viewer, no Appium. You control it with ADB + scrcpy as above.
It suits CI farms or when you never need the browser view. Its images are on Docker Hub as
`docker.io/halimqarroum/docker-android:<tag>`: `api-33`, `api-32`, `api-31`, and `-playstore`
variants. It has the same KVM requirement (steps 1 and 2).

Settings it reads from the environment: `MEMORY` (MB, default 8192), `CORES` (4), `SKIP_AUTH`
(`true` skips ADB authorization), `DISABLE_ANIMATION`, `DISABLE_HIDDEN_POLICY` and `EXTRA_FLAGS`
(default `-no-metrics -no-audio -partition-size=8192`). Mount a volume on `/data` to keep the device
across restarts. Lower `MEMORY` and `CORES` before deploying it on a shared server: the defaults ask
for 8 GB and 4 cores.

The `-playstore` images require an ADB key shared between the emulator and the client
(`adb keygen adbkey`). See its README.
