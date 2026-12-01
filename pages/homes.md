## Overview

**Why this project is here.** I gave AI agents a goal and let them do the job a data scientist would. The point is the depth they brought: they drew on the published literature (conformal prediction, quantile regression, volatility and regime models), picked methods that fit the problem, and produced predictions with error bars that hold up out of time. The person is still in it. I chose the goal, set the standard of honesty, and decided which number to believe.

The Home Pricing Engine is a probabilistic automated valuation model. It does not return a single price. It returns an expected value with a prediction interval, a forward price-forecast fan, and a BUY / HOLD / PASS recommendation for one listing.

I prompted the whole project. I wrote the prompts and directed every phase; an AI engineering agent wrote the code, and AI red-team reviews were run at each stage (rounds 1 to 5 were personas of the same agent, round 6 a separate agent). The build was two days of agent work and has not been independently reproduced.

The method is LightGBM on log price with leakage-safe spatial features. Intervals come from conformalized quantile regression (CQR) with Mondrian calibration by predicted-price tercile, a bounded linear drift correction, and recency weighting. The forecast is a Monte Carlo simulation (Student-t GARCH, a 3-state HMM, Poisson jumps, mean reversion, a persistent-drift term).

Results, all out-of-time. King County, rolling origins: median absolute percentage error (MdAPE) 8.45%, 90% interval coverage 90.7%. Hardest single window: 8.26%, 87.5%. Six-state model: MdAPE 9.6%, coverage 90.3% (n=12,724). One-year forecast: 2.95% median error against 5.13% for a random walk with drift, but that figure is a backtest on the data that selected the variant, not clean out-of-sample.

Status: the high-price tercile is under-covered (83.5%), the one-year forecast fan under-covers at its 80% and 95% bands, and there is no head-to-head test against Zillow's estimate. See Limitations.

## Architecture

### Components

| Name | Responsibility | Technology | Inputs | Outputs |
|---|---|---|---|---|
| KC specialist (`src/avm/model.py`) | Point value and CQR interval for King County | LightGBM, NumPy | 24 hedonic and 3 spatial features | point, mean, interval; owns 5 LightGBM models in the validated configuration (13 at the six deployed levels), per-tercile margins, drift terms |
| Spatial encoder (`src/avm/features.py`) | Leakage-safe neighbourhood features | scikit-learn BallTree | train lat/long, ZIP, price | `zip_te`, `knn_logprice`, `knn_logppsf` |
| Uncertainty helpers (`src/avm/uq.py`) | Monotone quantiles, ACI | NumPy | scores, levels | conformal level, adaptive alpha |
| National model (`src/avm/national.py`, `zhvi.py`) | Value and interval for six states | LightGBM, 5 seeds, 4 quantile models | listings plus ZHVI(zip, month) | point, interval, flags |
| Forecast engine (`src/forecast/*`) | Percentile fan and horizon statistics | `arch`, NumPy | monthly ZHVI series | fan, break-even, scenarios |
| Decision tool (`src/tool/*`) | Reconcile model, comps and listing estimate; verdict and report | Python, Markdown/PDF | record with source tags, model output | verdict, offer range, versioned report |

### Flow

1. A listing record arrives with a source tag on every field.
2. Routing sends King County ZIPs (or the bounding box 47.10 to 47.80 N, -122.55 to -121.30 E) to the KC model, everything else to the national model.
3. The model returns a point value and a conformal interval.
4. The decision tool reconciles the model with comps and, where available, a listing estimate, and widens the interval by a heuristic.
5. The forecast engine fits the local ZHVI series and simulates 20,000 paths.
6. The tool computes deal score, offer range and break-even, and writes a versioned report.

```mermaid
flowchart LR
  A["Listing record + source tags"] --> B{"Routing: KC ZIP or bbox?"}
  B -->|yes| C["KC CQR model"]
  B -->|no| D["National ZHVI model"]
  C --> E["Reconcile: model + comps + listing estimate"]
  D --> E
  F["Forecast engine"] --> G["Deal score, offer range"]
  E --> G
  G --> H["Versioned report"]
```

