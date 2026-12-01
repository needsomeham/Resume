## Overview

**Why this project is here.** It shows deep research, the building of connections, and staying with one problem until it gives an answer. It also spans a change in how this kind of work gets done: the early years were slow and by hand, and the complete trading system was built with AI agents in June 2026.

### The road

1. **A problem from a class.** The idea of a currency cycle that returns more than it started with came out of coursework.
2. **Research.** I studied the space and how long a solution takes to compute, and refined the assumptions.
3. **Data.** I pulled and cleaned historical tick data, then backtested.
4. **Literature.** I read the papers and found the mathematical limit on computing the paths.
5. **Engineers.** I brought on two electrical engineers to help with security, speed and an ASIC design.
6. **Connections.** A multi-year gap went to finding the right people. It ended when I found a business partner from institutional FX.
7. **The pitch.** We proposed the strategy to Graham Capital.
8. **Alone again.** The business partner left.
9. **With agents.** In 2026 I attempted it as a solo venture and built the system described on this page with AI agents.
10. **Shelved.** The regulatory finding below ended it: the strategy needs an institutional partner.

What I take from it: the bottleneck moved. Steps 1 to 8 took years, because the reading, the data work and the building were all slow. Step 9 was built, deployed and tested in June 2026. With a clear end goal, building is no longer the slow part. Picking the goal, and staying until there is a verdict, still is.

### The system

Iterum Capital was my attempt to turn multi-leg spot FX arbitrage into a trading system. A cycle of currencies is profitable when the product of exchange rates around it exceeds one, $F=\prod_i r_i>1$, where each $r_i$ is the executable side of the quote, so spreads are already inside $F$. I backtested the idea on historical tick data (11.4M events in 2023 and 12.2M in 2024, one trade per event on its first profitable tick) and proposed it to Graham Capital. I then built a two-machine system joined by an HMAC-SHA256 framed WebSocket.

A Linux host runs only the search. A Windows host owns the broker connection, keeps a single 23x23 currency-indexed matrix store, and treats each received path as untrusted. It canonicalizes the path, re-prices it, runs six pure pre-trade checks, fsyncs an intent record to a write-ahead log, then fires concurrent IOC legs with a monitored unwind to USD. The repository's search is a placeholder with a Bellman-Ford stand-in.

There are 345 test functions. A 2026-06-12 paper run sustained about 94 to 376 paths per second with zero drops. An audit of the live host and source produced 36 findings; not all of them are fixed.

Status: paper trading only. Live profit was never demonstrated. The broker requires institutional (ECP, roughly $10M) status for this style of leveraged FX, and paper accounts do not enforce that rule, so the paper fills were a false positive for the concurrent-leg design. A sequential, never-net-negative variant may be permitted, but it is untested.

## Architecture

### System map

The full system. Thick edges cross the signed link between the two machines; nothing on System Two can reach the broker.

```mermaid
flowchart TD
    IB["Broker gateway<br/>quotes, orders, account"]

    subgraph s1["System One: execution machine"]
        MD["Market data handler"]
        MS["Market state<br/>23 x 23 rate matrices<br/>generation counter"]
        FW["Forwarder<br/>signs and ships quotes"]
        RB["Rebase and de-duplicate<br/>canonical cycle rotation"]
        PE["Path engine<br/>11-state machine<br/>one path in flight"]
        CK["Six pre-trade checks<br/>and leg builder"]
        WAL[("Write-ahead log<br/>fsynced")]
        RC["Boot reconciler<br/>halts on any mismatch"]
        EX["Path executor<br/>concurrent legs, monitor, unwind"]
        PT["Path tracker<br/>live book of paths"]
    end

    subgraph cc["Control center (separate process)"]
        DASH["Operator dashboard"]
    end

    subgraph s2["System Two: search machine"]
        WS["Link server<br/>single peer, rate limit"]
        VF["Frame verifier<br/>magic, version, MAC, sequence, timestamp"]
        M2["Matrix copy"]
        ST["Search thread<br/>Numba, GIL released<br/>placeholder search"]
    end

    IB -->|"bid, ask, sizes"| MD
    MD -->|"one changed cell"| MS
    MS -->|"quote"| FW
    FW ==>|"signed MARKET_DATA"| WS
    WS --> VF
    VF -->|"valid quote"| M2
    M2 -->|"snapshot"| ST
    ST -->|"index path"| WS
    WS ==>|"signed TRADE_PATH"| RB
    RB -->|"canonical path"| PE

    PE -->|"path to admit"| CK
    MS -->|"re-price from own matrices"| CK
    CK -->|"legs, or the first failure"| PE
    PE -->|"PATH_INTENT and BASELINE"| WAL
    PE -->|"admitted legs"| EX
    EX -->|"IOC orders"| IB
    IB -->|"fills"| EX
    EX -->|"fills and residual report"| PE

    WAL -->|"journal view"| RC
    IB -->|"account snapshot"| RC
    RC -->|"boot decision"| PE

    MS -->|"price ticks"| PT
    PT -->|"telemetry"| DASH
    DASH -.->|"kill switch commands"| CK
```

