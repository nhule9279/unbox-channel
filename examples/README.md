# Example Channels

Fictional channels to test Unbox and try the commands without reading public pages.

Every channel, video, title, URL and number in these files is invented. All URLs use `*.example` hostnames.

## Run an example

```bash
npx unbox-channel channel --from examples/channels/outliers-channel.json
```

From a clone:

```bash
npm install && npm run build
node dist/cli.js channel --from examples/channels/outliers-channel.json
```

## What each file shows

| Path | Channel | What it shows |
|------|---------|---------------|
| `fictional-channel.json` | Tidepool Atlas | A basic fictional channel |
| `outliers-channel.json` | Volt Bench Repairs | A channel with three videos well above its usual level (26 videos old enough to establish a usual level) |
| `rising-channel.json` | Copperline Bikes | A channel whose newer half has far more views than its older half |
| `flat-channel.json` | Quiet Orchard Radio | A channel where every long-form video is close to its usual level |
| `small-channel.json` | Lantern Row Pottery | A young channel with fewer eligible videos than the minimum needed for a usual level (20) |
| `no-dates-channel.json` | Fogbank Maps | A channel whose videos have no exact upload date (as when the reader could not get dates) |