```mermaid
flowchart TB
  P["Pre-test data, date ordered"] --> TR["Train: point + quantile models"]
  P --> CAL["Calibration slice (latest 15%)"]
  CAL --> H1["Earlier half: fit drift a, b"]
  CAL --> H2["Later half: tune shrink s, then conformal scores"]
  H1 --> H2
  H2 --> M["Per-tercile margins delta_g"]
  TR --> OUT["Interval: quantiles + drift offset, widened by delta_g"]
  M --> OUT
```

### Key decisions and rejected alternatives

- **Intervals.** Rejected raw quantile regression (73.5% coverage at nominal 90%) and OLS normal intervals (high tercile 77.8%). Plain CQR gave 87.3% with the high tercile at 81.0%, so I added Mondrian terciles (82.2% high tercile), then drift correction (86.3%, a figure inflated by the double-use bug described in the paper below; 83.5% after the fix).
- **Validation.** Rejected random cross-validation as the headline (MdAPE 7.85%, optimistic). Forward-in-time windows give 8.26 to 8.45%.
- **Drift.** Rejected an unbounded time trend because a market turn would make it add error. Chose a shrunk, clipped offset.
- **Cross-state.** Rejected refactoring the KC neighbour-comp encoder for other states. Used ZHVI(zip, month) as a single feature instead.
- **Forecast.** v1, a naive fan, covered 0.34 / 0.63 / 0.78 at one year for the 50 / 80 / 95 bands, two to three times too narrow. v2 added a variance term structure. v3 added a capped persistent drift (CRPS beat the benchmark, but 87% of actuals fell above the median). v4 added a momentum tilt and is the final version. Six variants were counted toward minimum backtest length, and I stopped tuning to avoid fitting the 2014 to 2026 bull market.

## Mechanics

### 1. King County valuation and conformal intervals

**1.1 Data and splits.** Public King County sales, one row per house; 21,420 rows after cleaning. Backtests keep the earliest sale per house, deployment the latest. Rows are sorted by sale date and cut 70/15/15. The final protocol merges train and calibration, then holds out the latest 15% of the pre-test data as the calibration slice. That is about 2,730 rows, split by date into two halves of about 1,366 (drift fit and conformal scoring), roughly 455 per tercile (derived arithmetic). The test slice is 3,214 rows.

**1.2 Features.** 24 stateless columns in a fixed order: area terms and logs, beds and baths, `bath_per_bed`, `sqft_per_room`, waterfront, view, condition, grade, `age`, `renovated`, `age_since_reno`, lat/long, neighbour sizes, `sale_month`. Three fitted spatial features are added.

- `zip_te`: smoothed ZIP mean of log price, $\frac{n\bar y_z+30\,\bar y_{global}}{n+30}$, centred. Training rows use 5-fold out-of-fold means.
- `knn_logprice` and `knn_logppsf`: mean over the $K=15$ nearest training homes by haversine BallTree. Training rows drop themselves by row identity, not by position, which matters when co-located homes tie on distance.

Known defect: during training a home's comps may include later sales; at test time comps are always earlier. The effect was not measured.

**1.3 Models.** Point model: one LightGBM regressor, 700 trees, learning rate 0.03, 31 leaves, min child 40, subsample 0.8, colsample 0.8, seed 42, on $y=\log\text{price}$. Quantiles: one LightGBM model with `objective=quantile` per needed $\alpha$ (0.05, 0.10, 0.90, 0.95 for the 80% and 90% levels). Mean price uses Duan smearing, $\hat s=\frac1n\sum e^{r_i}$ over training residuals. The final configuration is CQR, Mondrian terciles, time recalibration, recency-weighted conformal and a shift buffer. Deployment uses six levels from 0.50 to 0.95.