### Components

| Name | Responsibility | Technology | Inputs | Outputs |
|---|---|---|---|---|
| Wire protocol (`shared/protocol.py`) | Pack, sign, verify frames | struct, hmac, msgpack | bytes or `Packet` | `Packet` or an auth result |
| Market state (S1) | Single source of truth for prices | numpy, `threading.Condition` | per-field ticks | matrix reads, generation counter |
| Forwarder | Ship quotes out, receive paths | websockets, asyncio | quotes; `TRADE_PATH` frames | signed frames; path messages |
| Path engine | 11-state machine, admission, durability | asyncio | path messages | ACK status, WAL records, executor calls |
| Checks and leg builder | Pure admission logic and sizing | dataclasses | currencies, `CheckContext` | legs or the first failure |
| Path executor | Place legs, monitor fills, unwind | ibapi | legs | fills, residual report |
| WAL and reconciler | Durable journal, boot decision | json, `os.fsync` | records; WAL view plus account snapshot | replayed state; boot decision |
| Path tracker | Live book of emitted paths, best-path read | numpy | paths, price ticks | best path, aggregates |
| S2 server | Authenticated single-peer endpoint | websockets, uvloop | frames | signed frames |
| S2 search thread | Search a matrix snapshot | numba `nogil` | matrix snapshot | index path |
| Control center | Operator telemetry and commands, about 4 Hz | separate process, web server | telemetry snapshot | dashboard, command queue |

### Flow

1. The broker callback delivers one changed field (bid, ask, bid size or ask size). S1 writes only that matrix cell under a lock and bumps a generation counter.
2. The forwarder sends a signed `MARKET_DATA` frame. The path tracker is notified off the trade path.
3. S2 validates the frame (rate limit, magic, version, MAC, sequence, timestamp), folds the quote into its own matrices, bumps its generation and wakes the search thread.
4. The search thread snapshots the matrices, searches with the GIL released, and aborts if a newer generation lands.
5. A drain step maps indices to currency codes and sends a signed `TRADE_PATH`.
6. S1 rebases the cycle to a canonical rotation, applies content de-duplication, then admits the path: WAL de-duplication, six checks, fsynced `PATH_INTENT` and `BASELINE`, then the ACCEPTED status (the ACK frame back to S2 is off by default).
7. The executor fires the legs concurrently and monitors fills. Success sweeps residue to USD; a fault unwinds to USD. The engine then holds in SETTLING for a time floor (48 hours by default).

```mermaid
flowchart LR
  IB[Broker API] --> MS[S1 market state]
  MS --> FW[Forwarder]
  FW -- "signed WebSocket" --> WS[S2 server]
  WS --> AT[S2 search thread]
  AT --> WS
  WS -- TRADE_PATH --> PR[Rebase and de-dup]
  PR --> PE[Path engine FSM]
  MS --> PE
  PE --> WAL[(WAL journal)]
  PE --> EX[Path executor]
  EX --> IB
  MS --> PT[Path tracker] --> CC[Control center]
```

```mermaid
stateDiagram-v2
  [*] --> BOOT
  BOOT --> RECONCILING
  RECONCILING --> IDLE: flat, WAL clean
  RECONCILING --> SETTLING: settled, still in lockup
  RECONCILING --> HALTED: anything else
  IDLE --> PLACING: admitted, intent fsynced
  PLACING --> MONITORING
  MONITORING --> SUCCESS
  MONITORING --> FAULT
  MONITORING --> HALTED: unconfirmed legs
  SUCCESS --> SETTLING: residual swept
  FAULT --> UNWINDING
  UNWINDING --> SETTLING: flat
  UNWINDING --> HALTED: could not flatten
  SETTLING --> IDLE
```

