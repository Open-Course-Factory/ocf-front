# Browser lab spike: two machines, one switch

Throwaway spike for step 4 of the lab-runtimes design (2026-12-10). Not product code: nothing in
`src/` imports it and the build does not include it.

Two unkernel machines boot in one page, each one in its own worker, and plug into a learning switch
written in JavaScript in the page (`main.ts`). The driver (`run.mjs`) gives them 10.88.0.11/24 and
10.88.0.12/24, pings from one to the other, cuts the cable at the switch, pings again, restores the
cable and pings a third time. It also measures boot time, memory and idle CPU.

The page tries two ways to give a machine its lab NIC:

- `eth0`: the kernel runs inline in our own worker (`vm-worker.ts`), and eth0 is a `NetDevice` whose
  frames cross to the page by `postMessage`. unkernel's own worker mode takes only a `NetSpec`.
- `tap`: the kernel runs in unkernel's worker mode, as `localMachine.ts` does today, and the lab NIC
  is `eth1`, a TAP device that unlab's helper holds open in the guest (`tap.ts`). The frames travel
  on the helper's stdin and stdout.

## Files it needs (gitignored, under `public/local-machine/`)

```sh
mkdir -p public/local-machine
curl -fsSL -o public/local-machine/debian.erofs "$(sed -n 's/^ARG VITE_LOCAL_MACHINE_DISTRO_URL="\(.*\)"$/\1/p' Dockerfile)"
cp node_modules/unkernel/dist/unkernel.wasm public/local-machine/
# ping is not in the image: Debian trixie's arm64 iputils-ping
curl -fsSLO https://deb.debian.org/debian/pool/main/i/iputils/iputils-ping_20240905-3_arm64.deb
dpkg-deb -x iputils-ping_20240905-3_arm64.deb x && cp x/usr/bin/ping public/local-machine/ping-arm64
# unlab's static aarch64 NIC helper: the base64 in unlab's src/runtime/nic-helper.ts
```

The kernel is served from `public/` because vite refuses `node_modules` files when they are reached
through a symlinked worktree.

## Run

```sh
./node_modules/.bin/vite --port 4103 --strictPort &
node spike/browser-lab/run.mjs 1024 eth0   # memoryMiB per machine, then eth0 or tap
node spike/browser-lab/run.mjs 1024 tap
```

## Licence

`vm-worker.ts` and `tap.ts` are adapted from unlab (https://github.com/gregbell/unlab),
Copyright (c) 2026 Greg Bell, MIT licence. The helper binary is unlab's too.