**1.4 Drift correction.** Time $t_i$ is months since the last training sale. On the earlier calibration half, residuals are $r_i=y_i-\hat y_i$. The slope $b$ is the OLS coefficient on $t$ and the level is $a=\operatorname{median}(r_i-b\,t_i)$. The offset in log space is
$$o(t)=\operatorname{clip}\big(a+b\,s\,t,\ \pm 0.15\big),$$
where the shrink $s\in\{0,.25,.5,.75,1,1.25\}$ minimizes $\lvert\operatorname{median}(y-\hat y-o)\rvert$ on the later half. Motivation, measured as the median sale ratio: 0.997 on train, 0.967 on calibration, 0.920 on test. Trees cannot extrapolate a rising market.

Open issue: the later half is also the conformal scoring set, so one six-valued scalar is chosen on labels that then calibrate $\delta$. That is far smaller than the original double use (see the paper on honest intervals) but it voids the strict finite-sample guarantee. Failure mode: pro-cyclical extrapolation into a market turn, bounded only by the clip and the shrink.

**1.5 Conformal calibration.** CQR score on the conformal slice, with offset-adjusted quantile predictions:
$$s_i=\max\big(\hat q_{lo}(x_i)+o_i-y_i,\ \ y_i-\hat q_{hi}(x_i)-o_i\big).$$
Mondrian strata $g$ are the predicted-price terciles on that slice (edges stored). Recency weights are $w_i=2^{-(t_{max}-t_i)/h}$ with half-life $h=1$ month. The weighted quantile sorts scores, forms $c_k=\sum_{j\le k}w_j\big/\big(\sum_j w_j+\max_j w_j\big)$, and takes the first $k$ with $c_k\ge\ell$, else the largest score. The reserved mass $\max w$ stands for the unseen test point (after Tibshirani et al., 2019). Unweighted groups use index $\lceil (n+1)\ell\rceil/n$ with `method="higher"`. The interval is
$$\big[\,e^{\hat q_{lo}+o-\delta_g},\ e^{\hat q_{hi}+o+\delta_g}\,\big],$$
and an unseen group takes the largest $\delta$. The shift buffer calibrates on the earlier half, measures coverage on the later half and raises the target level $\ell$ by the shortfall, capped at 0.995.

**1.6 Validation protocol.** Headline numbers are out-of-time.

| Protocol | Definition | MdAPE | 90% coverage |
|---|---|---|---|
| Single window | train on earlier data, test the latest 15% (3,214 rows, spring 2015) | 8.26% | 87.5% (Wilson 95% CI 86.3 to 88.6) |
| Rolling origins | origins at 0.6, 0.7, 0.8, 0.9 of the date-ordered data, each test window 10% (about 2,142 rows), refit each time with an 85/15 train/calibration split | 8.45% (sd 0.30) | 90.7% (sd 2.6) |

Per-fold coverage is 89.2, 93.2, 92.6, 88.0 percent, so the mean hides a five-point spread. Other single-window figures: PPE10 58.2%, PPE20 84.2%, $R^2_{log}$ 0.896, COD 11.7, PRD 1.024, PRB -0.029; 80% coverage 77.2%; coverage by tercile at 90%: low 88.7, mid 90.3, high 83.5. The configuration and the shrink grid were chosen while looking at the single window, so the rolling folds are only partly independent of selection.

**1.7 Tests.** `test_knn_self_exclusion_under_duplicate_coords` builds two co-located homes at $2M and $200k and asserts the $2M home's comp feature stays under $1M. `test_intervals_ordered_and_cqr_coverage` fits Mondrian CQR with time recalibration on the original 70/15/15 split (not the weighted, shift-buffered final configuration) and asserts upper $\ge$ lower and coverage in [0.80, 0.97]. No test asserts that the conformal and drift slices are disjoint, and the coverage band is wide enough to have passed before the double-use fix.

### 2. National model

Data: public listings, about 103k across six states (AZ, MT, NC, UT, WA, OR), 84,822 after filters, June 2024 to June 2026, joined to a ZIP-level home value index (Zillow ZHVI). Targets fall back from last sold price to sold price to list price, so some targets are list prices. Filters: price \$30k to \$10M, 250 to 20,000 sqft, 0 to 12 bedrooms.

