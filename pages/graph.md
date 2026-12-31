## Overview

**Why this project is here.** It tests one question: can a frontier model write a report that an engineer could review, with sources behind every claim? My answer so far is yes for a report whose every claim can be traced and every number rerun, and not yet for one an engineer has signed. The model already had the mathematics. What the graph adds is the trail a reviewer needs.

I built a Markdown knowledge graph of mathematics, science and engineering so a technical document can trace each load-bearing statement to a source and each worked example to a script. The method is a typed graph with byte budgets, a ticket protocol in which a different agent verifies what the first wrote, and a deterministic linter. Five note types (hub, concept, method, playbook, source) are joined by four edge types, and a linter (`tools/kg.py`) enforces edges, budgets and citation format. Every claim carries `[@citekey, locator]`, and every worked example is recomputed by a script.

**Status, 2026-12-27.** The graph holds 3,128 verified notes, not counting its index pages: 1,857 across 37 areas of mathematics, 711 across 44 areas of engineering, 434 across 18 areas of physics, and 126 in computing, chemistry and life sciences. About 6,300 source notes and 2,976 check scripts stand behind them. A formal-proof area is checked in Lean 4. Figures in the sections below that differ describe the first build, up to 2026-11-29.

Since that build, agents wrote four more trial design documents (a bracket under random vibration, a fatigue-critical fitting, a spacecraft electronics box, a water feed line with valve surge). A separate agent recalculated each one independently. The main numbers agreed, there were no critical findings, and each came back with at least one major correction. All four used stand-in data.

I also tested the checkers. On 16 notes holding 12 planted errors, the strongest model caught 9 with no false alarms and missed both dropped conditions. Audits of notes that had already passed found the same weakness: 13 errors of substance in 8 measurement-uncertainty notes, every one a missed scope condition or an uncited line. Checkers now read the paragraph before and after each cited passage.

One check also proved too few where a wrong number could hurt someone. In the December 26 round, a second independent check of the sets with design numbers still found 4 to 9 errors on the unsafe side in each, several of them in the first checker's own rewrites. Notes a designer or pilot could act on now get both checks.

A proposed extra step, an agent that gathers notes for the writer, had to win 5 of 7 held-out cases to become the default. It won 2, both on questions that cross fields, and tied 5. It is used only for that kind of question.

The graph now feeds a research project on how far agents can build and improve physics-informed models, and how to trust the results. The literature survey is done, a trust protocol is drafted, and the first experiments have run. The task was to recover the governing equations of a dynamical system from data, scored against a hidden answer by a locked script.

| Experiment | Paired tasks | Result |
|---|---|---|
| Graph offered or not | 20 | No claim. The agents never opened the graph, so this tested the offer and not the graph |
| Graph reading required or not | 30 | No effect detected: mean score difference -0.004 (95% interval -0.25 to 0.24); failures 16 of 30 with the graph, 14 of 30 without |
| Stronger model or weaker, no graph | 30 | Failures 1 of 30 against 14 of 30 |
| The same comparison, repeated on new tasks | 20 | Failures 0 of 20 against 10 of 20, so the result held |

The hypotheses and decision rules were written down before each run. In the third experiment the gain in mean score stayed below the size I had set in advance as mattering, so the claim is about failures only. All of it is exploratory: one kind of task, a protocol still in draft, and scoring agents from the same model family. Experiments are paused while I review the next plan, which asks whether agents claim improvements that are not real.

The pilot evaluation (20 questions, 86 grading points) found that the graph bought traceability, not correctness: a no-graph baseline scored 81 of 86 and the best graph arm 85, within grader noise. Of 301 sampled citations 293 were supported by the vault note, which is not the same as support from the primary source. In one verification round 11 of 77 citations (14%) were only partly supported.

What does not exist: engineer review of any design document, or a measured correctness gain from the graph. Checkers are AI agents of the same model family as the writers. The sample design document published here passed its checker conditional on three must-fix items; the committed copy predates the fixes. The graph is not public.

