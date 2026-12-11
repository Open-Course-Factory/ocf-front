# Browser lab harness

A dev page, not product code: nothing in `src/` imports it and the build leaves it out.

It boots a lab run of three machines or more in one page through the product's own code
(`localMachine.ts`, `labinuxLab.ts`, `labinuxSwitch.ts`, `labinuxNic.ts`), with no ocf-core:
the agent's WebSocket is replaced by one the page drives, sending the requests ocf-core would
(`exec` and `set_port`, each naming its machine). The driver gives the machines addresses,
pings across the switch, cuts a cable, pings again, restores it and pings a third time.

## Files it needs (gitignored, under `public/local-machine/`)

The published images (local-machine-image `LAYERS.md`); the bucket answers CORS for the app's
origins only, so the page serves copies:

```sh
B=https://ocf-local-machine-prod.s3.fr-par.scw.cloud/local-machine
mkdir -p public/local-machine && cd public/local-machine
for f in debian-labs-07baddc36c82f6af.erofs debian-layer-network-8c7ddc76cd9bb21e.erofs \
         kwlayer-init-0.3.0-261208-e33fa0c-e71d540d90f29020.cpio; do curl -fsSLO "$B/$f"; done
```

## Run

```sh
VITE_LOCAL_MACHINE_DISTRO_URL=/local-machine/debian-labs-07baddc36c82f6af.erofs \
VITE_LABINUX_LAYERS='{"network":{"url":"/local-machine/debian-layer-network-8c7ddc76cd9bb21e.erofs","size":2105344}}' \
VITE_LABINUX_LAYER_INIT_URL=/local-machine/kwlayer-init-0.3.0-261208-e33fa0c-e71d540d90f29020.cpio \
./node_modules/.bin/vite --port 4105 --strictPort &
node dev/labinux-browser-lab/run.mjs 4105 256 3   # port, memoryMiB per machine, machines (3 or more)
```

`build0.mjs` checks the build NIC: every machine boots with unkernel's own NIC renamed `build0`
(the Debian mirror during the setup, as Incus's build NIC), a lab cable named `eth0` beside it;
once the run is built, a machine cabled to the internet keeps it under that cable's port name and
the others have it taken down. It also measures memory while each machine writes a setup's worth:

```sh
node dev/labinux-browser-lab/build0.mjs 3 1024 200   # machines, memoryMiB, MiB written per machine
```

## The run page, with a desktop

`page.mjs` drives the product's own run page (`/terminal-session/…`) on a lab of three machines,
one of them a desktop, and answers for ocf-core itself: the desktop shows under its tab, its
terminal pings another machine, its cable is cut and plugged back from the equipment list, another
tab is opened and left, a command of the text is pasted. It prints the browser's memory and takes
screenshots, light and dark.

It needs the desktop page under `public/unkernel-desktop/` (local-machine-image `desktop/build.sh`),
built to take a lab's layers (`?layers=` and `?layerinit=`): an older page boots the desktop without
its network layer, and the run says it has no `labinux-nic`.

```sh
node dev/labinux-browser-lab/page.mjs 4105 /tmp/shots            # the desktop is the second machine
node dev/labinux-browser-lab/page.mjs 4105 /tmp/shots serveur    # the main one
node dev/labinux-browser-lab/page.mjs 4105 /tmp/shots bureau client   # client fails to boot: what each tab says
INTERNET=1 node dev/labinux-browser-lab/page.mjs 4105 /tmp/shots        # the internet's cable too, cut and plugged back
INTERNET=cut node dev/labinux-browser-lab/page.mjs 4105 /tmp/shots      # the desktop's, cut before the page loads
```

With `INTERNET`, `apt` needs a Debian mirror: vite's, which asks `VITE_E2E_PROXY_TARGET` (ocf-core, or any
server that answers 204) whether the machine may. `RELAY` names an internet relay, if one runs.

It also prints the preparation screen's lines as they change, and shoots it once every machine is in
its setup (`preparation-*.png`):

```sh
SLOW=20 FAILS=client node dev/labinux-browser-lab/page.mjs 4105 /tmp/shots   # 20 Mbit/s; client's setup fails: the run stops there
```

Given the front's URL instead of vite's port, it drives a built front, under nginx's own headers (the
desktop page's security policy):

```sh
SETUP='apt-get update' CHROMIUM_ARGS='--ignore-certificate-errors|--host-resolver-rules=MAP app.example.org:443 127.0.0.1:4150' \
node dev/labinux-browser-lab/page.mjs https://app.example.org /tmp/shots
```

## The layers prepared from templates

`layers.mjs` boots the routing lab (a router, a file server, a workstation) with a layer prepared from each
template's setup script (local-machine-image `template-builds/`, "By hand"), or runs the scripts in the page as
today, and says which services run, whether the lab works, and the time and the memory it took. The layers go
in `public/local-machine/`, or on a server with CORS that answers 404 (vite answers a missing file with the app).

```sh
node dev/labinux-browser-lab/layers.mjs 4105 layers.json prepared   # or scripts, missing, misfit; DESKTOP=1
```
