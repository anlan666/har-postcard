# HAR Postcard

When someone asks for a waterfall in a public issue, **send the timing chart and keep the HAR private**. Rebuild an SVG or a compact timing table using a small allowlist of fields. No backend, analytics or remote fonts.

[Explore the sample](https://anlan666.github.io/har-postcard/) · [中文说明](README.zh-CN.md) · [Sample HAR](examples/demo.har) · [MIT](LICENSE)

![Ten synthetic network requests with per-phase timings and one 503](media/waterfall.svg)

The sample shows a long wait on host H4, followed by a second JSON request. Filter to 4xx and 5xx to isolate the failed request. Turn on coarse mode to group the code as 5xx and round timings to 50 ms.

## Make a postcard

In your browser's Network panel, export the requests as a HAR file. Prefer a sanitized export to start with. Use a reviewed offline copy for sensitive work. Download the [ZIP](https://github.com/anlan666/har-postcard/archive/refs/heads/main.zip), extract it and open `docs/index.html`. Drop an uncompressed UTF-8 HAR up to 64 MiB. Inspect the preview before exporting.

Using Node 20+ from the repository root works too.

```sh
node cli.js examples/demo.har > waterfall.svg
node cli.js examples/demo.har --errors --coarse > errors.svg
node cli.js examples/demo.har --json --slowest > timings.json
cat examples/demo.har | node cli.js - --coarse --json
node --test
```

SVG shows up to 60 rows in the requested order. The time scale and counters use the entire filtered view. JSON contains every selected request and the phase order. It cannot be re-imported as a HAR.

## Data boundary

| Kept | Discarded |
|---|---|
| Relative time, duration, phase lengths and request sequence | Absolute date, URLs, paths, IP addresses, query strings, page titles |
| Local host numbers, fixed MIME categories, numeric status or status class | Actual hostnames, methods, raw MIME text, cookies, headers, request and response bodies, custom fields |

Aliases group by hostname regardless of port. Unknown URLs share one alias. Host count, activity patterns and even rounded timings can identify a workload. **Review exports before sharing.** This does not anonymize a HAR for redistribution.

## How to read the chart

The [HAR timing model](https://github.com/ahmadnassri/har-spec/blob/master/versions/1.2.md#timings) includes TLS inside connect. Missing and negative phases contribute zero. A gap is gray. When phases exceed the recorded duration, the segments scale down proportionally. The adjusted counter counts discrepancies over 1 ms. Entries without a valid start or usable duration are skipped.

Peak concurrency counts overlapping intervals excluding their end. In coarse mode zero-length intervals do not contribute. Total waiting time sums individual waits and may exceed elapsed time.

Report issues with synthetic captures only. The [tests](test) include nested privacy markers and timing edge cases.

<!-- portable -->

## Carry a single HTML file

Open the demo in [English](https://anlan666.github.io/har-postcard/?lang=en) or [简体中文](https://anlan666.github.io/har-postcard/?lang=zh). Switch languages from the header. With Node.js 20+ you can also turn a reviewed checkout into one self-contained file. Keep it on a USB drive or use it on a machine without internet access.

```sh
node scripts/standalone.js > har-postcard.html
node --test
```

Open `har-postcard.html` in a modern desktop browser. Each script, the stylesheet, the icon and the MIT license are included. The builder reads the checked-in files only. It has no access to a browser session. Documentation links still need a network connection.

<!-- related -->

## Related tools

Use [Mask Repeat](https://github.com/anlan666/mask-repeat) to cover repeated details before sharing screenshots. [Browse all ten demos](https://anlan666.github.io/anlan3422/).
