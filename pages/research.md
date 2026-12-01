## Overview

Trading Research is a research repository I run with AI agents. It started from one idea: life economizes on entropy gradients, so the way a market moves may follow from how individuals economize on what is scarce to them. The goal is to derive emergent market properties, such as the cubic-law return tail and volatility clustering, from individual agents under stated assumptions, and to test each derivation on public data. A second aim supports the first. I am building a wide knowledge graph of quantitative finance, a 680-note Obsidian vault, to source from when deriving something new. I want its breadth to match what a professional quant desk knows. That is an aim, and I have not measured it. The repository also holds about 48,950 lines of Python and a set of pre-registered experiments.

The current state is an internal report, Market Emergence from Aggregated Individuals (July 2026), reviewed only by AI agents. In simulated populations, the return tail follows from the Zipf-like size distribution of participants, volatility memory from a power-law spread of decision horizons, and the sign of the leverage effect from a one-sided margin constraint. None of the three needs the near-critical setting that an earlier model placed by hand. The limits are as large as the results. The horizon spectrum is assumed, and the one real-data test of where it comes from rejected it. The leverage effect at its empirical size is not derived: the best mechanism meets three of four gates. Of the five registered tests on real data, none confirmed its registered prediction in full. The Research Path tab gives the route from the founding idea to this report.

Strategy kill-testing stays, as the discipline that keeps this honest and not as the headline. Every candidate is registered in a committed file (hypotheses, hold periods, trial count) before any return is computed. Estimators are validated against closed forms before use. Significance is deflated or corrected for data snooping: deflated Sharpe, Hansen's superior predictive ability (SPA) test with a stationary bootstrap, and a conditional-permutation capacity audit built on $I(X;Y\mid Z)$. Adversarial reviews then attack each headline.

The results are mixed and I report them that way. On the strategy side every tested edge was killed or came out null, and no edge has reached live trading. On the theory side, an 8-check empirical battery on public data gave 7 passes and 1 split, but an adversarial review overturned the causal (substrate) claim built on it, and the later useful-work test was a clean null. One earlier generative result held up: a volatility-feedback model with a hand-built second-moment feedback law, run near a critical setting, reproduces a return tail exponent of 3.19 (spread 0.16 across seeds) against 2.85 for real E-mini S&P data. That model is structurally a multi-component EGARCH-type model. A later run derived the form of that law from agent switching rules at model level, with the caveats recorded under Mechanics and Limitations.

## Research Path

The project did not begin as a way to kill strategies. It began with an analogy and a goal, and the strategy tests came from asking how much of the analogy could be used. This tab gives the route in order, with the outside papers that shaped each step (author and year only) and what each step changed in my thinking. Dates are commit dates in the repository. Every step was reviewed by AI agents, not by peers.

```mermaid
flowchart TD
  A["Founding idea: life economizes on entropy gradients"] --> B["Entropy, arbitrage, knowledge: mispricing as a relative-entropy gap"]
  B --> C["Capacity audit and strategy kill-tests: cheap public edges are null"]
  A --> D["Meso-bridge: second-moment closure with a hand-built law"]
  D --> E["Law derived from Brock-Hommes and Wright-Fisher rules"]
  D --> F["Self-organization kill-tests: criticality unexplained"]
  A --> G["Economization bridge: 8-check battery, 7 pass, 1 split"]
  G --> H["Adversarial review overturns the causal claim"]
  H --> I["Useful-work test: clean null"]
  I --> J["Aggregation bricks: 7 regularities from one operator"]
  E --> K["Participant graph: size, horizon and constraint heterogeneity"]
  F --> K
  J --> K
  K --> L["Emergent-properties report, July 2026"]
  L --> M["Open: horizon spectrum, leverage magnitude"]
```

| Date | Step | Outside papers | What it changed |
|---|---|---|---|
| 12 to 13 Jun 2026 | **Entropy, arbitrage and knowledge.** I asked whether an entropy gradient can be made rigorous as the thing arbitrage consumes. Mispricing became a relative-entropy gap, and growth is bounded by it. Seven sub-questions were closed at theory or model level, five with validated numerical experiments. | Kelly (1956), Cover and Thomas, Grossman and Stiglitz (1980), Hayek (1945), Peters (2019), Sims (2003) | The analogy became a bound I could test. It also predicted that cheap public-data edges get competed away, which set my prior for every strategy test. |
| 16 Jun | **Meso-bridge, first closure.** Individuals became a population model. Three feedback closures acting on the mean gave clustering but thin tails (Hill exponent about 6). A closure acting on the second moment, with Gaussian innovations, gave Hill 3.19 with spread 0.16 over 8 seeds against 2.85 for real data. The feedback law was written by hand. | Brock and Hommes (1997, 1998), Lux and Marchesi (1999), Jordan, Kinderlehrer and Otto (1998) | Emergence has to enter through dispersion, not drift. The law was structurally EGARCH-like, so deriving it became the target. |
| 16 Jun | **Feedback law derived (model level).** I obtained the form of the law as the log-odds diffusion limit of a finite population with logit switching and Wright-Fisher dynamics. Simulating that population, not the recursion, gave Hill 2.78 with spread 0.09 over 8 seeds. | Brock and Hommes (1997), Etheridge (2011) | The hand-built law became a derived one in-model. Two debts were named: where the leverage sign comes from, and why the slow cohort sits near the stability boundary. |
| 16 to 17 Jun | **Self-organization kill-tests.** Four constructive attempts to make criticality self-organize failed: one overshot, one undershot, one landed on the disordered side, and the one that did self-organize produced the wrong exponent. | Bak, Tang and Wiesenfeld (1987), Markovic and Gros (2014) | The "why criticality" question became sharp and open, which is what later forced a different answer. |
| 17 to 18 Jun | **Implementation hunt and capacity audit.** 59 candidate ideas were ranked by a five-judge panel, and the leading candidates were built and tested. They were killed or came out null, and the capacity-audit gate was built and validated. | Kraskov, Stoegbauer and Grassberger (2004), Runge (2018) | Public-data edges were null, as the theory predicted. The kill-test method became the house discipline. |
| 19 Jun | **Economization bridge.** The founding idea was formalized: an individual's utility as the encoding of how it economizes on a gradient, then aggregation. A pre-registered battery of 8 checks on public data gave 7 passes and 1 split. | Schrodinger (1944), Prigogine (1977), England (2013), Lotka (1922), Chaisson (2011), Georgescu-Roegen (1971), Ayres and Warr (2005), Hidalgo and Hausmann (2009), Garrett (2011), Todorov (2009) | First public-data test of the founding idea. The passes corroborate and do not prove: several checks are consistent with many other models. |
| 19 Jun | **Adversarial review overturns the causal claim.** Overlapping five-year windows had inflated the significance: the knowledge effect fell from $t=2.70$ to a mean of about 1.55 on non-overlapping blocks. The ranking of sources depended on one convention, and the "effective number of sources" could not tell one factor from four. | none new | I withdrew the claim. Adversarial review became a gate, not a formality. |
| 19 Jun | **Useful-work test.** Using the Ayres-Warr useful-work series from a public exergy database on 2,139 country-years, the thermodynamic driver was null: fixed-effects $t=-0.37$, and the efficiency channel $t=0.18$. | Marshall and co-authors (2024) | The thermodynamic substrate was dropped as a growth driver. The physics stays as a source of hypotheses. |
| 19 to 20 Jun | **Aggregation bricks.** One multiplicative individual (KL-regularized control at its log-growth corner), aggregated through a mean-field free energy, gave seven regularities, each derived and checked against a closed form: wealth Pareto tail, firm and city Zipf, income distribution, price field, networked redistribution, and two partial cases (a coupled version and a growth cycle). Councils then tested why so many exponents sit near a boundary, and a stress test deflated the one common-cause claim. | Bouchaud and Mezard (2000), Gabaix (1999), Axtell (2001), Dragulescu and Yakovenko (2000) | The mechanism survived the substrate null. Near-criticality turned out to be the generic outcome of multiplicative growth with weak recycling, not a tuned point. |
| 6 Jul | **Participant graph.** I asked which individuals survive aggregation. Heavy-tailed sizes break self-averaging, and three derivations followed: the tail from participant sizes, flow memory from order splitting, volatility memory from a spread of horizons. A one-sided margin constraint gave the leverage sign. Five registered tests on real data followed the same day. | Gabaix, Gopikrishnan, Plerou and Stanley (2003), Gabaix (2011), Lillo, Mike and Farmer (2005), Granger (1980), Thurner, Farmer and Geanakoplos (2012), Koijen and Yogo (2019) | The criticality question dissolved in-model into heterogeneity. The tidy unification, everything from one size distribution, was falsified by the real-data horizon test. |
| 6 Jul | **The emergent-properties report.** The arc was written up for an external technical reader, with dead ends and a self-audit of logical holes. A cross-wave reconciliation on 15 Jul grounded its vocabulary in the statistical-mechanics notes. Results did not change. | the papers above | This is the current state of the theory side. |