Features: 16 numeric columns, including `log_zhvi` and a proxy $\log(1+\text{sqft})-\tfrac13\log\text{zhvi}$, plus state and property-type one-hots. The ZHVI lookup is a nearest-month as-of merge by ZIP, then state, then national median; nearest can pull a month after the sale, with effect not measured. Point model: mean of 5 LightGBM seeds (600 trees, 63 leaves). Four quantile models are sorted per row to prevent crossing. Calibration: temporal 70/15/15 split, unweighted Mondrian CQR, no drift term.

Out-of-sample results (n=12,724): MdAPE 9.61%, PPE10 51.65%, PPE20 79.5%, COD 14.49, PRB -0.064 (outside the plus or minus 0.05 band), 90% coverage 90.32%, relative width 0.864. Per-state 90% coverage: AZ 89.8, MT 91.7, NC 91.1, OR 89.0, UT 91.4, WA 90.4.

ACI is implemented, $\alpha_{t+1}=\alpha_t+\gamma(\alpha_0-\text{err}_t)$ with $\gamma=0.02$, but only as an offline simulation (static 90.2% against ACI 90.0%). It is not in the serving path. Serving applies range checks, and an unseen state or a ZIP missing from ZHVI sets confidence to low. There is no untouched final holdout for this model.

### 3. Forecast engine

The series is monthly ZHVI (smoothed, seasonally adjusted), so the forecast is of an index, not of transaction prices. Zillow revises history, so the backtest is not a real-time vintage test.

**3.1 Fit.**

- Trend: Theil-Sen slope on at most 300 subsampled points, averaged 50/50 with the trailing 120-month mean log return when $n\ge132$.
- Momentum: $m=\tfrac{12}{18}(y_T-y_{T-18})$.
- Volatility: GARCH(1,1) with a GJR term and Student-t errors on monthly returns. The level is overridden to the empirical standard deviation of 12-month overlapping log returns, so GARCH supplies only the shape ($\alpha,\beta$, reset to 0.06 and 0.90 if $\alpha+\beta\ge0.999$).
- Variance term structure: solve $V(h)=a\,h+b\,h^2$ at $h=12$ and $h=60$ months and take persistent annual volatility $=12\sqrt{b}$, with $b\ge0$.
- Regimes: 3-state diagonal Gaussian HMM, several restarts, 400 iterations; the start state is drawn from the filtered (causal) posterior.
- Jumps: points beyond 3 robust MAD-sigma are jumps; $\lambda=n_{jumps}/n$, size mean and sd from them.
- Tail: a generalized Pareto fit to the worst 10% of monthly losses gives $\xi$, VaR99 and ES99. These are reported only. The simulation does not use the GPD.
- Mean reversion: AR(1) on deviation from trend, $\theta=-\ln\phi$. An ADF test sets reversion strength to 1.0, 0.5 or 0.25 for $p<0.10$, $<0.30$, else.

**3.2 Simulation.** 20,000 paths, seed 42, antithetic pairs. Per month:
$$r_t=\mu_{base}+m_t+\mu^{pers}_t+0.25(\mu_{reg}-\mu_{base})-\tfrac12\sigma_t^2+\text{pull}_t+\sigma_t\varepsilon_t+\eta_t+J_t$$

- $m_t=m_{excess}\,2^{-(t-1)/24}$, clipped to $-0.10$ to $+0.12$ per year around base.
- $\mu^{pers}_t=\operatorname{clip}(\phi\,\mu^{pers}_{t-1}+\sigma_{pers}z_t,\ \pm0.15/12)$ with $\phi=2^{-1/240}$, a half-life of 240 months (20 years).
- $\varepsilon_t$ is unit-variance Student-t with 6 degrees of freedom.
- $\eta_t$ is idiosyncratic noise, 6% annual by default for one property and 0 in backtests.
- $\sigma_{t+1}^2=\omega+\alpha(\sigma_t\varepsilon_t)^2+\beta\sigma_t^2$, clipped to $[0.1,25]\times$ long-run variance.
- $\text{pull}_t=-\kappa\,\text{dev}_{t-1}$, clipped to $\pm0.03$.
- $J_t$ is a Poisson count times a normal jump size.