CHECKING is defined in the state enum but never entered: admission runs the checks synchronously and a rejected path leaves the engine in IDLE. The engine allows at most one path in flight. A path arriving in any state other than IDLE is rejected by the settlement check.

### Key decisions

1. **Split search from execution and treat the link as hostile.** S2 holds only the search and never sees the broker, balances or order state. S1 re-prices every path from its own matrices, so a compromised S2 can inject paths but cannot read the account or place orders directly; a path becomes an order only if it passes the six checks on S1's own prices. Rejected: a single box, which shares one blast radius.
2. **Concurrent IOC legs with a monitored unwind, not combo orders.** The broker's spot FX has no atomic multi-leg primitive. Rejected: combo orders and global cancel. This decision was later invalidated on regulatory grounds (Mechanics 11).
3. **Additive message types, no version bump.** `TRADE_PATH` (0x06) and `MARKET_DATA_BATCH` (0x07) were added without changing `VERSION`, because the version is checked on every packet and a bump mid-deploy severs a live link. The cost is that the version byte no longer trips on accidental drift.
4. **Alert-only boot reconciliation.** On a non-clean account the engine halts and notifies a human. It never trades on startup. Rejected: an auto-flatten supervisor.
5. **Raise the rate cap rather than batch quotes.** One core measured `unpack_packet` at 340,401 per second (2.94 microseconds) and `apply_quote` at 786,891 per second (1.27 microseconds). I raised the S2 frame cap to 15,000 per second at no added latency. Rejected as the default: coalescing quotes into batches, which is implemented but off because it adds up to the batch window in latency.

## Mechanics

### 1. Wire protocol

Frame layout, big-endian: `[MAGIC:4][VERSION:1][MSG_TYPE:1][SEQ:8][TS_us:8][HMAC:32][LEN:4][payload]`. The header is 22 bytes and fixed overhead is 58 bytes. The payload is msgpack. The MAC is

$$\mathrm{MAC}=\mathrm{HMAC\text{-}SHA256}_K(\text{header}\,\|\,\text{payload}),$$

compared with `hmac.compare_digest`. Validation order: minimum length, magic, version, declared length equals actual length, MAC, `seq > last_seq`, timestamp window, msgpack decode, message-type lookup. The MAC check comes before the sequence and time checks, so unauthenticated bytes never influence state. A frame is rejected if its age exceeds 500 ms or it is more than 50 ms in the future; both bounds are environment-overridable and documented as test-only.

Message types: MARKET_DATA 1, TRADE_BATCH 2 (legacy), ACK 3, HEARTBEAT 4, ERROR 5, TRADE_PATH 6, MARKET_DATA_BATCH 7. Heartbeats run every 5 seconds with a 15-second timeout.

Invariants. S2 sends every outbound frame through one function that allocates the sequence number and sends under a single `asyncio.Lock`, so wire order equals sequence order. A frame with bad magic is dropped silently and consumes no sequence number; other failures get a signed `ERROR` reply. The server accepts one connection at a time, with a source allowlist and a 1 MiB message cap.

Caveats. The 50 ms future bound requires clocks synchronized to well under that.

Tests (`tests/unit/shared/test_protocol.py`, 14): round trip for every message type, a payload bit flip gives `INVALID_HMAC`, wrong key, replay at equal and lower sequence, strict increase, bad magic.

### 2. Rate limiting

A token bucket with capacity and refill rate $r=\texttt{max\_rps}$: $\tau\leftarrow\min(r,\ \tau+r\,\Delta t)$, admit if $\tau\ge 1$. It runs before authentication and counts frames, not quotes.

Defect found in measurement: the code default is 500 frames per second, while the broker feed peaks near 2,000 callbacks per second (832 assembled ticks per second in the live run). At the default the limiter silently decimated the book. The fix was configuration, 15,000 in the service environment, so the code default and the deployed value differ. I found no dedicated test for the limiter.

### 3. Market state