## Architecture

### Components

| Name | Responsibility | Technology | Inputs | Outputs |
|---|---|---|---|---|
| Vault | All knowledge; generated indexes and context packs. Must never contain PDFs, copied source text, or hand-edited generated blocks | Markdown with YAML frontmatter, `vault/` | Notes from Workers | `_index/*.tsv`, `_packs/*.md` |
| Graph tool | Lint, build, search. Owns nothing persistent except generated files; never runs git, never edits notes | Python 3 with PyYAML, `tools/kg.py` | Notes | Lint report, index, packs, search results |
| Reader | Answers a question or drafts a design document from the vault. Owns a ledger outside the vault. Never writes to `vault/`, opens a note twice, or goes beyond 4 hops | An agent under `docs/rules/reader.md` | A question | Cited answer or document, one report |
| Checker | Audits a Reader's document. Never edits the vault | An agent under `docs/rules/checker.md` | The document | Findings only |
| Worker | Writes notes, source notes and check scripts per ticket inside the ticket manifest. Never runs git, edits hubs or generated files, or opens PDFs | An agent, `work/briefs/write-ticket.md` | One ticket | Notes, `checks/*.py`, one report |
| Verifier | Re-checks a Worker's ticket and sets `status: verified`. Never the author, never the author's handle, never a lower model tier | An agent under `docs/rules/verifier.md` | Same manifest | Verdict and verification stamp |
| Orchestrator | Owns `main`, generated files, the lock and ticket moves. Never rewrites history, force-pushes or skips hooks | `tools/work.py`, `tools/checkpoint.py` | Tickets | Lint-clean commits |
| Extract checker | Tests that each quoted extract occurs in the saved page text. Never judges whether a quote supports a claim | Python, `tools/extract_check.py` (66 lines) | A TSV of quotes | Pass or fail per row |
| PDF route | In use since December 2026: URL to sanitized PDF to Markdown, in a no-network container with a malware scan | `tools/acquire/`, `tools/pdf_to_md/` | A URL | Files under `ingest/` |

The operator (me) approves skeletons, rule changes and research spend.

### Flow

1. The operator approves a skeleton for an area: stub notes, hubs and `requires` edges.
2. The orchestrator writes tickets (`work/queue/W-###-slug.md`, each with a `manifest` of writable globs) and claims them.
3. A Worker saves each fetched page under `cache/sources/<citekey>/` and one verbatim extract per citation in a TSV, then writes the notes and a check script. The cache is gitignored.
4. `work.py checkin` lints the changed files, flags edits outside the manifest and moves the ticket to `done/`.
5. A Verifier on the same manifest runs the linter and the extract check, judges each extract against the note's statement, runs the check scripts, and stamps `status: verified`.
6. The orchestrator runs `kg.py build`, then `checkpoint.py`, which stages, runs truncation checks and commits.
7. A Reader answers using the traversal rule; a Checker re-runs and audits the result.

### Diagrams

```mermaid
flowchart LR
  OP[Operator] --> ORC[Orchestrator]
  ORC -->|"ticket + manifest"| WK[Worker]
  WK --> VAULT[("vault draft")]
  WK --> CACHE[("cache: pages + extracts, gitignored")]
  ORC -->|"verify ticket"| VF[Verifier]
  CACHE --> EX["extract_check.py"]
  EX --> VF
  VF -->|"status: verified"| VAULT
  ORC --> LINT["kg.py lint + build"]
  LINT --> GIT[("main")]
  GIT --> RD[Reader]
  RD --> CK[Checker]
```

```mermaid
stateDiagram-v2
  [*] --> stub
  stub --> draft: "Worker writes, lint passes"
  draft --> verified: "Verifier, a different agent"
  verified --> draft: "correction changes a load-bearing claim"
  verified --> deprecated: "superseded_by required"
```

### Key decisions