### The current paper

The title is Market Emergence from Aggregated Individuals: a full technical report. It is dated 6 July 2026, about ten thousand words, written for a technically fluent outside reader. Its status is an internal report, not published, not peer reviewed, and checked only by AI agents. Every numerical claim in it points to a committed results file. I have not reproduced it here.

What it claims, in-model: a population with Gaussian innovations and no inserted asymmetry reproduces the joint panel of return tail, clustering and long memory when it is heterogeneous in size and decision horizon, and the sign of the leverage effect follows from a one-sided margin constraint. What it does not claim: a return forecast. Its own audit lists the weak points, mainly that the results describe one model family and that the panel does not pin down the mechanism.

### What is still open

- **The horizon spectrum is assumed.** The power-law spread of decision horizons does the work for volatility memory. On SEC 13F data, horizon was almost independent of manager size (elasticity 0.017 to 0.040 against a registered 2.5 to 5), so the spectrum does not come from sizes. Sub-quarterly and decade-long horizons are invisible to that data.
- **Leverage at its empirical size is not derived.** Four ways of routing the margin channel failed, and a vol-target and margin hybrid met three of four gates, missing the fourth by 0.005. The search was stopped before it became tuning.
- **The vol-target thinning claim** (a growing vol-target sector should thin tails) took an adverse but confounded first look and needs a cross-market test.
- **Intraquarter flow concentration** and **a derivation of the link between participant flow and state prices** are untested.
- **The deeper question** of why the economy sits near several boundaries at once was reduced to generic heavy-tail growth and not closed.

## Architecture

### Components

| Name | Responsibility | Technology | Inputs | Outputs | Must never |
|---|---|---|---|---|---|
| Backtest engine (`src/backtest/engine.py`) | Daily integer-contract simulation with explicit costs | Python, numpy, pandas | price series, integer target series, `ContractSpec`, `CostModel` | per-bar frame: position, P&L, costs, equity, drawdown | trade on the information of the bar it is trading |
| Engine self-tests (`tests/test_engine_g0.py`) | Check accounting, timing and lookahead | pytest | synthetic random walks | pass or fail | share the engine's timing and accounting loop |
| Capacity-audit gate (`experiments/capital_program/_gates/capacity_audit.py`) | Ask whether a signal adds information beyond public data | numpy, scipy KD-tree | arrays X, Y, Z | PASS, DEVELOP or FAIL with CMI and p-value | use a global shuffle as the null |
| Copy-trading harness (`experiments/capital_program/political_copy/`) | Portfolio construction and data-snooping-corrected tests on disclosure data | numpy, pandas | disclosure filings, prices | excess-return series, Newey-West t, SPA p | enter before the disclosure date |
| Economization and meso-bridge experiments (`experiments/economization_bridge/`, `experiments/thread_program/meso_bridge/`) | Public-data checks of the theory and the tail-exponent model | Python | public datasets | `*_results.json` beside each script | change thresholds after seeing results |
| Conversion chain (`tools/pdf_to_md/`) | Turn PDF and EPUB sources into Markdown with a quality score | click, subprocess engines | PDFs, EPUBs | Markdown, assets, figure manifest | hard-fail unless run with `--strict` |
| Review pipeline (`nca/`) | Staged LLM scoring of structured inputs with honesty rails | Python, pluggable backend | structured JSON | memo JSON and Markdown | emit an unevidenced high score or predict a winner |
| Vault (`vault/`) | Knowledge graph with epistemic labels | Markdown, wikilinks | notes | navigation, threads, reports | hold third-party textbook text |

### Flow

1. Sources are converted to Markdown through a fallback chain, and notes are written with status labels (theorem, empirical, conjecture).
2. A candidate is declared and registered in a committed idea file: hypotheses, hold periods, trial count.
3. The registration is committed, then the harness self-tests are committed, and only then are returns computed.
4. The capacity gate asks whether the signal adds information beyond public data. Candidates that pass go on to the paper stage.
5. Results go into a results file with the verdict. Adversarial reviews attack the headline.
6. Control documents are updated whether the result is a pass or a kill.

### Diagram

```mermaid
flowchart LR
  S[Sources] --> C[Conversion chain]
  C --> V[Vault notes]
  V --> R[Pre-registration]
  R --> G["Capacity gate: I(X;Y|Z)"]
  G --> T["Statistical test: DSR, SPA, NW-t"]
  T --> A[Adversarial review]
  A --> D["Verdict: pass, null, killed"]
  D --> V
```

### How the vault is built