Twelve 23x23 numpy matrices, indexed by a fixed currency rank. For pair BASE.QUOTE, cell $M[\text{BASE},\text{QUOTE}]$ holds the bid (selling the base) and $M[\text{QUOTE},\text{BASE}]$ holds $1/\text{ask}$ (buying the base), so

$$F=\prod_k M[c_k,c_{k+1}]$$

already includes every spread. Alongside the rate matrix are a log matrix, per-side receive timestamps (monotonic clock), liquidity, freshness arrays, and an independent reference feed set (off by default). Cells that have not ticked read 0.0, so a path through one has $F=0$ and fails closed. The diagonal is fixed at 1.0 so short paths can be padded to a fixed width. Writes touch only the field that ticked, under one `Condition` and a generation counter. On S2 the generation is also published to an integer box that the compiled search polls. Bad quotes (unknown currency, non-positive price) are counted and skipped.

Tests (`test_market_state.py`): diagonal padding, per-side stamping, reference-feed isolation, a concurrency smoke test.

### 4. Path canonicalization

One directed cycle arrives in $n$ rotations. `rebase_cycle` rotates a closed loop to a deterministic anchor: USD if present, otherwise the lowest currency rank, with unknown currencies last. It re-closes the loop, preserves direction, is idempotent, and returns non-loops unchanged. Cost is $O(n)$. It runs at S1 ingress and optionally at S2 emit, after which the other side is a no-op.

Tests (`test_paths.py`, 10): three rotations collapse to one tuple, direction preserved, idempotence, short and empty inputs, input not mutated, an unknown currency never anchors, and both machines share one currency order of exactly 23 unique entries. The behavior of the rebase on unusual path shapes from a real search is untraced.

### 5. Content de-duplication

Every re-emission gets a fresh `path_id`, so WAL id-dedupe cannot catch repeats of a standing cycle. In one run a single wide cycle was re-emitted about 12,600 times. `PathDedup` keeps `{canonical cycle tuple: last pass time}` and admits one emission per cycle per window (default 2.0 s). The map sweeps expired entries once it passes 8,192. It is a throttle rather than a filter, so a recurring real edge is re-evaluated each window. It is not thread-safe by design, because it is used from a single loop task.

### 6. The six pre-trade checks

Pure functions of `(currencies, CheckContext)`, evaluated in fixed order, returning the first failure:

1. **Structure.** Opens and closes on USD, no degenerate edge, every edge in the edge plan. Path length is deliberately unbounded.
2. **Settlement and capital.** Engine IDLE, not in lockup, settled USD above zero.
3. **Sizing.** $S=\min(S_{acct},\,L\cdot\text{EDGE\_FACTOR})$, where $S_{acct}$ is a fixed edge size (default 25,000) or $\lfloor \text{settled}/N\cdot 0.97\rfloor$ in full-value mode, capped by per-path and per-leg notional ceilings. Leg quantity is $q=\lfloor S/\text{usd\_per(base)}\rfloor$ in whole units, because the broker rejects fractional FX quantity (error 10318, found live on paper). A quantity below the broker's routing minimum is rejected, not rounded up. The limit price is $\lfloor \text{bid}(1-s)\rfloor_{tick}$ for a sell and $\lceil \text{ask}(1+s)\rceil_{tick}$ for a buy, with $s=2$ bp.
4. **Profit.** Absolute USD: $\Pi=(F-1)\,S>\text{threshold}$. Commission is not modeled here; the tracker models tiered FX commission ($0.2$ bp with a $2 minimum per order). Startup refuses a threshold of zero or less, while the engine dataclass defaults to 0.0 for tests.
5. **Staleness.** Per-pair quote age at most 250,000 us, positive quotes, a crossed book (bid above ask) rejected, a locked book allowed, and a whole-feed gap at most 1,000,000 us. The crossed-book rule exists because bid and ask arrive in separate callbacks, and a fresh bid over a stale ask fakes $F>1$. All timing uses the monotonic clock.
6. **Kill and safe mode.** The kill switch (in-process trip or a file on disk), safe mode blocking the live port (default on), and a daily path cap (default 1).

Tests (`test_checks.py`, 23): liquidity throttling, zero liquidity, crossed versus locked book, structure failures, lockup, insufficient capital, profit-gate boundaries, stale pair, silent feed, kill switch, safe mode, daily cap. `test_leg_builder.py` covers rounding.

