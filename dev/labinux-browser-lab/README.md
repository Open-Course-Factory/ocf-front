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
for f in debian-labs-07baddc36c82f6af.erofs debian-layer-network-16e09d9085f20779.erofs \
         kwlayer-init-0.3.0-261208-e33fa0c-e71d540d90f29020.cpio; do curl -fsSLO "$B/$f"; done
```

## Run

```sh
VITE_LOCAL_MACHINE_DISTRO_URL=/local-machine/debian-labs-07baddc36c82f6af.erofs \
VITE_LABINUX_LAYERS='{"network":{"url":"/local-machine/debian-layer-network-16e09d9085f20779.erofs","size":2101248}}' \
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