- **Scope.** By my file count the vault has 680 Markdown notes: 436 concept notes (315 finance, 121 machine learning), 148 thread and program notes, 30 source notes, 27 deliverables and 17 domain hub notes. Areas covered are stochastic analysis, derivatives and volatility, microstructure and execution, factors and portfolio construction, rates, credit and FX, machine learning and reinforcement learning in finance, risk, backtesting epistemics, information theory, thermodynamic economics, statistical mechanics, graph theory and networks, and a computational-universe wave.
- **How sources get in.** For each domain wave I survey the canonical works into a lettered section of one bibliography, with a priority and the result I expect to use. Untrusted PDFs are fetched in a disposable hardened container (download, antivirus and structural scan, sanitize). PDFs and EPUBs are never read directly. They go through the conversion chain described under Mechanics, and only the resulting Markdown is read. A note is then written in my own words with the equations in LaTeX. Charts and quoted key ideas may be cited, attributed and paired with a synopsis, and nothing is republished wholesale.
- **Note types.** A concept note has an "in one line" statement, the idea, the key equations with every symbol defined, why it matters in its own field, a numerical note with a benchmark to validate against, and links. A source note has the citation, a synopsis, key results and the open questions it raises. A thread note holds a standing question with a status of active, nulled or complete. Hub notes map each domain.
- **Epistemic labels.** Claims are tagged theorem, stylized fact, empirical, or folklore, and later notes also use conjecture, framework and validated-numerical. Each result states the conditions under which it breaks. Research notes are judged in their own field, never scored by whether they yield a trade. The two tags that appear most are theorem and empirical.
- **Links and prerequisites.** Notes link to each other with wikilinks: by my count about 8,700 distinct note-to-note links, a mean of about 13 outgoing links per note. Each concept note links up to a hub and across to related notes. There is no formal prerequisite field. Order is carried by the wave sequence (the machine-learning waves run from physics and statistics first) and by the links.
- **Checks that keep it honest.** A taxonomy checklist defines "covered" per topic, with a stop rule: every topic has a note at depth, a new survey returns at least 70% already-known references, and a gap pass finds no new top-priority gaps. A gap ledger records what is missing. The bibliography is the single source of truth for citations. A pre-commit hook blocks a commit that shows truncation (an emptied file, unclosed frontmatter, a truncation marker). Wikilink integrity is a stated rule and not an automated check, and Limitations records what a one-off count found.

### Why the methods are robust

The decisions below under Key decisions (pre-registration, the conditional null, the independent reference engine, honesty rails in code) are the core. The rest of what makes the results hard to fool myself with:

- **Numeric boxes before the run.** Predictions carry thresholds written before the run, and misses are reported. The emergence report contains at least seven registered misses by its own tests.
- **Closed forms first.** Each simulation is validated against a known answer before it produces a claim. Examples: single-trade tail exponents of 2.99 and 3.89 against predicted 3.0 and 3.9, an order-flow memory slope of $-0.49$ against the theorem's $-0.5$, and a planted horizon elasticity of 3 recovered as 3.001.
- **A control with the mechanism switched off** for every claim that something emerges, such as a thin-capital population, a narrow horizon spectrum, an unconstrained population. The effect must vanish.
- **Several seeds, and a stop rule.** A claim needs multi-seed robustness. Dial searches were halted when neighbouring settings disagreed wildly, since that signals a rugged surface and not an undiscovered region.
- **Blind classification.** In the decay-asymmetry test, two agents classified 201 predictors seeing only text metadata, a pre-committed agreement rule merged them, and the file was frozen before any regression ran.
- **Placebos checked for the trap.** Standard placebo shifts of about 504 business days are near multiples of monthly and quarterly cycles and would preserve calendar alignment, so calendar signals got shifts chosen by measured decorrelation.
- **Adversarial review and a ledger.** Councils and counter-councils attack each headline, and every idea, success or kill, is recorded with its mechanism at the time it is adjudicated. These reviews are by AI agents, so they can share blind spots.

### Key decisions

- **Pre-register, commit, then compute.** The copy-trading registration was committed before any return existed, and the harness self-tests (9 of 9) were committed before the run. Rejected: tuning after a look, which makes every reported p-value meaningless.
- **The capacity gate is a meter, not a guillotine.** It returns PASS, DEVELOP or FAIL, so a borderline signal is reframed instead of discarded. Five candidates died at exactly this gate, which is what decided the design.
- **Conditional (local) permutation null, not a global shuffle.** A plain shuffle destroys $P(X\mid Z)$ and would call a fully priced signal significant. In the validation case the raw mutual information was 0.15 and the incremental one 0.005.
- **Independent-reference engine test.** Engine equity must match a separately written vectorised reference to $10^{-9}$. It is the lookahead guard, and a deliberate cheating strategy shows the guard has teeth.
- **Honesty rails in code, not in prompts** for the review pipeline, so a model cannot talk its way past them.

## Mechanics

### Hypotheses, stated mathematically

**Growth identity (EAK).** For market odds $Q$ and true law $P$, the Kelly growth rate is
$$W^*=D_{KL}(P\Vert Q)=\sum_x P(x)\ln\frac{P(x)}{Q(x)},$$
and side information $Y$ adds exactly $I(X;Y)$. The capacity ceiling follows: no strategy compounds faster than the held-out $I(X;Y\mid Z)$ between its signal and the outcome, given public information $Z$.

**Capacity null.** $H_0: I(X;Y\mid Z)=0$, meaning the signal adds nothing beyond public $Z$. It was not rejected for most candidates tested; the exception was the scheduled-flow dividend signal, which passed both channels and then failed to certify as standalone alpha (selection $t$ about 1.1 to 1.2). On NHTSA recall text (1,761 events) the incremental information was about zero.

**CT-H1 (aggregate copyability).** $H_0:\ E[r^{copy}_t-r^{SPY}_t]\le 0$ net of 10 bp per side, for hold periods $H\in\{21,63,126\}$ business days, tested with a Newey-West $t$ at lag $H/2$.

**CT-H2 (best-politician selection).** $H_0:\ \max_{k\le K}E[d_{k,t}]\le 0$, with $K=112$ politicians and $d_k$ the strategy return minus SPY, tested by Hansen's SPA.

**CT-H3 (information decay across the disclosure lag).** Post-disclosure cumulative abnormal return is about zero. Any drift sits before disclosure.

**M3 (tail exponent from second-moment feedback).** The feedback acts on the second moment, not the drift:
$$h_{c,t}=\rho_c h_{c,t-1}+\kappa\big(|e_{t-1}|-E|e|+\zeta\min(e_{t-1},0)\big),\qquad \sigma_t=\sigma_0 e^{\sum_c h_{c,t}},\qquad r_t=\sigma_t e_t,\quad e_t\sim N(0,1),$$
with $\kappa=0.05$, $\zeta=-0.6$ and $\rho=(0.70,0.95,0.995)$ for the three components $c$. In this form the feedback law is written by hand. A later run obtained its form from agent switching rules, at model level and with caveats, described under Tail-exponent model and Emergence derivations below.