### 7. Write-ahead log and boot reconciliation

Each append writes one compact JSON line, flushes, then calls `os.fsync` before returning. Record types: `PATH_INTENT`, `BASELINE`, `LEG_PLACED` (order id and perm id), `LEG_OUTCOME`, `OUTCOME`, `SETTLEMENT`, `HALTED`. A path id counts as seen the moment its intent is durable, and the engine ACKs only after that, so a retransmit cannot double-execute. Replay skips corrupt lines and rebuilds the status maps. Compaction is a stub that only logs; at under one path per day this is harmless, but it is not a high-frequency design.

`reconcile()` is pure. Its inputs are a WAL view and an account snapshot (non-USD cash valued in USD, plus working orders), with a 1.0 USD dust band. Decisions:

| Condition | Action |
|---|---|
| No history and account flat | clean, IDLE |
| No history and not flat | HALT |
| Prior run left HALTED | HALT |
| Last status not SETTLED (crash mid-path) | HALT |
| SETTLED but account not flat | HALT |
| SETTLED, flat, still inside lockup | restore SETTLING |
| SETTLED, flat, lockup elapsed | clean, IDLE |

If the broker query fails at startup, the engine halts (fail closed). Tests: `test_wal.py` (9: durability across restart, ordering, settlement accessor) and `test_reconciler.py` (12, every branch). Not done: a crash-injection restart on a live paper session.

### 8. Execution and unwind

Legs are placed as marketable-limit IOC orders by default (a configuration switch makes entry orders market orders; unwind orders are always market orders), each `LEG_PLACED` fsynced. The monitor keeps a max-observed-fill latch so a late `Cancelled, filled=0` cannot erase a partial fill. Success requires $\text{filled}\ge q(1-10^{-4})$, reject codes are terminal, and cancels are per order. The default timeout is 2.0 s. On success a residual sweep flattens intermediate dust. On a fault the engine unwinds each non-USD holding to USD in one hop with market orders and three retries (a 25 bp unwind slippage setting exists in the configuration, but the executor does not apply it), and halts if it cannot reach flat. Unconfirmed leg state (lost callbacks, a disconnect mid-fire) halts with outcome `RECONCILE`. Settlement then holds the engine for the time floor (48 hours) and accepts recovery within 2% of target.

Tests: `test_path_executor.py` (15) and `test_path_engine.py` (20), including engine scenarios with a fake executor and engine-plus-real-executor scenarios against a fake broker client. Exercised on a paper account: concurrent IOC placement, the fill monitor, unwind and residual sweep. A paper residue of roughly $17k was left unflattened as of the last record.

### 9. Path tracker

A live book of every emitted path, capacity 300,000, held in preallocated numpy arrays with a free-list and tombstones, so a path's slot never moves. Paths are `(rows, cols)` index arrays into the matrix and are priced as the row-wise product of the gathered cells. The current design is incremental: a tick changes one directed edge, and an edge-to-slots index lets the tracker scale only the affected paths by $\text{new}/\text{old}$. A Top-N list (N=50) is kept current on the same tick, and a low-cadence full pass re-gathers every factor exactly to clear floating-point drift. I have not benchmarked this design, so I make no latency claim for the best-path read.

Profit model for a USD-closed loop of $n$ legs:

$$\text{profit}=\frac{\text{settled}}{n}(F-1)-n\cdot\max\!\Big(\$2,\ \frac{\text{settled}}{n}\cdot 0.2\times10^{-4}\Big)$$

A path is evicted when net profit is negative, or, if the account is unfunded, when $0<F<1$. A factor of exactly zero (an unticked leg) is never evicted on that basis.

Freshness score: $\exp\!\big(-\sum_{\text{legs}}[\,age/iat+\tfrac12 z^2+\text{crossed}\,]\big)$, with a Poisson staleness term $age/iat$ against each edge's inter-arrival baseline, a cross-feed divergence term, and a crossed-book penalty of 1,000.

Open defect: the selection gate `S1_PATH_STALE_FLOOR` defaults to 0.0, so the score is displayed but does not exclude paths. The executor's own staleness check still guards real orders. Tests: `test_path_tracker.py` (32).

