## Overview

**Why this project is here.** It is my case for agentic full-stack development: a whole company, from storefront to machine file, built and run through AI agents, with automation end to end. The part I care most about is the guard rails. Rules, a code map, a state file with checkout, and gates enforced by scripts keep many agents coordinated, and those same rails let two teammates who do not code build production software safely. The rest of this page is the technical detail behind that claim.

Lost Mountain Engraving is a design studio and operator CRM that turns customer artwork into a controller job file for a rotary laser engraving stainless steel bottles. I am the technical founder of a three-person team: I own architecture, infrastructure, security and the agent workflow, Kayson leads design and aesthetics, and Joseph leads idea generation.

The core is a pure TypeScript chain with no DOM. A seam chooser and column roll place the wrap joint on the cylinder. A writer samples one bitmap row per scan row, treats the band as a cyclic row lattice, and emits the controller's native job format. An interval-based burn simulator draws the preview from the same frozen row set that is written out.

The problem is geometric. A bottle band is 288 mm around and the machine scans at a 0.1 mm pitch, so a design is about 2,880 rows. The rotary drifts over a burn of about 39 minutes, so a design crossing the wrap joint shows a step. The method is to treat the seam as a placement choice and put the joint where a sideways slip cannot show.

Status: general availability went live on 2026-10-27 (release v2026.10.2). The repository holds 5,607 commits (many authored through agents), 769 test files and 351 decision records. The main limit is that the preview models the beam as an interval with lower and upper bounds, because no caliper measurement of a laser mark width exists in the project.

## Architecture

### System map

The full system: who talks to whom and what crosses each edge. Two-headed edges are a request and its reply; dotted edges are asynchronous or build-time.

```mermaid
flowchart LR
    subgraph customer["Customer side"]
        ASSIST["Customer's AI assistant"]
        TERRAIN["Terrain art tool<br/>elevation data to line art"]
        UI["Design studio<br/>3D bottle and canvas"]
        REND["Thin client<br/>sends the design, shows the server's picture"]
        TERRAIN -->|"line art"| UI
        UI --> REND
    end

    CF["Cloudflare<br/>TLS and WAF"]

    subgraph app["Next.js app (self-hosted, Docker)"]
        MCP["Design-with-AI connector<br/>(in progress)"]
        FE["Storefront pages"]
        API["API routes<br/>orders, payments,<br/>moderation, shipping"]
        AUTHZ["Static authorization check<br/>every route, at build time"]
        FE --> API
        AUTHZ -.->|"gate"| API
    end

    subgraph services["Managed services"]
        CLERK["Clerk (auth)"]
        DB[("Supabase<br/>Postgres with row-level<br/>security, storage")]
        STRIPE["Stripe Checkout"]
        MOD["AWS Rekognition"]
        SHIP["Shippo"]
        MAIL["Email provider"]
    end

    subgraph internal["Operator browser (Chrome on the shop laptop)"]
        OP["Operator dashboard<br/>and CRM"]
    end

    subgraph engine["Render service (server side)"]
        WRAP["Wrap and seam<br/>seam choice, roll, anchor"]
        WRITE["Job writer<br/>scan rows to a controller job file"]
        WRAP --> WRITE
    end

    subgraph shop["Shop floor"]
        LASER["Laser with rotary axis"]
        HUMAN["Operator at the machine"]
        HUMAN -->|"jog to peak,<br/>set origin, run"| LASER
    end

    ASSIST -->|"tool calls"| MCP
    MCP -->|"edits to the<br/>studio session"| UI
    REND -->|"design, source image,<br/>bottle spec"| CF
    CF --> FE

    API <-->|"login,<br/>verified user"| CLERK
    API <-->|"design and<br/>order rows"| DB
    API <-->|"line items,<br/>paid webhook"| STRIPE
    API <-->|"source image,<br/>pass or flag"| MOD
    API <-->|"parcel and address,<br/>label and tracking"| SHIP
    API -->|"shipped event"| MAIL
    MAIL -.->|"tracking email"| UI

    OP <-->|"next job: order,<br/>design, bottle spec"| API
    API -->|"design"| WRAP
    WRITE -->|"job file"| API
    OP -->|"job file: USB stick<br/>or serial cable"| LASER
```