- **A typed graph with budgets, not a retrieval index.** A literature review I wrote argues that routed STEM questions need roughly 5,000 to 25,000 tokens and that near-miss distractors are the most damaging context. The pilot compared four load strategies; traversal matched or beat loading everything on points while opening fewer notes. Rejected: loading all cards (80 points) and loading all notes (79).
- **Verification by a separate agent plus a script, never the writer.** Evidence: one verification round found 14% of citations only partly supported.
- **Git only by the orchestrator, one ticket per commit.** Rejected for now: a branch per ticket, in favour of something simpler and resumable. A cost I saw: one session wrongly resumed three agents after a usage-limit stop; the rule that followed is to read the status section and `git log` first.
- **Verbatim extracts kept out of the repository.** Rejected: committing page text, because most sources have unknown reuse rights.
- **Model tiers by job.** The strongest tier verifies and handles judgment-heavy notes, a mid tier writes routine notes, the smallest does mechanical jobs. That was the first build. Since mid-December the strongest tier does all writing and checking. The first build also ran at most 3 agents at once, a limit since lifted.

## Mechanics

### Note schema and edge rules (`tools/kg.py`)

- **Constants.** Types: `hub, concept, method, playbook, source`. Statuses: `stub, draft, verified, deprecated`. Concept `kind`: `definition, theorem, model, principle`. Source `tier`: `T1` to `T4`. Required frontmatter on every note: `title, type, summary, status, created`.
- **Conditional fields.** `verified` (date and verifier handle) is required when status is `verified`. Source notes require `tier`, `fetched`, and one of `url, identifier, doi, isbn`, and warn when `usage` (the licence or AI-use restriction) is missing. `deprecated` notes require `superseded_by`.
- **Edges.** `requires`, `related`, `contrasts` and `sources` are lists of quoted wikilinks, `"[[slug]]"`, and any entry may carry a reason after a bar: `"[[slug]] | why"`. A `contrasts` entry must have one, and lint warns if the other note does not list it back. Each must resolve by slug or case-insensitive alias. `sources` targets must be `type: source`. A note may not require itself. `requires` is capped at 5 entries, `related` at 480 bytes, and all edge lines together at 1,024 bytes, which do not count against the size of the note. The `requires` graph must be acyclic: `find_cycles` runs an iterative three-colour DFS and reports one cycle per back edge, rotated to start at its smallest slug, so output is deterministic. Acyclicity is the invariant that makes traversal terminate.
- **Slugs and aliases.** Slugs match `^[a-z0-9]+(?:-[a-z0-9]+)*$` and are globally unique. An alias may not collide with another slug or alias.
- **Tree rules.** One hub per folder, named after the folder; a note named after its folder must be a hub; every folder up to `vault/index.md` needs a hub or it is unreachable. A hub's child list lives between `<!-- AUTO:START -->` and `<!-- AUTO:END -->` and is generated; a stale block warns, and errors under `--strict`. The child list is cut to short summaries, then to bare names, until the hub fits its size limit; if bare names overflow, lint fails and the folder must be split. Sibling summaries with Jaccard word overlap of 0.85 or more warn.
- **Required sections.** Method: Card, "Where it holds, where it breaks", Procedure, Cost and failure modes, Checks, Deeper, with Card first. Concepts and playbooks have their own lists. Stubs and deprecated notes are exempt.

### Tests

`tests/test_kg.py` has 43 tests, most on a fake vault. Among other things they assert: cycles are found, broken and unquoted edges and broken body links are errors, each size budget, duplicate slugs and aliases, hub naming and how a full hub shortens its list, required sections and citations, `verified` requiring its field, truncation detection, `--paths` filtering, idempotent and sorted `build` output, `find` ranking, deprecation, and that the real repository lints clean. All 43 passed when run for this page on 2026-12-29.

### Size budgets