**Aggregation (wealth and firm size).** Bouchaud-Mezard and McKean-Vlasov stationary Pareto exponent $\mu=1+2J/\sigma^2$, and firm-size Zipf exponent $\zeta=1-2\mu_{rel}/\sigma^2$.

### Statistical tests

**Newey-West.** With sample autocovariances $\hat\gamma_L$ and truncation lag $\ell$,
$$\hat s=\hat\gamma_0+2\sum_{L=1}^{\ell}\Big(1-\frac{L}{\ell+1}\Big)\hat\gamma_L,\qquad t=\frac{\bar x}{\sqrt{\hat s/n}}.$$
It returns NaN below $n=30$.

**Deflated Sharpe ratio.** With per-observation $\widehat{SR}=\bar r/s$, skewness $\gamma_3$, kurtosis $\gamma_4$ and $T$ observations,
$$\mathrm{Var}(\widehat{SR})=\frac{1-\gamma_3\widehat{SR}+\frac{\gamma_4-1}{4}\widehat{SR}^2}{T-1},$$
$$SR_0=\sqrt{\mathrm{Var}}\,\Big[(1-\gamma_E)\Phi^{-1}\!\big(1-\tfrac1N\big)+\gamma_E\Phi^{-1}\!\big(1-\tfrac1{Ne}\big)\Big],\qquad DSR=\Phi\!\Big(\frac{\widehat{SR}-SR_0}{\sqrt{\mathrm{Var}}}\Big).$$
$\gamma_E$ is the Euler-Mascheroni constant and $N$ is the declared number of specifications tried (the scheduled-flow code declares 10; the vault record of its headline 0.71 uses 11). The function returns 0 if $T<50$ or the variance is not positive. It has no dedicated unit test; that is an open defect.

**Hansen SPA with the stationary bootstrap.** Given an $n\times K$ matrix $d$ of strategy-minus-benchmark returns, the Politis-Romano bootstrap restarts a block with probability $q=1/\text{mean block}$, and one set of paths is shared across all $K$ strategies to keep their dependence. The scale is $\hat\omega_k=\sqrt{n\,\mathrm{Var}(\bar d^*_k)}$ from the bootstrap means, and
$$T=\max\Big(0,\ \max_k \frac{\sqrt n\,\bar d_k}{\hat\omega_k}\Big).$$
The null is recentred by the consensus rule: a strategy keeps its own mean only if $\sqrt n\,\bar d_k/\hat\omega_k\le-\sqrt{2\ln\ln n}$, and is set to zero otherwise. Then $p=\Pr(T^*\ge T)$ over the bootstrap. Defaults are $B=5000$ paths and mean block 20, with the bootstrap means computed in chunks to bound memory. A non-studentized variant, which uses raw $\sqrt n\,\bar d_k$, matches the behaviour of `arch` up to version 8.0. I confirmed that by reading its source: its `studentize` flag does not change the statistic.

**Wilson interval.** For $k$ successes in $n$ trials, $\hat p=k/n$ and $z=1.96$,
$$\frac{\hat p+\frac{z^2}{2n}\ \pm\ z\sqrt{\frac{\hat p(1-\hat p)}{n}+\frac{z^2}{4n^2}}}{1+\frac{z^2}{n}}.$$
I use it for every binomial rate, because the normal approximation fails at small $n$ and near 0 and 1. The repository's canary harness implements it to report rates with error bars rather than a bare pass or fail. The kill-test paper applies it to a break-even test.