### Components

| Name | Responsibility | Technology | Inputs | Outputs |
|---|---|---|---|---|
| Storefront and 3D studio | Customer designs on a 3D bottle | Next.js, React, three.js | Customer artwork, text, presets | A design, sent to the render service |
| Render service | Settles a design into a RowSet, cuts the job file, draws the picture | Server side, TypeScript, a Chromium pool | A design and a material profile | A job file and a picture |
| Platform API and operator CRM | Every `/api/*` route, payments, CRM, engrave push | Next.js, TypeScript | Designs, orders, operator actions | Orders, wrap jobs, engrave requests |
| Wrap and seam | Peak anchor, seam choice, column roll, 180 degree pre-turn | TypeScript, pure | Bitmap, circumference, peak position | Seam-rolled bitmap, `anchorMm`, joint offset |
| Controller job writer | Bitmap or run list to the controller's native job file | TypeScript, pure | 1-bit bitmap or runs, options | `Uint8Array` job file |
| RowSet, emit, simulate | Canonical burn object, bytes, preview picture | TypeScript, typed arrays | Composed fragments, beam bounds | Frozen integer arrays with a content hash, coverage bounds |
| Terrain art | Elevation to deterministic SVG | Python, numpy, contourpy | Latitude, longitude, style | SVG and a recipe JSON with SHA-256 |
| Authorization analyzer | Static check of every route against a declared access policy | TypeScript compiler API | Route source files | Pass or fail with allowlist entries that carry reasons |
| Design-with-AI connector | A tool server that a chat assistant drives to edit a design | `mcp-handler`, zod | Assistant tool calls | Edits to the customer's studio session |
| Laser link | Loads the finished file onto the controller and sends control commands | TypeScript in the CRM: File System Access, WebSerial | A job file | A loaded job; the operator runs it |

What each core piece owns and must never do:

- Wrap and seam: owns no state. It must never move ink physically; a test asserts that choosing a seam does not change where any pixel burns.
- Job writer: owns nothing and touches no DOM. It must never default a row pitch silently; a stale default once produced a wrong pitch, and the option is now required.
- RowSet: frozen integer arrays plus a content hash. Only `compose()` can construct one.
- Simulator: takes a RowSet and a beam model and returns coverage bounds. It must never read a source image or a glyph.
- Terrain art: must never call a generative model. Same inputs give byte-identical SVG.
- CRM and gateway: card data and the laser trigger never reach the customer's client.

### Flow

1. The customer designs on the 3D bottle in the storefront, directly or through the connector.
2. The render service settles the design into rows of intervals (a RowSet); the browser only sends the design and draws the picture it gets back.
3. At engrave time the render service chooses the seam, rolls the rows, pre-turns 180 degrees and computes the anchor in one frame step (`toMachine` in `lib/burn/frame.ts`). `prepareWrapJob`, described below, is the same transform in its earlier bitmap form.
4. The frame maps rows to machine coordinates; the earlier bitmap writer rotated the bitmap 90 degrees and rasterized it into scan rows of spans.
5. The writer wraps the geometry in the controller's job framing and emits the bytes.
6. The operator's CRM session loads the file onto the controller (a USB stick download, or a cable push that stores the job rather than running it); the operator jogs to the peak, sets the origin and runs.

### Diagrams

```mermaid
flowchart LR
  A["3D studio or connector"] --> B["design sent to render service"]
  B --> H["RowSet"]
  H --> C["chooseSeamRows + roll"]
  C --> D["toMachine: anchor, 180 deg pre-turn"]
  D --> F["emit: job framing and encoding"]
  F --> G["job file to the operator's CRM"]
  H --> I["simulate: lo and hi bounds"]
  J["terrain_art SVG"] --> B
```