| Item | Limit |
|---|---|
| Concept, method, playbook, hub, source note | 4,096, 6,144, 8,192, 6,144, 2,048 bytes |
| Card (the `## Card` section) | 1,024 bytes and must end by line 40 |
| Summary | 200 characters |
| `CLAUDE.md`, `MAP.md` | 6,144 and 3,072 bytes |
| Hand-written part of the root hub | 2,048 bytes |

### Truncation guard (`check_truncation`)

Errors: an empty file, a UTF-8 byte-order mark, NUL bytes, no trailing newline, unclosed frontmatter, and any of the markers `<persisted-output>`, `[... truncated`, `(output truncated)`, `[truncated]`. CRLF line endings warn. A pre-commit hook and `checkpoint.py` both run it, because tool output pasted into a file can silently cut a note. `checkpoint.py` also refuses staged PDFs and EPUBs.

### Citation format and verification

- **Format.** `[@citekey, locator]`, found by `\[(@[^\]\n]+)\]` and then `@([A-Za-z0-9][A-Za-z0-9_.:-]*)`, after code fences, inline code and comments are stripped. A non-stub, non-hub note with no citation is an error, and each citekey needs `vault/_sources/<key>.md` with tier, fetch date and URL or identifier.
- **What lint cannot see.** It checks that a key resolves. It does not check that the locator exists or that the source supports the claim. Those are the Verifier's job.
- **Extract file.** One row per citation, five tab-separated fields: `note-slug, citekey, locator, cached-file, verbatim quote`.
- **`extract_check.py`.** Normalizes both sides (non-breaking space to space, curly quotes to ASCII, whitespace collapsed), rejects quotes shorter than 20 characters after normalization, and passes a row only if the quote is a substring of the saved page text. Exit status is 1 on any failure. A pass shows the quote is real and located. Whether it supports the claim is a judgment.
- **Verifier order.** Lint; extract check; judge each extract against the statement and its conditions; live-fetch only for a missing page, an unsourced or lowest-tier-only claim, and two spot-checked sources per ticket; check that source identifiers resolve to the claimed work; recompute each example; check that `requires` is minimal; check statement labels (`convention, empirical, model, heuristic, standard, contested`). A substantive defect sends the note back to `draft`.
- **Check scripts.** `checks/<slug>.py`: numpy and scipy only, fixed seeds, no network, one `PASS` or `FAIL` line per assertion and `ALL PASS` at the end. 2,976 scripts exist.
- **Measured.** A gate round on the pilot slice: 547 citations checked, 100 corrected, 0 unsupported. Another round: 77 checked, 66 supported, 11 partly (14%), all fixed, 0 unsupported. A third: 75 checked, 4 partly (5.3%), fixed. The rate varies by round and I did not audit every round.

### Search and traversal ranking

`kg.py find` reads `vault/_index/*.tsv` (seven columns: slug, type, status, parent, summary, aliases, path). For each term the best matching tier scores:

| Match | Score |
|---|---|
| Exact slug | 20 |
| Exact alias | 16 |
| Slug token (or term with spaces as hyphens equals slug) | 8 |
| Alias substring | 6 |
| Slug substring | 5 |
| Whole word in summary | 3 |
| Substring of summary | 1 |

If more than one term hits, add $4h$ for $h$ matching terms; if every term hits, add 5. Sort by score descending, then slug. The CLI caps output at 20.

The Reader rule: search three phrasings, open the hub, read cards, list needs, open a body only if a named need is not settled by a card. Read caps per tier: Lookup 4, Problem 10, Multi-part 20. At most 3 branches per hub, at most 4 hops, never open a note twice. Stop at the first of: all critical needs covered, two consecutive reads that cover nothing, or the cap. A critical need with only draft or stub coverage halts the Reader and goes to the operator.

### Ticket and commit protocol (`tools/work.py`, `tools/checkpoint.py`)

