# Observations and credits

This work includes data collected by the Kepler mission and obtained from the MAST data archive at the Space Telescope Science Institute (STScI). Funding to US Institutions for the Kepler mission was provided by the NASA Science Mission Directorate. STScI is operated by the Association of Universities for Research in Astronomy, Inc., under NASA contract NAS5–26555.

[MAST acknowledgements](https://archive.stsci.edu/publishing/mission-acknowledgements) · [STScI content use](https://www.stsci.edu/copyright) · [Kepler archive](https://archive.stsci.edu/kepler/). The extracts contain numerical observations only. Credit the original mission and archive when reusing them. No endorsement is implied.

## Q1 long cadence

| File | Kepler ID and original FITS | Catalogue | Rows | Median flux (electrons/s) |
|---|---|---|---:|---:|
| tres.csv | [11446443](https://archive.stsci.edu/pub/kepler/lightcurves/0114/011446443/kplr011446443-2009166043257_llc.fits) | [TrES-2 b](https://exoplanetarchive.ipac.caltech.edu/overview/TrES-2%20b) | 1410 | 403696.25 |
| k4.csv | [11853905](https://archive.stsci.edu/pub/kepler/lightcurves/0118/011853905/kplr011853905-2009166043257_llc.fits) | [Kepler-4 b](https://exoplanetarchive.ipac.caltech.edu/overview/Kepler-4%20b) | 1439 | 174909.703125 |
| k6.csv | [10874614](https://archive.stsci.edu/pub/kepler/lightcurves/0108/010874614/kplr010874614-2009166043257_llc.fits) | [Kepler-6 b](https://exoplanetarchive.ipac.caltech.edu/overview/Kepler-6%20b) | 1405 | 73614.7265625 |
| k7.csv | [5780885](https://archive.stsci.edu/pub/kepler/lightcurves/0057/005780885/kplr005780885-2009166043257_llc.fits) | [Kepler-7 b](https://exoplanetarchive.ipac.caltech.edu/overview/Kepler-7%20b) | 1429 | 107909.5625 |

Retrieved 26 December 2026 UTC. Each FITS file has 1,639 cadences. Keep finite TIME and PDCSAP_FLUX, positive flux and SAP_QUALITY equal to zero. TIME is in days relative to BJD 2454833.0. Transform flux to 1000 × (flux / median − 1) and round time to eight decimals and deviation to six. No further detrending, clipping or interpolation. The script checks the exact input SHA-256 before reading fixed offsets. To reproduce one extract, download the corresponding file, run `node tests/extract.mjs product.fits > candidate.csv` and compare it with the listed CSV. The custom reader only accepts these four products.

TrES-2 b's reference period is the discovery value from [O’Donovan et al. 2006](https://arxiv.org/abs/astro-ph/0609335). Other reference periods are rounded values from the linked NASA Exoplanet Archive pages. The references serve only to evaluate and explain the results. The simulator uses its own time base and generated samples. No simulated measurements are mixed with the observations.