Percentiles p5 to p95 per month come from the path matrix. Cost is $O(N\cdot T)$ with a Python loop over months; I have no timing measurements.

**3.3 Backtest.** Eight states, expanding window, an origin every 6 months, minimum 120 training months, 3-month embargo, horizons 12 / 36 / 60 months, 4,000 paths, n=166 origin-state pairs per horizon. Scores: median APE, RMSE, directional accuracy, coverage at 50 / 80 / 95, PIT with a KS test, and CRPS in energy form $E|X-y|-\tfrac12E|X-X'|$. A Politis-Romano stationary-bootstrap SPA test (block 6, 2,000 draws) compares CRPS against the benchmark.

| Metric | 12 months | 36 months | 60 months |
|---|---|---|---|
| Median APE, model | 2.95% | 11.40% | 20.15% |
| Median APE, random walk with drift | 5.13% | 15.08% | 22.28% |
| RMSE | model better | model better | benchmark better |
| Direction accuracy, model | 0.86 | 0.81 | 0.84 |
| Direction accuracy, benchmark | 0.90 | 0.99 | 1.00 |
| Fan coverage 50 / 80 / 95, model | 0.64 / 0.78 / 0.86 | 0.52 / 0.75 / 0.83 | 0.40 / 0.70 / 0.79 |

Mean (not median) APE at one year is 5.23%. The benchmark's pooled coverage is 0.08 / 0.18 / 0.23. PIT uniformity fails (KS p about 0).

All of these are backtest figures, not clean out-of-sample:

- The final variant was chosen from six on this same backtest, so selection and scoring share data.
- Origins every six months at horizons up to 60 months overlap heavily, and states are correlated, so SPA p-values (0.0005 to 0.0065 by horizon, 0.000 pooled) overstate the evidence.
- 2014 to 2026 is almost one-directional: the fraction of actuals above the median is 64% / 89% / 95% at 12 / 36 / 60 months.
- The benchmark is narrow by construction, so beating it on CRPS is a low bar.

**3.4 Tests.** `tests/test_forecast.py` has 15 tests: percentile monotonicity, same-seed reproducibility, a different seed changes the fan, horizon bands widen, medians increase, break-even is monotone in cost, scenarios are ordered, national fallback, and chart rendering. `test_coverage_sanity_synthetic` draws truth from the engine's own process and checks 80% coverage in [0.72, 0.88]. That is an internal consistency check, not evidence of real-world calibration.

### 4. Decision tool

Routing uses the KC ZIP set or bounding box, otherwise the national model with a coverage confidence of high, moderate or low.

Reconciliation blends anchors: the area-adjusted model (weight 1), comps (0.30 / 0.45 / 0.60 by coverage) and a listing estimate (0.45 / 0.60 / 0.80), multiplied by 1.4 when the model is flagged, then normalized. The reconciled interval takes the model's relative half-widths, re-centres them on the blend and widens by $\min(1+0.6\cdot\text{imputed share}+0.5\cdot\text{disagreement},\,2)$. That widening is a heuristic. Only the raw model interval is conformally calibrated; the reconciled range is not.

Deal score $=0.6\cdot\operatorname{clip}(50+250\,\text{margin})+0.4\cdot100(1-\text{band position})$. Verdict: BUY if asking is at or below expected value, HOLD if at or below the upper bound, else PASS. The opening offer is $\min(\text{asking},\max(\text{low},\text{target}(1-0.04-\ldots)))$. The trust score is a product of data-trust, coverage, agreement and movement factors.