- Folder is state: `queue`, `active`, `done`. `claim` records owner and timestamp and refuses a ticket whose dependency is unfinished unless forced.
- `checkin` lints the changed Markdown, compares changed files with the manifest, warns on files outside it, blocks on lint errors unless forced, warns when the report is over the line limit, and moves the ticket. `in_manifest` expands braces and converts globs to regular expressions, where `**` crosses directories and `*` does not.
- Concurrency: `work/LOCK` with a 75-minute staleness rule; a session that finds a fresh lock exits.
- Commit message: `<type>(<scope>): <summary> [W-###]`. One ticket per commit. No history rewriting, no force-push, no `--no-verify`.

### Eval design and scoring (`evals/pilot/`)

Twenty questions on linear systems and least squares (7 conditions and conventions, 7 method choice, 6 multi-step), written before the notes existed, with 86 grading points scored Met, Partly, X (missed) or W (wrong). Four arms, one run each: A no graph; B the traversal rule (4 agents, 5 questions each); C all cards loaded first; D every note loaded first. Graded by one Opus agent, not blinded. Measures: points; false statements (recomputed, or contradicting a verified note); load-bearing statements with a locator; 5 sampled citations per question per arm checked against the vault note; recall of a hand-labelled set of 54 necessary notes; distractors opened.

| Arm | Met / Partly / X / W | False statements | Sampled citations supported / partly / not |
|---|---|---|---|
| A | 81 / 5 / 0 / 0 | 1 | n/a |
| B | 85 / 1 / 0 / 0 | 0 | 100 / 2 / 0 |
| C | 80 / 6 / 0 / 0 | 1 | 97 / 3 / 0 |
| D | 79 / 7 / 0 / 0 | 2 | 96 / 3 / 0 |

Necessary notes missed: B 10 of 54, C 9, D 0. Arm A had 70 load-bearing statements sourced from memory with no locator and 16 with no source. Limits: one run per arm, shared context within an arm, self-reported ledgers, a non-blind grader who could plausibly move about 5 points per arm (enough to reorder A, C and D), citations checked against the vault note only, and a ceiling effect (every arm roughly 92% or above). Full write-up in the paper below.

### Design-document test

The task: calibrate a gas-sensor model with near-collinear predictors, on synthetic data with a hidden truth file. The Reader read 12 notes (cap 20) and produced a document of about 4,900 words with 52 traceability rows, a ledger of verbatim extracts and its scripts. Its headline: humidity coefficient $b_3 = 0.65 \pm 2.54$, variance inflation factor $1.16\times10^7$, requested point outside the calibration domain. The Checker (same model family) found 13 of 13 outputs byte-identical on rerun, about 150 numbers matched, 71 of 71 extracts verbatim, and of 36 note-cited rows 32 supported, 4 partly, 0 not. Verdict: pass after three must-fix items (reduced-model uncertainty misreported, no covariance given, a recommendation to drop humidity that leaves the reduced model off by 6.0 at the requested point). The playbook's reviewer checklist passed 6 of 6 while missing all three, because it covers numerics only.

### Known defects and gaps

- PDF conversion is lossy: some sources convert at low fidelity, and scanned ones can lose their numbers.
- Nearly all source notes are `status: draft`: sources have no routine verification step. Most carry `usage: unknown`.
- No engineer has reviewed any design document.
- Two eval reference values are machine-dependent. At grading time one method card contradicted its own body on singular input; the card has since been reconciled.

## Code

### Cycle detection on the prerequisite graph

`tools/kg.py`

An iterative depth-first search with three colours (unseen, on the stack, finished) avoids recursion limits on a deep prerequisite chain. Each back edge yields one cycle, rotated to its smallest slug and keyed by tuple, so the report is deterministic and a cycle found twice is reported once.

