# 美股季度模板筛选与独立观察价（Landmine）

供 Agent 在执行美股季度模板筛选、美股归因／过滤诊断或独立观察价计算时按需读取。模板规则以 [template-screening.yaml](../cli/src/policy/template-screening.yaml) 为准，观察价参数以 [landmine.yaml](../cli/src/policy/landmine.yaml) 为准，术语见 [CONTEXT.md](../CONTEXT.md)。

## 美股季度模板筛选

美股沿用季度行业模板路径（支持项投票、行业模板与席位分配），与 A 股证据筛选分别执行和保存。

```bash
cd skills/market-screener/cli

# 默认离线 fixture 样本（--spec 默认指向 src/policy，可省略）
npm run -s dev -- run --markets US --quarter 2026-Q2 --output /tmp/us-run

# 显式联网采集（SEC / Yahoo 来源）
npm run -s dev -- run --markets US --quarter 2026-Q2 --adapter live --output /tmp/us-live

# CN 与 US 分别执行并独立保存（须提供 --quarter；混合时按市场分目录落盘）
npm run -s dev -- run --markets CN,US --quarter 2026-Q2 --output /tmp/mixed
```

**常用查询命令**（完整参数见对应 `--help`）：
- 过滤统计：`npm run -s dev -- filter-breakdown --from-output /tmp/us-run/2026-Q2/US --stdout`（按需追加 `--template-tracks` 查看模板路径规则失败分布）。
- 个股解释：`npm run -s dev -- explain AAPL --market US --fixture <records.json>`。

**产物与汇报边界**：
- `candidates.yaml` 保存席位分配后的入选队列，`deferred.yaml` 保存容量外合格队列（区别于缺数据的太难公司）；`prefilter-excluded.yaml` 保存联网初筛排除项，不进入 `excluded.yaml`。
- 明确说明本次使用的是离线 `fixture` 还是 `--adapter live`，以及 `metric_coverage` / `enrichmentFailure`（如 `cik_unresolved`、`fetch_failed`）。
- 历史指标仅由口径兼容的原值派生，不从 ROE 比例、假设债务或毛利率伪造 ROIC、负债或 EBITDA；低置信度（`data_confidence_low`）、代理（`proxy`）或降级结果必须在汇报中保留标记。

## 独立观察价（`landmine`）

仅在用户**显式要求**并提供符合格式的输入文件（`audit-summary.yaml`）时调用；不自动触发，不生成筛选资格，也不替代独立定性审计（如 `stock-analysis-audit`）的价格分层与估值判断。

```bash
cd skills/market-screener/cli
npm run -s dev -- landmine --from ./audit-summary.yaml --output /tmp/landmines.yaml --quarter 2026-Q2
```

**口径与校验约束**：
- 输入文件须包含 `shortlist_for_landmine` 列表，每条记录须提供 `ticker`、`market`（`CN`/`US`）及正数 `fair_value_bull_mean`；`mispricing` 路径另须提供正数 `current_price`（缺失或非法值将报错拒绝）。
- 当前支持两条路径，折扣系数由 [landmine.yaml](../cli/src/policy/landmine.yaml) 驱动：
  - `quality`（默认）：`fair_value_bull_mean × discount_factor`（默认 `0.70`）；
  - `mispricing`：`min(current_price × spot_discount_factor, fair_value_bull_mean × discount_factor)`（默认 `0.85` 与 `0.70`）。
- 汇报时注明其仅为基于外部输入公允价值参考的离线算术观察价，不代表筛选通过或买入指令。