**Capacity audit.** The estimator is the Frenzel-Pompe / Kraskov-Stoegbauer-Grassberger conditional mutual information, in nats:
$$I(X;Y\mid Z)=\psi(k)+\langle\psi(n_z+1)\rangle-\langle\psi(n_{xz}+1)\rangle-\langle\psi(n_{yz}+1)\rangle,$$
with $k=5$. The counts $n_\cdot$ are taken inside the Chebyshev radius of each point's $k$-th neighbour in the joint space, using a KD-tree, with $10^{-10}$ jitter to break ties. For jointly Gaussian data the exact value is $-\tfrac12\ln(1-r_p^2)$, where $r_p$ is the partial correlation, and the estimator is validated against it. The null is the Runge (2018) local permutation: $X$ is swapped among its 5 nearest neighbours in $Z$ (greedy, unique targets). That keeps $P(X\mid Z)$ and breaks the dependence of $X$ on $Y$ given $Z$. With $n_{perm}=200$,
$$p=\frac{1+\#\{\text{null}\ge\text{observed}\}}{n_{perm}+1}.$$
Verdict: PASS if $p<0.05$ and CMI exceeds the threshold, FAIL if $p\ge0.10$, otherwise DEVELOP. The self-test passes 8 of 8. In the validation case a fully priced pattern shows raw MI 0.15 against incremental 0.005, and a real increment passes at $p\approx0.007$. Known limit: the permutation loop is Python-level, so the cost grows as $n_{perm}$ KD-tree builds. I have not measured runtime.

### Backtest engine

- Position during bar $t$ is `target[t-1]`, so a decision at a close is held from the next bar. P&L is $\text{pos}_t(p_t-p_{t-1})\cdot m$. Equity is $E_0+\sum\text{pnl}-\sum\text{costs}$ with no notional outlay, as for futures marked to market.
- Cost per side is $\tfrac12\,\text{spread ticks}\cdot\text{tick value}+\text{commission}+\text{fees}$. The micro E-mini defaults are 1.0 tick, \$0.35 and \$0.27, which gives a round turn of about \$2.49. A roll charges one full spread plus both legs' fees on the held position.
- Targets are rounded to integers. An optional kill-switch flattens from the next bar once equity reaches a floor and then locks out.
- Limits: one instrument, daily bars, market impact omitted.
- Ten tests assert: the accounting identity on every bar; equality with an independent reference to $10^{-9}$; buy-and-hold replication; exact cost on a flat series; a lookahead test (a hindsight strategy would profit if it could trade the same bar, and the lagged engine captures under 5% of that value); roll cost; kill-switch behaviour; determinism; integer rounding; and the round-turn cost within one cent.

### Copy-trading harness

- Entry is the first close strictly after the disclosure date (`searchsorted(side="right")`). Overlapping Jegadeesh-Titman cohorts are each held $H$ days and equal-weighted, and the portfolio return is the mean over active cohorts. Cost is charged on a cohort's first and last day. Trades without prices are dropped and counted.
- Data: 29,073 cleaned transactions from 313 politicians. House disclosure lag has median 9 days (90th percentile 33), Senate median 20 (90th percentile 36). 87.8% of purchases had prices. The missing ones are mostly delisted names, which biases the strategy upward, and it still came out null.
- Nine self-tests: a hand-computed portfolio at 0 and 10 bp; Newey-West close to the naive $t$ on i.i.d. data; SPA size over 200 null repetitions ($n=750$, $K=20$) at most 0.12 studentized and 0.10 raw; power at least 0.8 for one 5-sigma strategy; and a cross-check against `arch`. Recorded results are size 5.5% (non-studentized) and 9.0% (studentized) at a 5% nominal level, power 1.00 on a 5-sigma injected strategy, and agreement with `arch` to 0.005 like for like.

### Tail-exponent model (M3)

Over 8 seeds the Hill tail exponent is $\alpha=3.19$ with a spread of 0.16 (the standard deviation across seeds, not a standard error), against 2.85 for real E-mini S&P returns. Kurtosis is 8.6 with spread 6.0 against 12.3 real, and the leverage correlation is $-0.05$ against $-0.13$. Three drift-based feedback closures all gave thin tails ($\alpha\approx6$), and with $\kappa=0$ the exponent is 5.9. Limits recorded in the source: the model needs the near-stationarity boundary ($\kappa\ge0.10$ diverges); matching the real leverage ($\zeta=-2$) over-fattens the tail ($\alpha\to1.96$); and the model is structurally a multi-component EGARCH or stochastic-volatility model. "Emerges from Gaussian noise" therefore means Gaussian innovations plus a feedback law, and in the version above the law is hand-built.

**Deriving the law from agent rules.** The form of the law was later obtained as the log-odds diffusion limit of an explicit finite population. Agents in each of $C$ memory cohorts switch between an active and a calm mode by a Brock-Hommes logit on realized fitness, with intensity of choice $\beta$ and fitness sensitivity $\lambda$. The active fraction $x_{c}$ follows a Wright-Fisher selection and mutation diffusion with reassessment rate $\eta_c$. In the coordinate $h=\ln\frac{x}{1-x}$ the drift is additive, giving $\rho_c=1-\eta_c-\lambda_m$ (with $\lambda_m$ the mutation relaxation) and $\kappa_c=\eta_c\beta\lambda$. With rates $\eta=(0.30,0.05,0.002)$ the derived persistences are about $(0.70,0.95,0.998)$, close to the hand-set values. Simulating the population itself, with Gaussian innovations and no EGARCH recursion, gave a Hill exponent of 2.78 with spread 0.09 over 8 seeds, long memory in $|r|$ out to lag 100, and the right leverage sign. Sweeping $\beta$ from 2 to 14 moved the exponent from 3.04 to 2.60.

What this does not close, as the source records it:

- It is a model-level derivation, a diffusion limit of one model family. It is not a derivation of market dynamics.
- The structural constants (intensity of choice, fitness sensitivity, the active-to-calm scale premium, base volatility, cohort sizes and rates) were set once and inherited. They shape magnitudes and not signs or exponents, but they are not derived.
- The slow cohort ($\eta=0.002$) is placed by hand in this version. A later result replaces it with a sampled spread of horizons, and that spread is itself assumed (see Limitations).
- The leverage sign still needed an inserted downside term $\zeta<0$, and leverage was $-0.07$ against $-0.13$ for real data. Adding a second, inserted return-volatility correlation channel ($\rho_{lev}=-0.2$) gave leverage $-0.134$ with spread 0.019 and exponent 2.78 with spread 0.05 over 12 seeds. The sign was later derived in-model from a margin constraint, and the magnitude was not.

### Emergence derivations (July 2026)

These are statements about a model family, validated against closed forms. The target is the panel measured on S&P 500 daily data: Hill exponent about 2.85, excess kurtosis about 12, $|r|$ autocorrelation at lags 1, 20 and 100 of about 0.31, 0.22 and 0.08, and leverage correlation about $-0.13$. The scoring box was registered in advance: Hill in $[2.5,3.3]$, kurtosis in $[6,25]$, lag-100 autocorrelation above 0.03, leverage in $[-0.18,-0.08]$.

**When aggregation erases the individual.** For capital weights $w_i$ the aggregate flow has variance $(\sum w_i)^2/N_{\mathrm{eff}}$ with $N_{\mathrm{eff}}=(\sum_i w_i)^2/\sum_i w_i^2$. With a finite second moment, $N_{\mathrm{eff}}/N$ tends to a constant and the representative agent works. With a Pareto tail index below 2 it tends to 0 and a few large participants carry the flow. Simulated ratios at $N=10^5$ were 0.0065 at tail index 1.2 and 0.889 at 4.0, the latter matching the closed form 0.889. Fund sizes are near Zipf, so the market is on the granular side.

**Tail from participant sizes.** If fund size $S$ has tail exponent $\zeta_S$, moderated volume scales as $S^{2/3}$ and square-root impact maps volume to return, so the return tail exponent is $\alpha_r=3\zeta_S$. No dynamics are involved. Against the population model in a 2 by 2 (innovations Gaussian or granular, population non-critical or near-critical, 8 seeds per cell), granular innovations in a non-critical population gave Hill $3.13\pm0.07$ with lag-100 autocorrelation 0.000. A thin-tailed capital control gave Hill 11.5. The combined cell gave Hill $2.80\pm0.12$ but kurtosis near 1,600 against 12. One registered expectation missed: the non-critical Gaussian cell gave 3.72, not above 4.

**Memory from order splitting, and where it stops.** Splitting Pareto metaorders reproduces the order-flow sign autocorrelation slope $-(\alpha-1)$: measured $-0.49$ against $-0.5$ at $\alpha=1.5$, with an exponential-duration control showing none. It does not carry volatility memory. Homogeneous splitting trades tail against memory (memory onset at lag 100 of 0.044 came with Hill 9.7), and an urgent and patient mixture failed because the volatility inherits the activity's heavy tail. Volatility memory at its empirical size needs a log-volatility carrier that is persistent with thin-tailed increments.

**Volatility memory from a spread of horizons.** Aggregating AR(1) components whose $\eta=1-\rho$ has density $\propto\eta^{q-1}$ near 0 gives $\mathrm{ACF}(\tau)=E[\rho^\tau]\sim\Gamma(q)\tau^{-q}$ by Watson's lemma, with no component at the unit root. A population of 30 cohorts with rates sampled from such a spectrum ($q=0.3$), Gaussian innovations and no cohort placed by hand gave autocorrelations at lags 1, 20 and 100 of 0.56, 0.15 and 0.083 and Hill 2.57. A narrow control gave $-0.001$ at lag 100. The largest sampled $\rho$ was 0.9982, as an order statistic and not a tuned value. Two estimator traps were caught by self-tests: a truncation correction that biases measured slopes toward $-2q$, and a downward bias of order $1/(T\eta)$ in sample autocorrelations of near-unit-root components (error fell from 86% to 4.5% when $T$ was quadrupled).

**Leverage sign from a one-sided constraint.** For leverage $L$ and return $r$, new leverage is $L'=L\,(1+r)/(1+Lr)$, which rises as $r$ falls when $L>1$. With symmetric innovations and preferences, and a cap on leverage enforced by forced selling with no forced buying, forced flow was about 4.5 to 1 down against up, and activity correlated with the innovation at $-0.10$ against 0.00 unconstrained. The pre-registered point narrowly missed two gates (4.5 against 5; $-0.096$ against $-0.10$) and missed a third entirely. A labeled post-hoc sweep with funds near their caps and real impact produced leverage correlations spanning $-0.008$ to $-0.52$, which includes $-0.13$.

**Leverage magnitude: four negatives.** Making the derived channel give $-0.13$ while keeping the rest of the panel failed four ways: impact routing gave leverage only in crash cascades (kurtosis $10^2$ to $10^3$); dispersion routing reached about $-0.10$ but collapsed the tail (Hill 1.7 to 2.3); heterogeneous caps gave $-0.118$ to $-0.151$ and destroyed the tail; a bounded stress statistic failed harder (Hill 1.1 to 1.5) because breach spells persist. The residue is a requirement: in this family, the coupling from returns into volatility needs a thin-tailed marginal and no persistence. Vol-target rebalancing meets both. Its stationary version was robust (Hill 2.8 to 3.0, kurtosis 11 to 23, 12 seeds) but leverage saturated near $-0.04$. Horizon-heterogeneous vol-targeters reached $-0.10$ and thinned the tail to 3.2 to 3.5. A margin and vol-target hybrid met three of four gates in several cells (for example Hill 2.70, kurtosis 22, leverage $-0.117$, lag-100 autocorrelation 0.025 against the gate 0.03), the joint surface was rugged, and I stopped before it became curve-fitting.

**Horizon against size, on real data.** If horizon scales as $\mathrm{AUM}^{\theta}$ with Zipf sizes, matching the memory exponent needs $\theta\in[2.5,5]$, registered before touching data. On 25 quarters of SEC 13F data (about 7,400 managers per quarter) the estimate was $\hat\theta=0.040$ (SE 0.007) on the full panel and 0.017 (SE 0.006) on the uncensored subset. Median horizons for small, mid and large managers were 4.8, 5.5 and 5.3 quarters. The horizon distribution itself is heavy (Hill about 1.86) but not as extreme as the memory exponent needs. The estimator was checked first: churn recovered exactly on a hand-built case, and a planted $\theta=3$ was recovered as 3.001.

### Conversion chain and review pipeline

- Engines run in the order `mineru`, `marker`, `paddle`, then `markitdown` unless `--strict`. A missing engine is skipped, errors are caught, and each subprocess has a 3,600 s timeout. The quality score is $\mathrm{clip}(1-\text{penalty})$ with threshold 0.6. Penalties cover leftover `(cid:NNN)` markers, replacement and box glyphs, an odd count of `$$`, unbalanced `\left/\right` and `\begin/\end`, raw math symbols with too few LaTeX fences, captions with no image, and broken or tiny images. If no engine passes, the best attempt is kept and flagged. The tool has no test suite.
- The review pipeline enforces four rails in code: an L2 or L3 score above 1 with no evidence is forced to 1; if a generalist baseline already reaches the conclusion, the headline is forced to consensus; the magnitude of disagreement is clamped to 0.5, 1.0 or 2.0 for low, medium or high confidence; and a regex flags a numeric half-life. A leakage guard filters evidence to the as-of date before the model call. The rails have no unit tests yet.

### Verdict table

| Hypothesis or strategy | Verdict | Key statistic |
|---|---|---|
| Political copy trading, aggregate (CT-H1) | killed | $H=63$, 10 bp: $-0.35$%/yr, NW $t=-0.25$; CAPM alpha $-0.1$%, beta 0.98 |
| Best-politician selection (CT-H2) | killed (data snooping) | naive $p=0.039$; SPA $p=0.56/0.80/0.83$ at block 5/20/60 |
| Disclosure-lag decay (CT-H3) | null | buys $-127$ bp after disclosure, 95% interval $[-175,-79]$ |
| Camouflage and conviction subset | not supported | 3 of 3 prongs fail |
| Insider-filing copying | killed; full period void | 63-day BHAR $+0.69$%, $t=0.58$; net $-0.05$%; coverage 61% below the 70% requirement |
| Stochastic-portfolio diversity harvest | killed | $-67.5$ bp/yr realized against $+130$ bp/yr harvest drift |
| Oracle-dispute market-making | killed | dispute win rate 36 to 38% against 66.7% break-even; 1,835 disputes |
| Prediction-market coherence lock | killed | 1,074 checks, minimum ask-sum 1.0010, 0 net locks |
| NHTSA complaint text to recall return | null | about 0 incremental MI, 1,761 events |
| KL-control sizing | null | Calmar 0.16 against 0.17 for volatility targeting |
| Fundamental-gradient screen | null | failed 3 of 3 pre-registered conditions, blind retrodiction |
| Scheduled-flow overlay | partial | DSR 0.71 at $N=11$; selection $t$ about 1.1 to 1.2 |
| Economization battery (8 checks) | 7 pass, 1 split | return tail exponent 3.02; urban scaling exponent 1.10 to 1.14 |
| Knowledge and exergy substrate (causal claim) | overturned | standard-error inflation, one-factor artifact |
| Useful-work substrate | null | fixed-effects $t=-0.37$; efficiency channel $t=0.18$ |
| Information-cost channel of factor decay | null | triple-difference $t=0.13$ |
| M3 second-moment feedback model | pass, with caveats | Hill 3.19, spread 0.16 across seeds |
| Self-organised criticality (return tail and macro) | mostly killed | 7 kill-tests |
| Return tail from participant sizes (in-model) | pass, in-model | Hill $3.13\pm0.07$ with no criticality; thin-capital control 11.5 |
| Volatility memory from a spread of horizons (in-model) | pass, in-model, spectrum assumed | lag-100 autocorrelation 0.083 against 0.08 target |
| Leverage sign from a one-sided margin constraint (in-model) | sign derived, magnitude open | best hybrid meets 3 of 4 gates |
| Size to horizon elasticity (13F) | rejected | $\hat\theta=0.017$ to $0.040$ against registered 2.5 to 5 |
| Flow concentration (13F) | bounds rejected, structure confirmed | median flow $N_{\mathrm{eff}}=27.5$ against registered at most 20; flow 41 times more concentrated than ownership |
| Concentration to flow predictability (13F) | powered null | high-minus-low IC $-0.010$, $t=-0.28$ at 24 quarters (it was $+0.070$, $t=+1.39$ at 8) |
| Publication-decay asymmetry | rejected | interaction $+0.16$%/month, $t=0.93$, wrong-signed |
| Sensor-lead matrix | mixed | dividend-day sensor leads at its one-day lag only; turn-of-month sensor adds no conditional information |

## Code

### Lag-one accounting loop

`src/backtest/engine.py`

The position held during a bar is the target decided at the previous close, so no bar can use its own information. Cost is charged on the change in position and P&L on the held position only, and a kill-switch locks the book flat once equity breaches a floor. Keeping this in one explicit loop makes the timing auditable by eye, and the independent reference test checks it.

```python
    for t in range(n):
        desired = 0 if t == 0 else int(tgt[t - 1])  # decided at close[t-1]
        if locked:
            desired = 0

        dpos = desired - prev_pos
        tc = abs(dpos) * cost_side
        rc = roll_pc * abs(desired) if idx[t] in roll_set else 0.0
        pnl = desired * (price[t] - price[t - 1]) * spec.multiplier if t > 0 else 0.0

        eq = eq + pnl - tc - rc

        pos[t] = desired
        bar_pnl[t] = pnl
        trade_cost[t] = tc
        roll_cost[t] = rc
        equity[t] = eq
        prev_pos = desired

        if equity_floor is not None and eq <= equity_floor:
            locked = True  # flatten from the next bar onward
```

### Lookahead guard with teeth

`tests/test_engine_g0.py`

A strategy with perfect hindsight is run through the engine. If the engine let same-bar information through, it would earn the full cheat value. It earns under 5% of it. A test that only checks that honest strategies earn little would not catch a leak, so this one tests the leak directly.

```python
def test_no_lookahead_has_teeth():
    """A 'perfect hindsight' signal applied with the engine's lag earns nothing like the
    cheat value -- proving the engine does not let same-bar info through."""
    n = 1000
    prices = _random_walk(n, seed=6)
    ret = prices.diff().fillna(0.0)
    # Decide at close[t] using bar t's own realized move (hindsight); engine applies it to bar t+1.
    target = np.sign(ret).replace(0, 1).astype(int)
    res = run_backtest(prices, pd.Series(target.values, index=prices.index), SPEC, COSTS)
    cheat_pnl = float((ret.abs() * SPEC.multiplier).sum())  # if it COULD trade same-bar
    assert cheat_pnl > 0
    # The engine captures essentially none of the cheat edge (only noise, minus costs).
    assert res.net_pnl < 0.05 * cheat_pnl
```

### Stationary bootstrap and Hansen SPA

`experiments/capital_program/political_copy/copy_lib.py`

The bootstrap index paths are built without a Python loop: block restarts are marked, a running maximum finds each block's start, and one set of paths is reused for all strategies. The SPA statistic then recentres the null with the consensus rule, so strategies that are clearly bad do not dilute the p-value. This is the piece that turned a naive $p=0.039$ into $0.56$ to $0.83$.

```python
def stationary_bootstrap_indices(n: int, B: int, mean_block: float,
                                 rng: np.random.Generator) -> np.ndarray:
    """(B, n) index paths of the Politis-Romano stationary bootstrap."""
    q = 1.0 / mean_block
    starts = rng.integers(0, n, size=(B, n))
    jump = rng.random((B, n)) < q
    jump[:, 0] = True
    t = np.arange(n)[None, :]
    last_jump = np.maximum.accumulate(np.where(jump, t, 0), axis=1)
    seg_start = np.take_along_axis(starts, last_jump, axis=1)
    return (seg_start + (t - last_jump)) % n


def spa_pvalue(d: np.ndarray, B: int = 5000, mean_block: float = 20.0,
               seed: int = 7, studentize: bool = True,
               return_detail: bool = False):
    """Hansen (2005) SPA consensus p-value for H0: max_k E[d_k] <= 0.

    d: (n, K) loss-differential/excess matrix (strategy minus benchmark).
    One common set of stationary-bootstrap paths across k preserves
    cross-strategy dependence. omega_k estimated from the bootstrap means.

    studentize=True  -> Hansen's t-statistic version (his eq. for T_n^SPA).
    studentize=False -> raw max-mean statistic; NOTE: this matches what
    arch<=8.0 actually computes regardless of its `studentize` flag (verified
    by source read 2026-07-13: SPA.compute() compares un-studentized means;
    the variance only enters the log-log recentering threshold).
    """
    d = np.asarray(d, dtype=float)
    n, K = d.shape
    rng = np.random.default_rng(seed)
    idx = stationary_bootstrap_indices(n, B, mean_block, rng)

    dbar = d.mean(axis=0)
    # bootstrap means, chunked to bound memory
    bmeans = np.empty((B, K))
    step = max(1, int(2e7 // (n * K)))
    for lo in range(0, B, step):
        hi = min(lo + step, B)
        bmeans[lo:hi] = d[idx[lo:hi]].mean(axis=1)

    omega = np.sqrt(n * bmeans.var(axis=0, ddof=1))
    omega = np.where(omega <= 0, np.nan, omega)

    # consensus recentering: deeply-losing rules keep their (negative) mean
    keep_mean = np.sqrt(n) * dbar / omega <= -np.sqrt(2.0 * np.log(np.log(n)))
    m = np.where(keep_mean, dbar, 0.0)

    scale = omega if studentize else np.ones(K)
    t_obs = np.sqrt(n) * dbar / scale
    T_spa = max(0.0, np.nanmax(t_obs))
    Z = np.sqrt(n) * (bmeans - dbar[None, :] + m[None, :]) / scale[None, :]
    T_b = np.maximum(np.nanmax(Z, axis=1), 0.0)
    p = float((T_b >= T_spa).mean())
    if return_detail:
        return p, {"T_spa": T_spa, "t_obs": t_obs, "omega": omega, "dbar": dbar,
                   "keep_mean": keep_mean}
    return p
```

### Deflated Sharpe ratio

`experiments/capital_program/scheduled_flow/s2_expression.py`

The function turns a Sharpe ratio into the probability that the true Sharpe is positive after taking the best of $N$ trials, with a variance that accounts for skewness and kurtosis. The expected maximum of $N$ trials sets the bar $SR_0$. I publish the function alone, without the strategy it was used on.

```python
def deflated_sharpe(returns: np.ndarray, n_trials: int = N_TRIALS) -> float:
    """Bailey & Lopez de Prado DSR: P(true SR > 0 | best of n_trials)."""
    T = len(returns)
    if T < 50 or returns.std() == 0:
        return 0.0
    sr = returns.mean() / returns.std()                    # per-observation SR
    sk, ku = sps.skew(returns), sps.kurtosis(returns, fisher=False)
    var_sr = (1 - sk * sr + (ku - 1) / 4 * sr**2) / (T - 1)
    if var_sr <= 0:
        return 0.0
    emc = 0.5772156649
    z1 = sps.norm.ppf(1 - 1.0 / n_trials)
    z2 = sps.norm.ppf(1 - 1.0 / (n_trials * np.e))
    sr0 = np.sqrt(var_sr) * ((1 - emc) * z1 + emc * z2)
    return float(sps.norm.cdf((sr - sr0) / np.sqrt(var_sr)))
```

### Conditional mutual information and local permutation null

`experiments/capital_program/_gates/capacity_audit.py`

The first function is the Frenzel-Pompe estimator, with counts taken at the joint-space neighbour radius. The second builds a permutation that swaps values only among near neighbours in $Z$, so the null keeps $P(X\mid Z)$. A global shuffle would break that and report fully priced signals as significant.

```python
def cmi_ksg(x, y, z, k: int = 5, rng: np.random.Generator | None = None) -> float:
    """Frenzel-Pompe / KSG nonparametric conditional MI estimate (nats):
        I(X;Y|Z) = psi(k) + <psi(n_z+1)> - <psi(n_xz+1)> - <psi(n_yz+1)>
    counts taken within the joint-space k-NN Chebyshev radius."""
    rng = np.random.default_rng(0) if rng is None else rng
    x, y, z = _as2d(x), _as2d(y), _as2d(z)
    x, y, z = _jitter(x, rng), _jitter(y, rng), _jitter(z, rng)
    joint = np.hstack([x, y, z])
    tree = cKDTree(joint)
    # distance to k-th neighbour (column 0 is the point itself, distance 0)
    dist, _ = tree.query(joint, k=k + 1, p=np.inf)
    radii = dist[:, k]
    xz = np.hstack([x, z])
    yz = np.hstack([y, z])
    cmi = (
        digamma(k)
        + _avg_digamma(z, radii)
        - _avg_digamma(xz, radii)
        - _avg_digamma(yz, radii)
    )
    return float(cmi)  # may be slightly <0 under the null; sign is not the test
# ...
def _local_permutation(z: np.ndarray, rng: np.random.Generator, k_perm: int = 5) -> np.ndarray:
    """Return an index permutation that swaps points among nearest-Z-neighbours
    (Runge 2018 CMIknn scheme). Preserves P(X|Z), breaks X-Y | Z."""
    z = _as2d(z)
    n = len(z)
    tree = cKDTree(z)
    _, nn = tree.query(z, k=min(k_perm + 1, n), p=np.inf)
    nn = nn[:, 1:] if nn.ndim == 2 and nn.shape[1] > 1 else nn  # drop self
    perm = np.empty(n, dtype=int)
    used = np.zeros(n, dtype=bool)
    for i in rng.permutation(n):
        chosen = i
        cand = nn[i].copy()
        rng.shuffle(cand)
        for c in cand:
            if not used[c]:
                chosen = c
                break
        perm[i] = chosen
        used[chosen] = True
    return perm
```

## Papers

These are the reports the research produced, as generated at the time, in the order they were written. They were written with AI agents and reviewed only by AI agents. None is peer reviewed, and later reports overturn claims made in earlier ones, so read them as a path and not as a set of settled results. The Research Path tab says what each step changed.

1. [Entropy, Arbitrage and Knowledge: What the Research Taught Me](papers/research-1-entropy-arbitrage-knowledge.pdf) (8 pages). The opening thread: mispricing as an entropy gap, and what survived the first round of testing.
2. [Entropy, Arbitrage and Knowledge: The Derivations](papers/research-2-entropy-arbitrage-derivations.pdf) (32 pages, 18 June 2026). The mathematical companion, written for review by a mathematician, with each claim labelled as theorem, validated numerical finding or conjecture.
3. [The Meso Bridge: Program Results](papers/research-3-meso-bridge-results.pdf) (5 pages). The feedback models M1 to M3, including the fat-tail result and what still had to be set by hand.
4. [The Economization Bridge](papers/research-4-economization-bridge.pdf) (9 pages, 20 June 2026). The capstone: from the entropy analogy to an overturned causal claim and a validated aggregation theory.
5. [The Economization Bridge: Mathematical Derivations](papers/research-5-economization-bridge-derivations.pdf) (8 pages, 20 June 2026). Every closed form in the capstone, derived step by step.
6. [Market Emergence from Aggregated Individuals](papers/research-6-market-emergence-from-individuals.pdf) (16 pages, 6 July 2026). The current paper: what was conjectured, what was derived, and which registered real-data tests missed.

## Limitations

- No edge has reached live trading. Every strategy tested was killed or came out null, and the one partial result is not an edge.
- The thermodynamic framing is a research question, not a finding. The thermodynamic driver tested null as a growth driver, so it works as a source of hypotheses, not as a validated mechanism.
- The feedback law in the tail-exponent model that gives 3.19 is hand-built. The model is structurally a multi-component EGARCH-type model, it needs a near-critical setting, and the 0.16 is spread across seeds, not a standard error. A later run derives the form of the law from agent switching rules, but only at model level: it is the diffusion limit of one model family, it inherits structural constants set once, it places the slow cohort by hand, and it needed an inserted leverage sign. Derivation of market dynamics from agent rules is therefore not done.
- The emergence results are statements about one model family. The joint panel does not pin down the mechanism, so real markets could produce the same panel by another route. The derived sign of the leverage effect is in-model, and its empirical magnitude is not derived.
- The horizon spectrum that explains volatility memory is assumed. The size-to-horizon test rejected the natural source of it, and 13F data cannot see sub-quarterly or decade-long horizons. The 13F instrument also nets out intraquarter trades, drops managers below the reporting floor, covers long-only US equity holdings, and matched 63% of names to tickers.
- The breadth aim for the knowledge graph is not measured. Wikilink integrity is a stated rule and not an automated check: a one-off count I ran found 30 unresolved link targets among about 8,700 distinct links (some from escaped table pipes), and 88 notes with no inbound link.
- Review is by AI agents. Nothing here is peer reviewed, and adversarial reviews by the same family of models can share blind spots.
- Data coverage limits the nulls. Paper filings are invisible to electronic disclosure data, 12.2% of purchases lacked prices, and the House parse is thin in two disclosure years.
- Test power is limited. The oracle-dispute sample has 22 flagged disputes, and the modern energy panel has little independent variation in conversion efficiency.
- The deflated Sharpe function and the review-pipeline rails have no unit tests. The capacity-audit runtime was not measured.
- Some kill tests are unfinished or unrecorded. A self-organised-criticality simulation remained to be run. The FX carry and trend kill test failed its significance gate (best net Sharpe +0.06, $t=0.3$ on nine currencies against USD), and it is not in the table.