```python
def find_cycles(graph: dict[str, list[str]]) -> list[list[str]]:
    """Distinct cycles (one per back edge), each rotated to start at its smallest slug."""
    color: dict[str, int] = {}
    found: dict[tuple, list[str]] = {}
    for start in sorted(graph):
        if color.get(start):
            continue
        stack = [(start, iter(sorted(graph.get(start, []))))]
        path = [start]
        color[start] = 1
        while stack:
            node, it = stack[-1]
            nxt = next(it, None)
            if nxt is None:
                color[node] = 2
                stack.pop()
                path.pop()
            elif color.get(nxt) == 1:
                cyc = path[path.index(nxt):]
                k = cyc.index(min(cyc))
                cyc = cyc[k:] + cyc[:k]
                found[tuple(cyc)] = cyc
            elif not color.get(nxt):
                color[nxt] = 1
                path.append(nxt)
                stack.append((nxt, iter(sorted(graph.get(nxt, [])))))
    return [found[k] for k in sorted(found)]
```

### Lexical search ranking

`tools/kg.py`

This is how an agent enters the graph. A term scores by the strongest of seven tiers, so an exact slug outranks an alias, which outranks a substring in the summary. Multi-term queries get a bonus per matching term and a larger one when every term matches, and ties break on slug, which makes results reproducible.

```python
def rank(records: list[dict], terms: list[str]) -> list[tuple[int, dict]]:
    ts = [t.lower() for w in terms for t in re.split(r"\s+", w.strip()) if t]
    scored = []
    for r in records:
        slug = r["slug"].lower()
        toks = set(slug.split("-"))
        als = [a.lower() for a in r["aliases"]]
        summ = r["summary"].lower()
        words = set(re.findall(r"[a-z0-9]+", summ))
        score, hit = 0, 0
        for t in ts:
            s = 0
            if t == slug:
                s = 20
            elif t in als:
                s = 16
            elif t in toks or t.replace(" ", "-") == slug:
                s = 8
            elif any(t in a for a in als):
                s = 6
            elif t in slug:
                s = 5
            elif t in words:
                s = 3
            elif t in summ:
                s = 1
            if s:
                hit += 1
            score += s
        if hit:
            score += 4 * hit if hit > 1 else 0
            if hit == len(ts):
                score += 5
            scored.append((score, r))
    scored.sort(key=lambda x: (-x[0], x[1]["slug"]))
    return scored
```

### Citation extract check

`tools/extract_check.py`

The check is deliberately weak: normalize, require at least 20 characters, test for a substring in the saved page text. It proves a quote is real and located and nothing more, and its docstring says so. The first replacement targets a non-breaking space in the original file. Lines between the two parts are cut.

```python
def norm(text: str) -> str:
    text = text.replace(" ", " ").replace("’", "'").replace("‘", "'")
    text = text.replace("“", '"').replace("”", '"')
    return re.sub(r"\s+", " ", text).strip()


def main(argv: list[str]) -> int:
    # ...
    texts: dict[str, str | None] = {}
    bad = 0
    for n, line in rows:
        parts = line.split("\t")
        if len(parts) != 5:
            print(f"line {n}: BAD ROW (need 5 tab-separated fields, got {len(parts)})")
            bad += 1
            continue
        slug, key, locator, cached, quote = (p.strip() for p in parts)
        # ...
        if text is None:
            print(f"line {n}: NO FILE {cached}  [{slug} @{key}, {locator}]")
            bad += 1
        elif len(norm(quote)) < 20:
            print(f"line {n}: QUOTE TOO SHORT  [{slug} @{key}, {locator}]")
            bad += 1
        elif norm(quote) not in text:
            print(f"line {n}: NOT FOUND  [{slug} @{key}, {locator}] {quote[:70]}")
            bad += 1
    print(f"extracts: {len(rows)} rows, {len(rows) - bad} found, {bad} failed")
    return 1 if bad else 0
```

### Truncation guard

`tools/kg.py`

Seven distinct integrity checks on one file. Agents sometimes paste truncated tool output into a note, and a cut note can still parse, so the guard looks for the marks that truncation leaves.

