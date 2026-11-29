---
name: market-screener
description: A 股与美股确定性定量筛选、归档结果查阅与归因、过滤诊断及独立观察价计算。
disable-model-invocation: true
---

# 定量筛选器（Market Screener）

显式调用时运行。通过确定性 CLI 对 A 股或美股执行定量筛选、归档查阅、归因与对比；本 skill 独立产出研究候选，不构成也不自动启动单公司定性审计（定性研究由独立的 `stock-analysis-audit` 负责）。

## 按分支加载参考文件

仅加载当前任务所需参考，参数细则以 CLI `--help` 与 `cli/src/policy/` 为唯一事实来源：

| 任务分支 | 必须读取 | 按需查阅 |
| --- | --- | --- |
| A 股新跑、离线重算或汇报候选 | [CN 筛选解读与汇报口径](references/cn-reporting.md) | 术语见 [CONTEXT.md](CONTEXT.md)；阈值见 [cn-screening.yaml](cli/src/policy/cn-screening.yaml) |
| 查阅已有 A 股归档（候选、个股归因、过滤诊断、版本对比、重放） | [CN 筛选解读与汇报口径](references/cn-reporting.md) | 术语见 [CONTEXT.md](CONTEXT.md) |
| 美股季度模板筛选与归因 | [美股模板与观察价](references/us-and-landmine.md) | 模板参数见 [template-screening.yaml](cli/src/policy/template-screening.yaml) |
| 独立观察价计算（`landmine`，仅显式要求时） | [美股模板与观察价](references/us-and-landmine.md) | 参数见 [landmine.yaml](cli/src/policy/landmine.yaml) |

## 执行流程

所有命令在 `skills/market-screener/cli` 目录执行，使用 `npm run -s dev -- <子命令>`（加 `-s` 保证 stdout 为纯净 JSON；构建后可直接用 `node dist/cli.js <子命令>`）。完整选项以 `<子命令> --help` 为准。

1. **确定分支与输出路径**：
   - 新运行必须指定新的 `--output <new-directory>`（省略时保存在 `.scratch/market-screener/runs/`），不覆盖既有归档。
   - CN 与 US 混合请求（`--markets CN,US`）时分别执行和保存，不混加两市场基数。
2. **调用 CLI 执行或查阅**（不在 CLI 之外重算财务公式，不手写脚本绕过 CLI 解析大归档，普通运行不开发新解析器或突破采集预算追补缺数）：
   - **CN 全市场联网采集**：`npm run -s dev -- run --output <dir>`（默认 `CN`、`--strategy all`；`--no-pdf` 关闭 PDF 兜底；`--cache-from <old/input.json>` 复用年报三表并刷新指标／行情／股本）。
   - **CN 离线重算／冻结身份采集**：已有证据用 `--input <evidence.json>`；冻结身份清单用 `--collect-from <identity.json>`。
   - **查阅候选**：默认用 `npm run -s dev -- candidates <dir> --displayed --compact`（直接返回容量内主／备选及收盘价、价格日期、财务方法、PB、排序与近期财务信号）；查看全量（含容量外）去掉 `--displayed`；单看独立备选加 `--backups`；单看全部金融破净加 `--financial-leads`。
   - **个股归因**：`npm run -s dev -- explain <ticker> --from-run <dir>`（仅输出该标的相关来源与诊断，不重采）。
   - **过滤与来源诊断**：默认用 `npm run -s dev -- filter-breakdown --from-run <dir> --summary`（聚合视图，避免全市场逐票明细撑爆上下文）；需要保存完整明细时加 `--report <path>` 落盘。
   - **比较与离线重放**：`npm run -s dev -- compare <left> <right>`、`npm run -s dev -- replay <dir>`（均不联网重采）。
   - **US 模板与 `landmine`**：按 [美股模板与观察价](references/us-and-landmine.md) 执行。
3. **核对退出码与运行边界**：

| 退出码 / 状态 | 含义 | 处置要求 |
| --- | --- | --- |
| `0` + `complete` | 声明身份已处理完毕（允许个股缺数） | 正常汇报；单公司 `complete` 不等于财务证据齐全 |
| `2` + `partial` | 身份清单缺页／时效不完整或全局预算到限 | **不得**称为完整全市场筛选；明示覆盖缺口与原因，未经用户确认不擅自切换冻结清单或重跑 |
| `130` | 外部中断（SIGINT/SIGTERM），按 `partial` 落盘 | 汇报已完成范围与归档路径，不继续下游步骤 |
| `1` | 参数非法、归档哈希损坏、政策校验失败或重放不一致 | 直接报告原始错误并停止，不推演或补造结果 |
| 严格低价候选为 `0` | 主研究通过但 `undervalued` 为空 | 如实报告 `0` 家严格低价，正常呈现 `normal`/`expensive` 主候选与独立折价备选，不临时放宽门槛 |

4. **按口径交付中文汇报并完成复核**：默认全中文（用户指定其他语言时整体切换），直接使用 CLI 输出与归档 provenance 成文。

## CN 筛选标准汇报骨架

1. **核心结论**：一句话交代严格低价命中、主研究与折价备选分布，明示为量化研究入口而非已核定内在价值或买入建议。
2. **范围与状态**：身份基数与来源日期、采集截止时点、价格日期、`complete`/`partial` 状态、重放核验与采集失败摘要。
3. **完整资格与展示容量**：列明主研究、严格低价、独立折价备选的完整数 vs 展示数及各策略命中数（注明容量外不取消资格）。
4. **主研究名单表（CLI 顺序）**：默认展示容量内（最多前 30 家），列公司、代码、收盘价、价格档、保守盈利收益率、近期关键同比变化；同时明示完整数量与查看全量归档路径（用户要求看全量或总数未超上限时展开全部行）。
5. **独立折价备选表（CLI 顺序）**：默认展示容量内（最多前 30 家），区分策略（NCAV / 金融破净 / 七年盈利修复）、展示对应折价信号与 PB（适用时），明示口径差异与金融待核验专门风险；同上注明完整数与查看全量路径。
6. **重要限制与归档路径**：分列可靠失败、主要未知原因、未支持方法、近期承压提示，以及归档文件路径。

**交付前复核清单**（出稿前逐项核对）：
- [ ] 已写明范围、采集截止时点、价格日期、`complete`/`partial` 状态与归档路径；
- [ ] 完整资格数与默认展示数分开列明，未把不同基数、不同市场或不同口径的终态计数混加；
- [ ] 可靠失败（`fail`）、缺失／冲突证据（`unknown`）、未支持方法与未执行（`not_evaluated`）分别表述；
- [ ] 研究资格与价格档分开说明，明确为量化研究信号而非内在价值结论或买入建议；金融破净注明专门风险待核验，非金融七年修复与金融年度口径明确区分；
- [ ] 对比两次运行时分别说明规则、数据观察、行情、来源失败与容量变化，不把候选增多等同于质量提升；未自动启动定性审计。

## 维护说明

本文件负责 Agent 执行流与交付边界；`references/` 按分支承载解读口径；[CONTEXT.md](CONTEXT.md) 仅存领域词汇；[README.md](README.md) 面向人类读者与源码维护；可执行参数以 `cli/src/policy/` 为唯一事实来源。