`tests/test_tool.py` has 14 tests: override precedence, cascade tiers, routing, verdict bands, affordability, parser, price history, listing-estimate anchor and versioning. There is no accuracy validation of the reconciled value or the verdict against real outcomes. The suite totals 39 tests across four files.

## Code

### Weighted and finite-sample conformal quantile

`src/avm/model.py`

```python
    @staticmethod
    def _conf_quantile(score, level, weights=None):
        n = len(score)
        if n == 0:
            return 0.0
        if weights is None or np.allclose(weights, weights[0]):
            q = min(1.0, np.ceil((n + 1) * level) / n)   # finite-sample correction
            return float(np.quantile(score, q, method="higher"))
        # weighted (shift-robust) quantile: reserve 1/(sum_w + w_max) mass for the
        # unseen test point (Tibshirani et al. 2019), so high levels stay conservative.
        order = np.argsort(score)
        s = np.asarray(score)[order]
        w = np.asarray(weights, float)[order]
        w_inf = w.max()
        cw = np.cumsum(w) / (w.sum() + w_inf)
        idx = int(np.searchsorted(cw, level, side="left"))
        return float(s[min(idx, n - 1)])
```

With equal weights this is the standard split-conformal quantile with the $(n+1)$ correction. With recency weights it reserves one extra copy of the largest weight as mass for the unseen point, so the quantile stays conservative at high levels instead of treating the calibration set as the whole population.

### Mondrian CQR calibration

`src/avm/model.py`

```python
    def _calibrate_conformal(self, calib_df):
        y = calib_df["log_price"].to_numpy(float)
        Xc, _ = self._matrix(calib_df)
        off = self._time_offset(calib_df)
        qp = {a: v + off for a, v in self._quantile_preds(Xc).items()}
        groups = self._mondrian_groups(Xc, off) if self.cfg.mondrian else None
        # recency weights: up-weight calib points closest (in time) to the test
        # window -> shift-robust (weighted) conformal calibration.
        if self.cfg.weighted_conformal:
            t = self._tmonths(calib_df)
            w = np.power(2.0, -(t.max() - t) / self.cfg.conformal_halflife)
        else:
            w = np.ones(len(y))
        for lv in self.cfg.levels:
            lv_t = self.nominal_adj_.get(lv, lv)             # shift-buffered target
            lo_a = round((1 - lv) / 2, 4)
            hi_a = round(1 - (1 - lv) / 2, 4)
            score = np.maximum(qp[lo_a] - y, y - qp[hi_a])   # CQR conformity score
            if groups is None:
                self.conformal_[lv] = self._conf_quantile(score, lv_t, w)
            else:
                self.conformal_[lv] = {
                    g: self._conf_quantile(score[groups == g], lv_t, w[groups == g])
                    for g in np.unique(groups)}
```

The score is the CQR conformity score on quantile predictions already shifted by the drift offset. Margins are computed separately per predicted-price tercile so expensive homes get their own correction instead of inheriting the pooled one. That step, taken together with the spatial features added in the same pass, moved high-tercile coverage from 81.0% to 82.2%, and it still falls short.

### Disjoint drift and conformal slices, with shrink tuning

`src/avm/model.py`