### 10. Search host

One process, two threads: an asyncio loop for ingest and emit, and a compiled search daemon. The daemon blocks on a generation `Condition`, takes a private snapshot so ingest is never blocked, searches with the GIL released, and bails if the live generation differs from the snapshot's. Numba warmup runs before the first live tick. Per-pass exceptions are counted, not fatal, and the main process supervises the thread.

The search in the repository is a placeholder, and a textbook Bellman-Ford negative-cycle detector stands in for pipeline tests. The paper-run throughput above was measured with that stand-in, so it characterizes the pipeline, not any strategy.

### 11. Regulatory finding

A memo dated 2026-06-24 found that U.S. retail clients cannot trade leveraged FX at the broker. Access is gated on Eligible Contract Participant status, about $10M in assets for an individual under CEA 1a(18). Concurrent legs let one leg fill before its predecessor and leave a transient negative balance, which the broker rejects for a non-ECP as "Order increases leveraged FX position". The 2026-06-08 paper success was a false positive because paper accounts do not enforce the rule. Settlement itself is not the constraint: a margin account trades through T+2.

The memo proposes a sequential loop that never goes net negative, which is a conversion chain a non-ECP may be allowed to run, at the cost of concurrency. Whether the edge survives sequential execution is unverified, and I found no test of it. The memo states it is not legal advice.

## Code

### Frame verification

`shared/protocol.py`

After the header is parsed, the receiver checks magic, version and length, then verifies the MAC in constant time before it looks at the sequence number or timestamp. That ordering means a forged frame cannot move the replay counter or leak timing information about state.

```python
    if magic != MAGIC:
        return AuthResult.INVALID_MAGIC, None

    if version != VERSION:
        return AuthResult.INVALID_VERSION, None

    # Parse HMAC and payload length
    hmac_start = HEADER_SIZE
    hmac_end = hmac_start + HMAC_SIZE
    received_mac = data[hmac_start:hmac_end]

    payload_len_start = hmac_end
    payload_len_end = payload_len_start + PAYLOAD_LEN_SIZE
    (payload_len,) = struct.unpack(PAYLOAD_LEN_FORMAT, data[payload_len_start:payload_len_end])

    if len(data) != FIXED_OVERHEAD + payload_len:
        return AuthResult.MALFORMED, None

    payload_bytes = data[payload_len_end:]

    # Verify HMAC (constant-time)
    expected_mac = _compute_hmac(key, header_bytes, payload_bytes)
    if not hmac.compare_digest(received_mac, expected_mac):
        return AuthResult.INVALID_HMAC, None

    # Replay protection
    if sequence <= last_sequence:
        return AuthResult.REPLAY, None

    # Timestamp window
    now_us = _now_us()
    age_us = now_us - timestamp_us
    if age_us > TIMESTAMP_STALE_US:
        return AuthResult.STALE, None
    if age_us < -TIMESTAMP_FUTURE_US:
        return AuthResult.STALE, None
```

### Cycle canonicalization

`shared/paths.py`

A directed cycle can be written starting at any of its members. This rotates it to one deterministic form, anchored at USD or else the lowest-ranked currency, so that the same loop always produces the same key for de-duplication. Direction is preserved, because reversing a loop is a different trade.

```python
    out = list(currencies)
    n = len(out)
    if n < 3 or out[0] != out[-1]:
        return out

    nodes = out[:-1]  # drop the repeated closing node
    if _USD in nodes:
        start = nodes.index(_USD)
    else:
        # Lowest canonical rank among the members (unknown currencies sort last, stably).
        unknown = len(rank)
        start = min(range(len(nodes)), key=lambda i: rank.get(nodes[i], unknown))

    rotated = nodes[start:] + nodes[:start]
    rotated.append(rotated[0])  # re-close the loop
    return rotated
```

### Durable append

`system1/subsystem2/wal.py`

Every journal record is written, flushed and fsynced before the in-memory status map is updated and before the function returns. The engine ACKs a path only after its intent record passes through here, which is what makes retransmit de-duplication and crash recovery trustworthy.

