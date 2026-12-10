# Lab preparation preview

A dev page, not product code: nothing in `src/` imports it and the build leaves it out.

It renders `ScenarioProvisioningOverlay` with a `preparation` (the parts ocf-core will report)
for each fake lab in `scenarios.ts`, over the console area of a lab run, with no backend.

```sh
./node_modules/.bin/vite --port 4106 --strictPort &
# http://localhost:4106/dev/lab-preparation/?scenario=incus&lang=fr&theme=dark
node dev/lab-preparation/shoot.mjs 4106 <output dir>   # every scenario, 2 sizes, 2 themes; English under en/
```

Scenarios: `incus`, `browser-first`, `browser-setup`, `failed`, `single`, `ready`.