```mermaid
sequenceDiagram
  participant S as Studio (browser)
  participant C as CRM (browser)
  participant W as Render service
  participant L as Laser controller
  participant O as Operator
  S->>W: design
  W-->>S: picture of the burn
  C->>W: station job: design, material profile
  W-->>C: job file
  C->>L: USB stick or cable push (stored, not run)
  O->>L: jog to peak, set origin, run
```

### Key decisions

1. **One engine for preview and burn.** The job file was first generated in the browser with a load-only bridge (ADR-0012). Since 2026-11-05 the engine code runs only on a server render service, in a Chromium pool, and no engine code is served to a browser (ADR-0302, ADR-0311). Rejected: server-side generation under a node canvas, because font and anti-aliasing differences become silent drift between preview and burn.
2. **The seam is a placement choice, not a precision fix.** Rejected: tightening rotary accuracy. The evidence was a burn where the wrap distance was correct and the joint was still visibly misaligned.
3. **Interval beam, not a scalar radius.** Rejected: a Gaussian blur, because ablation makes marks bolder, so a blur moves the preview the wrong way.
4. **Static authorization matrix.** Rejected: relying on row-level security alone.
5. **Local gate receipts instead of hosted CI**, because the month's CI minutes ran out and the team chose to move the check onto the machine of whoever lands the work (see the paper below).

## Mechanics

### Seam selection

For an upright bitmap $B$ of width $w$ and height $h$, the cost of putting the joint before column $x$ is the number of rows where column $x$ differs from its predecessor:

$$\mathrm{cost}(x)=\sum_{y=0}^{h-1}\left[B_{y,x}\neq B_{y,(x-1)\bmod w}\right]$$

Cost is zero where neighbouring columns match, which covers empty columns, solid columns and horizontal-only lines. The direction is deliberate: rolling column $x$ to the wrap edge puts the join between $x-1$ and $x$, so the cost has to describe that pair or the seam lands one column off its own measurement. The measure counts safe joins, not safe columns, and there is always one fewer: eight empty columns offer seven safe joins.

`widestSafeRun` scans $2w$ entries so that a run straddling the array edge is one run, with its length capped at $w$. `chooseSeam` tries a cost limit of 0, then $\max(1,\lfloor 0.01h\rfloor)$, a tolerance for anti-aliasing and dither noise, and returns the centre of the widest run. If neither limit finds a run it returns the minimum-cost column with `fallback: true`. Complexity is $O(wh)$.

A comment in the source records a measurement. On a dense design with no empty column, the earlier empty-column rule parked the seam across 35% ink, while the cost rule found a 46-column solid band. On artwork with whitespace it found 269 usable columns against 69. I did not re-run this for the page; the test artwork is in the repository.

The viewer has a mirror of the run scan, and a test reads both source files and fails if the two loops drift. Seam behaviour is also covered in `seamPanel.test.ts` and `seamRows.test.ts`.

### Wrap job, anchor and coordinates

Rolling the bitmap by $s$ columns and shifting the anchor by the same arc leaves every pixel on the same physical spot. The chain is: roll, reverse the row-major array (which is the half turn), rotate 90 degrees counter-clockwise, rasterize. With circumference $C$, a point $u$ mm from the left edge and $v$ mm above the bottom lands at