```python
    def _append(self, rtype: str, path_id: str, **fields) -> dict:
        self._seq += 1
        rec = {
            "seq": self._seq,
            "type": rtype,
            "ts_us": int(self._clock() * 1_000_000),
            "path_id": path_id,
            **fields,
        }
        self._fh.write(json.dumps(rec, separators=(",", ":")) + "\n")
        self._fh.flush()
        os.fsync(self._fh.fileno())
        self._status[path_id] = _status_for(rtype, rec, self._status.get(path_id))
        self._records.setdefault(path_id, []).append(rec)
        self._latest_path_id = path_id
        return rec
```

### Boot reconciliation decision

`system1/subsystem2/reconciler.py`

A pure function from the journal and a broker snapshot to one of three outcomes: come up idle, restore the settlement lockup, or halt for a human. It never touches the broker or places an order, which is why every branch can be unit-tested directly.

```python
    pid = wal.latest_path_id
    status = wal.status

    def halt(reason: str) -> ReconcileDecision:
        return ReconcileDecision(
            action=ReconcileAction.HALT, reason=reason,
            residual_by_ccy=residual, working_orders=working,
        )

    # 1. Empty journal — clean iff the account is genuinely flat.
    if pid is None:
        if flat:
            return ReconcileDecision(ReconcileAction.CLEAN_IDLE, "no prior path; account flat")
        return halt("surprise non-flat account with empty WAL")

    # 2. Prior run left this path HALTED — stay halted (manual reset only).
    if status == "HALTED":
        return halt(f"prior run left path {pid} HALTED")

    # 3. Crashed mid-path (reached intent/outcome but never SETTLEMENT) — always a human.
    if status not in _TERMINAL_OK:
        return halt(f"crashed mid-path {pid} (status={status})")

    # 4. Last path SETTLED but the broker shows we're not flat — surprise residual/order.
    if not flat:
        return halt(f"path {pid} SETTLED but account not flat")

    # 5. SETTLED + flat, still inside the settlement lockup — restore SETTLING, don't trade.
    sr = wal.settlement_record
    if sr is not None and sr.get("settle_until_us") is not None and now_us < sr["settle_until_us"]:
        return ReconcileDecision(
            action=ReconcileAction.RESTORE_SETTLING,
            reason=f"path {pid} settled; resuming lockup until {sr['settle_until_us']}",
            settle_until_us=int(sr["settle_until_us"]),
            expected_settled_usd=float(sr.get("expected_settled_usd") or 0.0),
        )

    # 6. SETTLED + flat + lockup elapsed (or never recorded) — clean.
    return ReconcileDecision(ReconcileAction.CLEAN_IDLE, f"path {pid} settled and flat")
```

### Pre-trade check orchestration

`system1/subsystem2/checks.py`

The six checks run in a fixed order and each raises on failure, so the first failure is the one reported and nothing downstream runs on bad input. Success returns the legs and the numbers that justified admission, which the engine then journals.

```python
def run_checks(currencies: list[str], ctx: CheckContext) -> CheckResult:
    """Run all six checks in order, returning the first failure or a success."""
    try:
        edges = check_structure(currencies, ctx)
        check_settlement(ctx)
        path_edge_volume, legs, s_account, liq_bound = check_sizing(edges, ctx)
        factor, profit = check_profit(legs, path_edge_volume, ctx)
        check_staleness(edges, ctx)
        check_kill_safemode(ctx)
    except CheckFailed as f:
        return CheckResult(ok=False, which=f.which, reason=f.reason, numbers=f.numbers)

    return CheckResult(
        ok=True,
        edges=edges,
        legs=legs,
        path_edge_volume_usd=path_edge_volume,
        s_account_usd=s_account,
        liquidity_bound_usd=liq_bound,
        path_factor=factor,
        path_profit_usd=profit,
    )
```

### Token bucket

`system2/server/rate_limiter.py`

A standard token bucket on the monotonic clock, run before authentication so a flood of junk frames costs one comparison each. It counts frames, not quotes, which is why its default silently throttled the live feed until the cap was raised.

```python
    def allow(self) -> bool:
        now = time.monotonic()
        elapsed = now - self._last_refill
        self._tokens = min(self._max_rps, self._tokens + elapsed * self._max_rps)
        self._last_refill = now

        if self._tokens >= 1.0:
            self._tokens -= 1.0
            return True

        log.warning("Rate limit exceeded — dropping packet")
        return False
```
