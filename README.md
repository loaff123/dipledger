# Dipledger

[Try the interactive transit audit · 打开交互演示](https://loaff123.github.io/dipledger/)

Two bad visits can turn a 2.49623-day signal into a convincing 5.04791-day peak. In the included simulation, excluding either visit alone still favours the wrong period. Scoring every trial by what survives the worst pair recovers 2.49484 days.

Dipledger is an offline lab for examining repeated dips in stellar brightness. Compare three period searches, inspect the phase-folded measurements and refit individual visits. Four real NASA Kepler light curves and separate controlled simulations are included.

**Use this to investigate candidates.** Noise also produces peaks. Two-event removal failed on all 12 short-record simulations where the ordinary fit succeeded. See [the full results and limitations](REPORT.md).

## Run

With Node 22.13+ or 24, run `node cli.mjs`. No install or network is needed. The 1,410 TrES-2 b observations yield 14 measured visits and 2.47151 days, about 76 seconds above the discovery estimate. This is a coarse grid estimate.

- `node cli.mjs injected` runs the one-defect simulation. Compare 4.21526 days for ordinary fitting with 2.49484 days under single removal.
- `node cli.mjs k6.csv 2 --full > audit.json` exports the two-hour scan with period profiles and event details. Substitute your own CSV or choose k4.csv or k7.csv.
- To explore locally, run `python3 -m http.server 3000 --bind 127.0.0.1` in this directory and visit http://127.0.0.1:3000/ . The example data and worker load over HTTP. All computation runs locally.

## A five-minute audit

Select **Simulation · two artefacts**, then **All visits**. Use **Show worst pair** to see the ordinary score collapse. Switch to **Worst pair removal** to inspect the competing period. Try **Full phase** to see observations beyond the zoomed region. A selected pair is specific to its trial period and can include genuine transits. The cards change the ranking. Checkboxes refit only the selected box, keeping its period and phase fixed. Use arrow keys on the period slider, Tab and Space on the event list, and **Audit JSON** to export.

CSV input starts with the literal header `day,ppt`. Give strictly increasing observation days and signed flux deviations in parts per thousand, with dimming negative. See [example data](tres.csv). Use a consistent time system. The app neither detrends nor reads measurement errors. Imported files stay in the tab. Reports include event times and aggregate flux information. Inspect them before sharing.

## Reproduce

Run `sh tests/reproduce.sh` for offline numerical tests and the four real targets. Run `FULL=1 sh tests/reproduce.sh` to regenerate the holdout and sensitivity checks. The long tests compare non-timing outputs with the recorded files on the reference Node runtime. For browser checks, install test dependencies with `npm ci --ignore-scripts`, then run `BROWSER_TESTS=1 sh tests/reproduce.sh`. Set CHROMIUM to a Chromium executable if needed. The default is /usr/bin/chromium.

[Acceptance gates](ACCEPTANCE.md) · [Algorithm and results](REPORT.md) · [Kepler data and credits](DATA.md) · [MIT code licence](LICENSE)

## 中文使用说明

在内置双异常模拟中，真实注入周期为 2.49623 天。普通箱形拟合和逐次剔除都选中了 5.04791 天。把每个候选在剔除任意两次事件后的最低分作为排名依据，得到 2.49484 天。这个工具适合核查周期候选。纯噪声也会产生峰值，不能据此确认行星。观测跨度较短时，双事件剔除可能偏向短周期。

执行 `node cli.mjs` 可离线复算真实 TrES-2 b 数据，结果约 2.47151 天，包含 14 个有观测的窗口。执行 `node cli.mjs injected` 可复算单异常模拟。用 `node cli.mjs k6.csv 2 --full > audit.json` 导出详细报告。也可以换成自己的 CSV，表头为 `day,ppt`，第一列为严格递增的日数，第二列为相对亮度的千分偏差，变暗为负。

在根目录运行 `python3 -m http.server 3000 --bind 127.0.0.1`，访问 http://127.0.0.1:3000/ 并切换简体中文。选择“双异常”模拟，先点“全部事件”，再点“查看最不利的一对”，观察重拟合分数。切换到双事件剔除查看另一候选。勾选事件只重算固定周期和相位下的分数，所选事件未必是异常点。导入文件在浏览器本地处理。报告含时间与亮度摘要，分享前请检查。

执行 `sh tests/reproduce.sh` 复查核心测试。完整实验加 `FULL=1`，浏览器检查需安装锁定的测试依赖并加 `BROWSER_TESTS=1`。方法、失败案例和数据来源见 REPORT.md 和 DATA.md。代码采用 MIT 许可，实际观测来自 NASA Kepler 任务和 STScI 的 MAST 档案。