```python
    @staticmethod
    def _split_calib(calib_df):
        """Disjoint temporal halves: drift-fit (earlier) | conformal (later,
        closest to test). Keeps the CQR calibration set independent of the
        drift-line fit -> restores the conformal coverage guarantee."""
        cs = calib_df.sort_values("sale_date")
        h = len(cs) // 2
        return cs.iloc[:h].copy(), cs.iloc[h:].copy()

    def _fit_drift(self, drift_df):
        Xc, _ = self._matrix(drift_df)
        rc = drift_df["log_price"].to_numpy(float) - self._raw_point(Xc)
        t = self._tmonths(drift_df)
        b = float(np.linalg.lstsq(np.column_stack([np.ones_like(t), t]), rc,
                                  rcond=None)[0][1])
        self.time_b_ = b
        self.time_a_ = float(np.median(rc - b * t))    # robust median-centered level

    def _tune_shrink(self, conf_df):
        """Pick the extrapolation-trust scalar that centers the median sale
        ratio on the held-out (disjoint) conformal slice. No test data used."""
        Xc, _ = self._matrix(conf_df)
        raw = self._raw_point(Xc)
        y = conf_df["log_price"].to_numpy(float)
        t = self._tmonths(conf_df)
        best_s, best_abs = self.cfg.time_b_shrink, np.inf
        for s in (0.0, 0.25, 0.5, 0.75, 1.0, 1.25):
            off = np.clip(self.time_a_ + self.time_b_ * s * t,
                          -self.cfg.time_offset_clip, self.cfg.time_offset_clip)
            med = abs(float(np.median(y - (raw + off))))
            if med < best_abs:
                best_s, best_abs = s, med
        self.time_shrink_ = best_s
```

This is the fix for the red-team finding that the drift line and the conformal scores used the same rows. The drift is fit on the earlier half. The shrink scalar is still chosen on the later half, which is also the conformal scoring set, so the strict guarantee is only approximately restored.

### Adaptive conformal inference

`src/avm/uq.py`

```python
class ACI:
    """Adaptive Conformal Inference for one nominal level (1 - alpha0).

    Maintains an adaptive miscoverage rate alpha_t. After each prediction whose
    truth is later revealed, alpha_{t+1} = alpha_t + gamma*(alpha0 - err_t),
    where err_t = 1 if the point fell OUTSIDE the interval. The effective
    quantile level used for the conformal correction is (1 - alpha_t), clipped to
    [0,1]. Coverage converges to 1 - alpha0 regardless of distribution shift.
    """

    def __init__(self, alpha0: float, gamma: float = 0.02):
        self.alpha0 = alpha0
        self.gamma = gamma
        self.alpha_t = alpha0

    def level(self) -> float:
        return float(np.clip(1.0 - self.alpha_t, 0.0, 1.0))

    def update(self, covered: bool):
        err = 0.0 if covered else 1.0
        self.alpha_t = float(self.alpha_t + self.gamma * (self.alpha0 - err))
        # keep in a sane band
        self.alpha_t = float(np.clip(self.alpha_t, 0.0, 1.0))
```

Each miss lowers $\alpha_t$ by $\gamma(1-\alpha_0)$ and each hit raises it by $\gamma\alpha_0$, so the target level tracks recent coverage. In this project it runs only in an offline simulation on the national model; it is not used when serving.

### Variance term structure

`src/forecast/drift.py`

```python
    # Decompose total 5y variance into a diffusion part (sqrt-scaling at the 1y vol) and
    # a PERSISTENT part that scales linearly in time (a random-walk drift). Solve:
    #   Var(h) = sigma_diff^2 * h + sigma_pers^2 * h^2    (months)
    # using the 12m and 60m points. sigma here are MONTHLY.
    h1, h2 = 12.0, 60.0
    V1 = d12 ** 2
    V2 = (d60 ** 2) if np.isfinite(d60) else (d12 ** 2) * 5 * (sd60 ** 2)
    # V1 = a*h1 + b*h1^2 ; V2 = a*h2 + b*h2^2  ->  solve for a (diff var) and b (pers var)
    A = np.array([[h1, h1 ** 2], [h2, h2 ** 2]])
    try:
        a, b = np.linalg.solve(A, np.array([V1, V2]))
    except Exception:
        a, b = V1 / h1, 0.0
    b = max(b, 0.0)
    sigma_pers_monthly = float(np.sqrt(b))
    persistent_annual_vol = sigma_pers_monthly * 12.0  # linear-in-time => annual = monthly*12
```

House prices are positively autocorrelated, so the variance of the h-month return grows faster than linearly. Two empirical dispersion points pin down a diffusion term and a persistent term, a 2x2 linear solve. This replaced the v1 fan that scaled one-year volatility by square root of time and was two to three times too narrow.