```python
def check_truncation(path: Path, rp: str, rep: Report) -> None:
    text, fl = read_md(path)
    if not text.strip():
        rep.err(rp, "file is empty (truncation?)")
        return
    if fl["bom"]:
        rep.err(rp, "UTF-8 byte-order mark; files must be UTF-8 without BOM")
    if fl["nul"]:
        rep.err(rp, "contains NUL bytes")
    if fl["raw_end"] != b"\n":
        rep.err(rp, "does not end with a newline (cut off?)")
    if fl["crlf"]:
        rep.warn(rp, "CRLF line endings; use LF")
    _, _, e = split_frontmatter(text)
    if e and "never closed" in e:
        rep.err(rp, e)
    for mk in TRUNC_MARKERS:
        if mk in text:
            rep.err(rp, f"contains truncation marker {mk!r}")
```

### Ticket manifest matching

`tools/work.py`

A ticket lists the globs a Worker may write. Brace expansion is recursive, and the glob converter makes `**` cross directories while `*` and `?` stay within one path segment. The check-in gate uses `in_manifest` to flag any changed file outside the manifest.

```python
def expand_braces(pattern: str) -> list[str]:
    m = re.search(r"\{([^{}]*)\}", pattern)
    if not m:
        return [pattern]
    out = []
    for alt in m.group(1).split(","):
        out += expand_braces(pattern[: m.start()] + alt + pattern[m.end():])
    return out


def glob_to_regex(g: str) -> re.Pattern:
    i, rx = 0, ""
    while i < len(g):
        if g.startswith("**", i):
            rx += ".*"
            i += 2
        elif g[i] == "*":
            rx += "[^/]*"
            i += 1
        elif g[i] == "?":
            rx += "[^/]"
            i += 1
        else:
            rx += re.escape(g[i])
            i += 1
    return re.compile(rx + r"\Z")


def in_manifest(path: str, manifest: list[str]) -> bool:
    pats = [glob_to_regex(p.split()[0]) for m in manifest for p in expand_braces(str(m)) if p.split()]
    return any(p.match(path) for p in pats)
```

## Papers

- [Sample design document: gas-sensor calibration with near-collinear predictors](papers/graph-sample-design-document.pdf) (12 pages). A design document written by a reader agent traversing the graph, reproduced as the agent produced it. Its own first section states its status: it had not been through the checker when written, three must-fix items were raised afterwards and are not applied in this copy, and no engineer has reviewed it. The bracketed tags point to its traceability table, and the ledger and scripts it refers to stay in the private repository.
- [Selection of a Flow Insert and Coolant Flow Rate for a Line-Scan LED Cold Plate](cfd/papers/cold-plate-engineering-report.pdf) (14 pages, 31 December 2026). An engineering report written by an AI agent for a fictional client, using the graph and a flow solver the agent wrote. A second agent checked it with its own code. No physical test was made and no human engineer has reviewed it. A [short brief](cfd/index.html) explains the setup.
- [Method review of the cooling example](cfd/papers/cold-plate-method-review.pdf) (6 pages). How the solving agent worked, where it went wrong, and what changes next. Also written by an AI agent.

## Limitations

- Coverage is uneven. Mathematics is the deepest; computing, chemistry and life sciences are thin, and about half of the life-science notes are drafts waiting for my review.
- The experiments cover one kind of task and are exploratory. They do not show how the graph affects other work.
- The four newer trial documents used stand-in data and are not published here.
- One design document is published here, reviewed only by an AI checker of the same model family. No engineer has reviewed it, and the committed copy is the version before the three must-fix items were applied.
- Citation checks verify quotes against saved page extracts, and the sampled eval verified citations against vault notes. Neither verifies against the primary source.
- Most source notes have unknown reuse rights, which is why the vault is not published.
- The eval used one grader model, one run per arm, and a grader that was not blinded.
- On questions a frontier model already handles, and on the equation-recovery task, the graph did not improve correctness.
- The pilot slice is one area, linear systems and least squares, which a frontier model already knows well, so the ceiling effect limits what the eval could show.
