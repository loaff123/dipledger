# When a period depends on a visit

## Question and scope

Will a strong box-shaped dip still rank highly if any one or two observed windows disappear? The intended audience is learners and observers auditing candidates. That use case is a hypothesis. No user interviews were conducted.

[Box least squares](https://arxiv.org/abs/astro-ph/0206099) is established. [Astropy](https://docs.astropy.org/en/stable/api/astropy.timeseries.BoxLeastSquares.html) already offers per-transit counts and log likelihoods. Here the deletion test participates in ranking every grid cell before a winner is chosen. The contribution is an implementation and diagnostic workflow. No first-discovery claim is made.

## Architecture and score

The CLI and the web worker call the same engine. Each candidate has period P, first centre E in the first cycle, and duration D. A visit consists of samples in the half-open interval [E + kP − D/2, E + kP + D/2). Empty windows remain missing. An occupied window may contain just one measurement.

For n in-window and m other samples the unweighted score is

    max(0, mean_out − mean_in) × sqrt(n m / (n + m)).

This is the square root of the reduction in residual sum of squares from fitting a lower level inside the box. The units are ppt. Empty groups score zero. The score is uncalibrated and depends on scale and sample count. Subtract the median, use compensated prefix sums and round scores at or below 1e−9 ppt to zero to suppress numerical artefacts.

Single and pair scores take the minimum ordinary score left after deleting exactly one or two distinct observed visits, respectively. They require at least three or four visits. Only in-window samples are removed. The outside level stays fixed. For the same total number of discarded points, removing a smaller flux sum leaves a larger in-window mean and thus a smaller or equal score. Keep the two lowest sums in each group of equal visit size and compare pairs of sizes. Exact ties may have multiple valid witnesses. This preserves the minimum without enumerating every pair. For K visits and G distinct counts, aggregation takes O(K + G²) time. The worst case is quadratic. Selection of a worst pair under one period does not classify glitches.

The grid uses linear frequency from 1/1.5 to 1/5.5 per day. With span T, the interval count is ceil((1/1.5 − 1/5.5) × 4T × 5.5 / D). Each period has ceil(4P / D) uniformly spaced phases. Monotone boundary cursors for each cycle reuse previous positions across phases. Binary search and direct classification are separate test paths. Winners are grid estimates with first-encountered tie breaking. No continuous refinement or error bars. The slider visits the same grid.

## Evidence on observations

All methods used identical samples, two-hour boxes, one thread and the same phase grid. Each column gives a period in days. Data and catalogue links are in [DATA.md](DATA.md).

| Target | Reference | Ordinary | Single | Pair |
|---|---:|---:|---:|---:|
| TrES-2 b | 2.47063 | 2.47151 | 2.47151 | 2.47151 |
| Kepler-4 b | 3.21366 | 3.21741 | 3.21507 | 3.21507 |
| Kepler-6 b | 3.234699 | 3.23507 | 3.23507 | 3.23507 |
| Kepler-7 b | 4.885489 | 4.89392 | 4.89392 | 4.89392 |

Four known positives were selected deliberately, three after the pilot. All estimates were within 0.01 d. These few examples give no evidence of general survey completeness or a consistent real-data advantage over ordinary fitting.

## Controlled tests and failures

The [pilot](pilot.json) motivated adding pair removal after single removal recovered only 2 of 40 periods under two defects. Run `node tests/bench.mjs --pilot` to replay those seeds against the current three-method engine. The stored two-method run predates numerical hardening and optimisation.

The [holdout](results.json) used separate seeds starting at 982451653 with stride 2654435761 modulo 2³². All methods used the same cadences and 0.015 d recovery tolerance, without allowing harmonics. Each 30-day series has a 5 ppt, 2 h periodic box, P drawn between 2.15 and 3.60 d, bounded random noise, jittered half-hour cadence, randomly missing samples and a gap. Added isolated 80 ppt boxes avoid true transits. This is an intentionally severe, matched-shape test. Seeds are held out within one generator, without external blinding.

| Simulated input | Ordinary | Single | Pair |
|---|---:|---:|---:|
| Clean | 40/40 | 40/40 | 40/40 |
| One bad visit | 1/40 | 40/40 | 40/40 |
| Two bad visits | 0/40 | 4/40 | 40/40 |
| Three bad visits | 0/12 | 1/12 | 10/12 |
| Correlated noise | 10/12 | 9/12 | 10/12 |
| First eight days only | 12/12 | 7/12 | 0/12 |

The last three rows are exploratory [stress cases](stress.json) using seeds 1729 + 97531i. The noise test adds a first-order component with coefficient 0.94. Few visits favour short aliases because longer periods may be ineligible. For spans below 16.5 d, the browser opens the ordinary view first and flags the limitation. Sparse coverage can matter on longer series too.

**All three returned candidates for every one of eight noise-only curves and eight isolated-artifact curves without a periodic signal.** The flat control gave none. These scores rank trials. They do not give false-alarm probabilities. Stellar variability, eclipsing binaries, systematics, irregular coverage and harmonics remain confounders. The model ignores exposure integration, uncertainty weights, limb darkening and timing variations.

## Verification and performance

Independent two-level least-squares refits covered 800 seeded random trials, 3,359 single and 8,573 pair removals. Maximum numerical difference was below 4 × 10⁻¹² ppt. Eleven fixtures and four deliberately damaged results exercise boundaries and failure detection. A flat record with a single outlier previously produced a spurious score around 10⁻¹³. The regression now requires no deletion peak. The optimized profile matches independent binary window searches across 27,307 grid cells on a small record. All 14 single and 91 pair deletions on TrES-2 were recomputed directly.

On Linux with Node 24.22.3 and AMD EPYC 9V74, 553,496 TrES-2 grid cells across all three rankings took 593 ms cold, 371 ms median and 560 ms p95 over 20 subsequent runs. Excludes parsing and rendering. A separate 20,000-row, 90-day, five-hour stress run took 831 ms. No speed claim against external solvers. Raw timing samples and seeds are stored alongside the results.

Browser regression uses Chromium, English and Simplified Chinese, desktop and 390 px mobile emulation, subpath loading, network and console checks, keyboard navigation, trial changes, actual JSON download, imported duplicate timestamps, short records, flat records and selected axe rules. This does not cover physical phones or a full accessibility audit.

Bounds include 24–20,000 samples, at least five days, 1.5 MB, absolute time up to 10 million days, deviations up to 100,000 ppt and a 1–5 h CLI box. The UI offers 2–5 h. A scan rejects more than 10,000 frequency intervals or 12 million estimated visit windows. For example a one-hour box on the default series exceeds this budget. The CSV format is numeric, comma-separated, without quoting or missing values. Use calibrated inputs on one time system. See [release gates](ACCEPTANCE.md).