### Monte Carlo monthly step

`src/forecast/montecarlo.py`

```python
        # persistent drift: slowly-reverting RW (super-diffusion engine), hard-capped
        if sigma_pers_monthly > 0:
            dz_half = rng.standard_normal(half)
            dz = np.concatenate([dz_half, -dz_half])
            mu_pers = np.clip(pers_phi * mu_pers + sigma_pers_monthly * dz,
                              -pers_cap_monthly, pers_cap_monthly)

        # decaying momentum tilt (largest near term, fades to long-run trend)
        mom_t = mom_excess_m * (mom_decay ** (t - 1))

        # central monthly drift: base trend + momentum + persistent wander + light regime tilt
        mu_t = base_mu_m + mom_t + mu_pers + 0.25 * (mu_reg - base_mu_m)

        # diffusion volatility (GARCH-shaped)
        sigma_t = np.sqrt(sig2)

        eps_half = _student_t_shocks(rng, df, half)
        eps = np.concatenate([eps_half, -eps_half])
        idio_half = rng.standard_normal(half)
        idio = np.concatenate([idio_half, -idio_half]) * idio_m

        pull = np.clip(-kappa * dev, -cfg.reversion_cap, cfg.reversion_cap)

        jmp = np.zeros(n_eff)
        if jump.lambda_monthly > 0 and jump.jump_std_log >= 0:
            nj = rng.poisson(jump.lambda_monthly, size=n_eff)
            hit = nj > 0
            if hit.any():
                jmp[hit] = rng.normal(jump.jump_mean_log, max(jump.jump_std_log, 1e-6),
                                      size=int(hit.sum())) * nj[hit]

        r = mu_t - 0.5 * sigma_t ** 2 + pull + sigma_t * eps + idio + jmp
        log_paths[:, t] = log_paths[:, t - 1] + r

        dev = dev + r - trend.slope_per_month
        shock = sigma_t * eps
        sig2 = omega + alpha * (shock ** 2) + beta * sig2
        sig2 = np.clip(sig2, lr_var * 0.1, lr_var * 25.0)
```

One loop iteration is one month across all paths at once. Shocks are drawn for half the paths and negated for the other half (antithetic pairs) to reduce Monte Carlo noise. The momentum tilt, persistent drift and reversion pull are each clipped so no single term can run away, and variance is clipped to a band around its long-run level.

## Papers

- [Home Purchase Intelligence Report: 1400 E South Temple, Salt Lake City](papers/homes-property-report-1400-e-south-temple.pdf) (8 pages, version 2, as of 2026-05-31). The report the tool generates for one listing, unedited. Two known defects are visible in it: the header shows a 7.000% mortgage rate while the figures use 6.875%, and the flood-zone bullet is wrong for this property.

## Limitations

- Geography: one King County specialist (2014 to 2015 sales) and six states in the national model; outside these the model flags low confidence.
- No head-to-head test against Zillow's estimate. The listing estimate is blended in as an input, so there is no independent comparison.
- The high-price tercile is under-covered at 83.5% against a target of 85% or more.
- The one-year forecast fan under-covers at the 80% and 95% bands: 0.64 / 0.78 / 0.86 coverage for the 50 / 80 / 95 bands (the 50% band over-covers). At five years all three bands under-cover (0.40 / 0.70 / 0.79).
- The forecast variant was chosen on the same backtest that scores it, so 2.95% against 5.13% at one year is a backtest figure, not clean out-of-sample.
- The model beats the random walk on RMSE at 12 and 36 months and loses at 60; the benchmark has better directional accuracy.
- SPA p-values are overstated by overlapping origins and correlated states.
- The GPD tail fit is reported but not used in simulation.
- The persistent-drift half-life in code is 20 years.
- The decision tool's reconciled interval is a heuristic widening; only the raw model interval is conformally calibrated.
- The drift shrink is chosen on the same slice that scores the conformal quantile.
- The whole build was two days of agent work and has not been independently reproduced.