$$X=v-a_x,\qquad Y=(C-u')-a_y,\qquad u'=(u-s\,C/w)\bmod C$$

so the anchor is $a=(v_{peak},\,C-u'_{peak})$, or $a_y=0$ when $u'=0$, which keeps $Y\in(0,C]$ and avoids negative rotary coordinates. Defaults: peak $v=39$ mm above the area bottom, and peak $u$ at the seam centre, so one blank region serves three purposes: the head parks on the logo, the logo lives in the blank band, and the joint hides there too. `jointOffsetMm` reports where the joint lands physically, normalized to $\pm C/2$, so a stale rotary offset shows up as a large number before a burn rather than after.

Tests (`wrapJob.test.ts`, 17 cases): a marker at the peak must burn at $(0,0)$ within 3 mm, where one pixel is 2 mm; an off-peak marker lands at its offset; seam choice must not move ink modulo $C$.

### Job writer (approach)

The writer emits the controller's native job format. I describe the geometry and row mapping here and deliberately not the encoding. Since 2026-09-02 (ADR-0159) the shipping export composes a RowSet and emits from it; the bitmap writer in `lib/conversion/rdwrite.ts` that the next sections and three of the code excerpts describe is no longer the export path, but it remains in the repository with its tests, and the rules it records are implemented again in the row-set path (`lib/burn/frame.ts`, `lib/burn/rowset.ts`). A vendor-file corpus test covers six files, four produced by the vendor's own software and two by our own handoff tool.

- Production profile: 0.1 mm row pitch, 350 mm/s, 54% power. A comment records that this is equal energy to an earlier 35% setting at a 0.065 mm pitch.
- Scanning is bidirectional: odd rows reverse span order and direction.
- Time model: $t=\frac{L_{cut}+L_{travel}}{v}+N_{rows}\,T$, with $T=0.235$ s per row, calibrated from one burn. That burn took 2,369 s measured, of which 1,453.7 s was motion, over 3,887 rows, so $T=(2369-1453.7)/3887$. It is one sample on one geometry and the source says so.

### Row sampling and the cyclic lattice

Tests: `scanRowSampling.test.ts` (13 cases) and `ringSeam.test.ts` (11 cases).

- Bitmap row for scan row $r$ is $b(r)=\lfloor r\,h_b/n_s\rfloor$, where $n_s$ is the row span. Multiply before dividing. The form $\lfloor (r/n_s)\,h_b\rfloor$ looks equivalent and is not: in floating point $(29/1750)\cdot 1750$ evaluates to 28.999999999999996 and floors to 28, so bitmap row 29 was never read. Measured before the fix: 50 of 1,750 rows (2.9%) at a 175 mm band, and 109 of 2,880 (3.8%) at 288 mm. A horizontal hairline on a lost row vanished from the file.
- Floor, not round. Rounding is not surjective when the bitmap rows equal the scan rows: an 11-row bitmap on 11 scan rows loses row 5, because round(5.5) is 6.
- Point sampling, not coverage. A point sample of a periodic pattern is unbiased: measured 13% ink gives 14% of rows fired, and 33% gives 33%. Promoting features to the nearest row inflates ink by 2 to 2.7 times and drives fine detail to solid black.
- Ring topology. For a closed band the row count is $\mathrm{round}(C/p)$ with no inclusive end row. Measured 2026-09-02: a 288 mm band at 0.1 mm emitted 2,881 rows onto a 2,880-point cyclic lattice, so row 0 and row 2880 were the same physical line and the seam column burned twice. The closed-ring mode is opt-in, because the vendor corpus shows flat strips legitimately have inclusive endpoints (a 100.000 mm strip emits 1,001 rows).
- The tests fold emitted $Y$ modulo $C$ and assert that no two rows share a physical line. The old behaviour is pinned as a failing-by-design case so a revert cannot be silent.

### RowSet and simulator

Tests: `simulate.test.ts` (49 cases), `emitRd.test.ts`, `orientationParity.test.ts`.

**RowSet.** Integer micrometre intervals stored in flat `Int32Array`s (`rowOff`, `v0`, `v1`), sorted, disjoint and coalesced. The type is branded so that only `compose()` can build one, and it carries a content hash. The preview and the written file both derive from this one object, so they cannot disagree. Measured at 1.26 million intervals: the boxed form took 201 MB and 602 ms to structured-clone to a worker; the flat form takes 9.6 MB and 1.9 ms. Rows are multiples of 100 um and the run axis is 1 um (a 23 um run in one vendor file fits the 23.617 um source pixel).

**Beam.** `BeamRadius = {loUm, hiUm, evidence}`. `simulate` returns both bounds and the caller draws the gap, so unmeasured uncertainty is visible in the picture. The source states that the 5 um agreement cross-check is circular, and that dense fields close faster than the linear model predicts (127 DPI predicted, 102 measured).

**Bloom.** The growth radius is $r(f)=r_{iso}+(r_{solid}-r_{iso})f$, where $f$ is the exact inked fraction of a $(2k+1)$-row window of reach $\pm$`reachUm` around each interval. Intervals keep their endpoints: growth is applied on four sides with quarter-disc corners, because squaring the corners fused a lone pixel's diagonal neighbour to 27/255. It is a per-row cursor sweep, since the rows are sorted and disjoint. A quadratic version took 42 s on a 50% dither (about 438 runs per row); the source claims the sweep does about 1,000 times less work, which I did not re-time. On a ring the window wraps, and `reachRows` is capped at $\lfloor (n-1)/2\rfloor$ so the window cannot count a row twice.

**Ablation gate.** `ablationTone` classifies each run by its length: below `partialUm` it is bare, below `metalUm` partial, otherwise metal. Measured 2026-10-03 at 0.1 mm, 350 mm/s, 54%: runs of 25 and 50 um leave nothing, 75 um is faint, 100 um gives small metal dots. The caveat in the source is that this was read on isolated strokes only.

**Known limits.** The second burn-test results table is empty. No caliper measurement of a laser mark width exists. The linear bloom under-predicts closure in dense fields.

### Terrain art

The pipeline is: elevation model, bilinear heightfield, PCA orientation, parallel cross-sections, a fixed orthographic camera, near-to-far hidden-line removal, SVG, and a recipe JSON with a SHA-256.

- Orientation: take cells above the 55th elevation percentile, weight them by $z-z_{55}$, compute the weighted mean and covariance, take `eigh`, and use the dominant axis angle modulo 180. Sections are cut at that angle plus 90 degrees. Fewer than 8 qualifying cells returns angle 0.
- Occlusion: resample each section onto a shared 1,000-point screen-x grid, walk nearest first, and a point is visible if and only if its screen $y$ is below the running minimum (`y_on_grid < skyline`); then update `skyline = min`. Runs under 2 points are dropped. Complexity is $O(n\cdot g)$ for $n$ sections and grid size $g$.
- Contour mode: iso-elevation loops via `contourpy`; the plinth outline comes from a PRNG seeded by a hash of the latitude and longitude.
- Determinism: the same inputs give byte-identical SVG, and the README states a rerun diff was clean. The rule was amended on 2026-08-14 to bind to inputs rather than coordinates, because road and building tiles come from a periodically rebuilt planet extract.
- Defects: `simplification_tolerance_m` is read only by contour mode; the README says it is not yet applied to the section output. The README's example renders were produced on synthetic terrain in a sandbox with no network, so its Half Dome images are not real elevation.
- Tests: I found a regression check that refuses to publish a studio build that loses names the shipped one has (born of a drift on 2026-08-27) and a studio lint. I did not find a Python unit-test suite.

### Authorization analyzer (approach)

A pure module over the TypeScript compiler AST. For each exported route handler it checks three things: the handler declares an access class in a manifest; the declared class has code evidence in the handler (the matching guard call); and reads or writes of customer-owned tables are filtered by an owner column. Analysis is per file and follows same-file calls only, so a miss is resolved by an allowlist entry with a written reason and never by a silent skip. A dynamic tier exists with its own test. The static check is one step of the landing gate.

### Agent workflow

The coordination mechanics are described in the paper listed below: claims in a shared state file, one agent per worktree, hooks, a signed local gate and batch landing.

## Code

### Seam cost and circular run scan

`lib/laser/seam.ts`

```typescript
export function seamCost(bmp: UprightBitmap): Uint32Array {
  const { w, h, data } = bmp;
  const cost = new Uint32Array(w);
  for (let x = 0; x < w; x++) {
    const px = (x + w - 1) % w;
    let d = 0;
    for (let y = 0; y < h; y++) {
      const row = y * w;
      if (data[row + x] !== data[row + px]) d++;
    }
    cost[x] = d;
  }
  return cost;
}

// ...

export function widestSafeRun(
  cost: ArrayLike<number>,
  w: number,
  limit: number,
): { bestStart: number; bestLen: number } {
  let bestStart = -1;
  let bestLen = 0;
  let runStart = -1;
  let runLen = 0;
  for (let i = 0; i < 2 * w; i++) {
    if (cost[i % w] <= limit) {
      if (runLen === 0) runStart = i;
      runLen++;
      const len = Math.min(runLen, w);
      if (len > bestLen) {
        bestLen = len;
        bestStart = runStart % w;
      }
    } else runLen = 0;
  }
  return { bestStart, bestLen };
}
```

The cost of a joint is the number of rows where a column disagrees with its predecessor, so empty columns, solid columns and horizontal lines all cost zero. The predecessor direction matches how `rollColumns` places the join. The run scan walks the array twice so a stretch that wraps around the band is found as one run. One function owns the measure and the viewer mirrors the loop under a drift test.

### Wrap job anchor algebra

`lib/laser/wrapJob.ts`

```typescript
const mod = (v: number, m: number): number => ((v % m) + m) % m;

export function prepareWrapJob(spec: WrapJobSpec): WrapJob {
  const { bitmap, circumferenceMm: C, bandMm } = spec;
  const peakV = spec.peakVMm ?? PEAK_ABOVE_AREA_BOTTOM_MM;
  void bandMm; // part of the spec for callers/tests; the anchor math needs only V and C

  const seam = spec.chooseSeamBand
    ? chooseSeam(bitmap)
    : { shiftCols: 0, gapCols: 0, fallback: false };
  const rolled = rollColumns(bitmap, seam.shiftCols);

  // Pre-turn 180° for the controller (ADR-0075). Reversing row-major IS the half turn.
  const turned = Uint8Array.from(rolled.data);
  turned.reverse();

  const mmPerCol = C / bitmap.w;
  const shiftMm = seam.shiftCols * mmPerCol;
  // Default: the peak IS the seam-band center (u′ = 0, the wrap edge). The head parks on
  // the logo, the logo lives in the blank band, the seam joint hides there too — one blank
  // region serves all three. A supplied peakUMm overrides for designs with a real logo
  // window. With u′ = 0, ay = 0 keeps every Y in (0, C] — no negative rotary coordinates,
  // which also spares the controller's soft-frame check where the design allows it.
  const peakU = spec.peakUMm ?? shiftMm;
  const uPrime = mod(peakU - shiftMm, C);

  // The joint sits at rolled u′ = 0, whose physical angle from the park spot is u′peak.
  const jointRaw = uPrime;
  const jointOffsetMm = jointRaw > C / 2 ? jointRaw - C : jointRaw;

  return {
    bitmap: { w: bitmap.w, h: bitmap.h, data: turned },
    anchorMm: { x: peakV, y: uPrime === 0 ? 0 : C - uPrime },
    peakUMm: peakU,
    seam: {
      shiftMm,
      gapMm: seam.gapCols * mmPerCol,
      fallback: seam.fallback,
      jointOffsetMm,
    },
  };
}
```

Rolling the bitmap and shifting the anchor by the same arc keeps every pixel on its physical spot, which is why the seam is free to move. The reported joint offset exposes a wrong anchor before a burn. The marker tests pin the whole coordinate chain to a 3 mm tolerance in software. The production orientation constant is still recorded in the source as not confirmed by burning an asymmetric glyph on a bottle.

### Row sampling: multiply before dividing

`lib/conversion/rdwrite.ts`

```typescript
  // The denominator that maps scan rows onto source rows: spans between rows on a strip
  // (nRows-1 gaps), spans the whole cycle on a ring (nRows gaps, the last one wrapping).
  const rowSpan = closedRing ? nRows : Math.max(1, nRows - 1);
  const bw = bitmap.w;
  const bh = bitmap.h;
  const mx = (col: number): number => rnd((col / bw) * widthUm - ax);
  const my = (ri: number): number => heightUm - ri * intervalUm - ay;
  /**
   * WHICH BITMAP ROW THIS SCAN ROW READS. Point sampling — one bitmap row per scan
   * row, no coverage, no averaging. That is the rule, and it is the right one: a
   * point sample of a periodic pattern is UNBIASED, so a hatched region emits ink
   * in proportion to its true coverage (measured: 13% ink -> 14% of rows fired,
   * 33% -> 33%). Anything that promotes features to the nearest row instead
   * inflates by 2-2.7x and drives fine detail to solid black.
   *
   * MULTIPLY BEFORE DIVIDING. `floor((ri / (nRows-1)) * bh)` looks
   * equivalent and is not: at the production band it evaluates (29/1750)*1750 as
   * 28.999999999999996 and floors to 28, so scan row 29 reads row 28 and BITMAP
   * ROW 29 IS NEVER READ BY ANYTHING. It is not a gap in the burn — it is a
   * duplicate of the row above, and one 0.1 mm band of the customer's artwork
   * silently discarded. Measured before this fix, by band height:
   *
   *     175 mm ->  50 of 1750 rows never sampled (2.9%)
   *     160 mm ->  60 of 1600 (3.8%)
   *     288 mm -> 109 of 2880 (3.8%)
   *     200 mm ->  12 of 2000 (0.6%)
   *
   * Unpredictable, because it is float noise rather than a ratio. A horizontal
   * hairline landing on one of those rows was deleted from the .rd outright — the
   * across-rows twin of the thin-line bug, and invisible for exactly as long.
   *
   * STILL floor, NOT round. floor is the geometry: scan row ri sits at depth
   * ri*interval from the top, and that depth lies inside bitmap row
   * floor(ri*bh/(nRows-1)). Rounding shifts the sample half a row and stops being
   * surjective where bh == nRows — an 11-row bitmap on 11 scan rows loses row 5,
   * because round(5.5) is 6. The bug was never floor; it was dividing first.
   */
  const bRow = (ri: number): number => {
    const by = Math.floor((ri * bh) / rowSpan);
    return by < 0 ? 0 : by >= bh ? bh - 1 : by;
  };
```

The row map is a single integer-friendly expression, and the cyclic denominator is selected by topology. The comment records the measured damage so the reason for the odd-looking order of operations survives. Tests reproduce the old failure so a revert fails loudly.

### Bloom as an exact-fill cursor sweep on a ring

`lib/burn/simulate.ts`

```typescript
export function bloom(rs: RowSet, radiusUm: number | BloomRadii): Bloom {
  const radii = normaliseRadii(radiusUm, rs.pitchUm);
  const n = rs.nRows;
  const total = rs.rowOff[n];
  const growUm = new Float32Array(total);
  const fill = new Float32Array(total);
  const wrap = rs.topology === "ring";

  let reachRows = Math.max(1, Math.round(radii.reachUm / rs.pitchUm));
  // ...
  if (wrap) reachRows = Math.max(1, Math.min(reachRows, Math.floor((n - 1) / 2)));

  const win = 2 * reachRows + 1;
  const cursor = new Int32Array(win);
  const rowOfWin = new Int32Array(win);

  for (let k = 0; k < n; k++) {
    const a = rs.rowOff[k];
    const b = rs.rowOff[k + 1];
    if (a === b) continue;

    // ...
    let considered = 0;
    for (let dk = -reachRows; dk <= reachRows; dk++) {
      const ci = dk + reachRows;
      const kk = wrap ? (((k + dk) % n) + n) % n : k + dk;
      if (!wrap && (kk < 0 || kk >= n)) {
        rowOfWin[ci] = -1;
        continue;
      }
      rowOfWin[ci] = kk;
      cursor[ci] = rs.rowOff[kk];
      considered++;
    }

    for (let i = a; i < b; i++) {
      const wa = rs.v0[i] - radii.reachUm;
      const wb = rs.v1[i] + radii.reachUm;
      const windowLen = wb - wa;
      let covered = 0;
      for (let ci = 0; ci < win; ci++) {
        const kk = rowOfWin[ci];
        if (kk < 0) continue;
        const end = rs.rowOff[kk + 1];
        let j = cursor[ci];
        while (j < end && rs.v1[j] <= wa) j++;
        cursor[ci] = j;
        for (; j < end && rs.v0[j] < wb; j++) {
          const o = Math.min(rs.v1[j], wb) - Math.max(rs.v0[j], wa);
          if (o > 0) covered += o;
        }
      }
      // ...
      const f =
        considered > 0 && windowLen > 0 ? Math.min(1, covered / (considered * windowLen)) : 0;
      fill[i] = f;
      growUm[i] = radii.isoUm + (radii.solidUm - radii.isoUm) * f;
    }
  }
  // ...
```

Because each row's intervals are sorted and disjoint, one monotone cursor per neighbouring row finds the overlap without rescanning, which is what replaced the quadratic version. The fill fraction is exact, not sampled. On a ring the neighbour index wraps, so the seam is treated as the middle of the artwork instead of its edge, and the window is capped so it never laps itself. Rows outside a strip are not counted as empty.

### Hidden-line removal by running skyline

`terrain_art/render/occlusion.py`

```python
def resolve_visibility(sections_screen: list, near_to_far_order: list[int],
                        grid_size: int = 1000) -> list[VisibleRun]:
    """sections_screen[i] must expose .screen_x / .screen_y (see camera.Projected)."""
    all_x = np.concatenate([s.screen_x for s in sections_screen])
    xs_grid = np.linspace(all_x.min(), all_x.max(), grid_size)

    skyline = np.full(grid_size, np.inf)
    all_runs: list[VisibleRun] = []

    for idx in near_to_far_order:
        proj = sections_screen[idx]
        y_on_grid = _resample_to_grid(proj.screen_x, proj.screen_y, xs_grid)
        valid = ~np.isnan(y_on_grid)
        visible = valid & (y_on_grid < skyline)
        all_runs.extend(_extract_runs(idx, xs_grid, y_on_grid, visible))
        skyline = np.where(valid, np.minimum(skyline, y_on_grid), skyline)

    return all_runs
```

Sections are walked nearest first against a single array holding the highest point drawn so far at each screen column. A point is visible only if it rises above that skyline, then the skyline is updated. It is a classic painter-style hidden-line pass with one shared grid, so cost is linear in sections times grid size and the output is deterministic.

### Weighted principal axis of a landform

`terrain_art/geometry/orientation.py`

```python
def dominant_axis_deg(hf: Heightfield, elevation_percentile: float = 55.0) -> float:
    dem = hf.dem
    z = dem.z
    xs = dem.x
    ys = dem.y
    gx, gy = np.meshgrid(xs, ys)

    threshold = np.nanpercentile(z, elevation_percentile)
    mask = z >= threshold
    if mask.sum() < 8:
        return 0.0

    pts_x = gx[mask]
    pts_y = gy[mask]
    weights = (z[mask] - threshold)
    weights = weights / max(weights.sum(), 1e-9)

    mean_x = np.sum(pts_x * weights)
    mean_y = np.sum(pts_y * weights)
    dx = pts_x - mean_x
    dy = pts_y - mean_y

    cov = np.array([
        [np.sum(weights * dx * dx), np.sum(weights * dx * dy)],
        [np.sum(weights * dx * dy), np.sum(weights * dy * dy)],
    ])
    eigvals, eigvecs = np.linalg.eigh(cov)
    dominant = eigvecs[:, np.argmax(eigvals)]
    angle = np.degrees(np.arctan2(dominant[1], dominant[0]))
    return float(angle % 180.0)
```

Only cells above the 55th elevation percentile count, weighted by height above that threshold, so the ridge line dominates and flat lowland does not. The dominant eigenvector of the weighted covariance gives the ridge direction and sections are cut perpendicular to it. Few qualifying cells fall back to a fixed angle rather than a noisy fit.
