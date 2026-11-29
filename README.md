# skills-collection

本仓库收录一组 [Agent Skills](https://agentskills.io/) 格式的技能：每个技能是一个独立目录，内含 `SKILL.md`（YAML frontmatter + 使用说明），供各类兼容 Agent 按需加载。

## Skills


| Skill                   | 用途                                                                                                                                                                                                                 |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **[material-continuum](skills/material-continuum/README.md)** | 为活动介绍、产品说明、服务对照和观点文章制作图文排版。提供六组主题、六类版式，可导出独立 HTML 与 PNG；附有[交互式六页展示](showcase/material-continuum/index.html)。 |
| **code-simplify**       | 针对近期改动做复用、质量与效率审查，并直接落地修复；适用于「简化这次改动」「清理 diff」「检查复用与性能」等场景。实现思路参考 Claude Code 的 `/simplify` 类工作流，可参考外部实现 [simplify.ts](https://github.com/yasasbanukaofficial/claude-code/blob/main/src/skills/bundled/simplify.ts)。 |
| **code-research**       | 只读深度梳理代码库业务与实现，按模板产出中文研究报告到 `docs/research/`；适用于「研究某模块实现」「理解调用链」「交接前摸底」等，不负责顺手改业务代码。                                                                                                                               |
| **figma-design-review** | 对照 Figma 设计稿（或截图降级）走查实现与设计的一致性，关注布局、间距、字体颜色与设计 token / 组件复用；缺少设计稿或代码范围时不强行评审。**完整走查 Figma 节点时需在 Agent 环境中配置 Figma MCP**（以便通过 MCP 读取设计上下文）；仅有截图时仍可按 SKILL 中的降级流程做有限评审。                                              |
| **stock-analysis-audit** | 对个股和基金类产品做证据优先的投资审计。个股侧重商业模式、财务质量、护城河、条件式价格分层、机会成本和对抗分析；基金侧覆盖 ETF、指数基金、主动基金等，重点看基金结构、持仓暴露、费用、同类基金比较和组合角色。支持轻量审计与深度审计，兼容 Lite／Deep。`references/` 集中研究规则与报告要求，`chatbot.md` 提供可直接复制的提示词，使用说明和示例见技能 README。结论仅供研究辅助，非投资建议。 |
| **market-screener** | 面向 A 股和美股个股的确定性定量筛选。A 股使用年度财务证据、适用行业方法与独立折价策略，美股使用季度模板；输出可解释、可比较和可重放的研究候选。TypeScript CLI 可独立运行，无需 LLM；可按需搭配独立的 **stock-analysis-audit** 做定性研究。规则位于 `cli/src/policy/`，使用方式见 [README](skills/market-screener/README.md)。 |

### 组合工作流示例

- **[周期性股市观察与研究工作流](guides/investing-workflow.md)**：说明如何按财报季与市场回调节奏，将独立的 `market-screener`（全市场定量初筛）与 `stock-analysis-audit`（候选池全量轻量审计 → 优先标的深度审计 → 跨季度增量跟踪）串成低频观察闭环。

## 安装

使用 [skills CLI](https://github.com/vercel-labs/skills)。仓库：**[https://github.com/chenenpei/skills-collection](https://github.com/chenenpei/skills-collection)**

在目标项目目录下，**一次性安装全部技能**：

```bash
npx skills add https://github.com/chenenpei/skills-collection -y
```

**单独安装**（每条可独立复制执行）：

```bash
npx skills add https://github.com/chenenpei/skills-collection --skill code-simplify -y
```

```bash
npx skills add https://github.com/chenenpei/skills-collection --skill code-research -y
```

```bash
npx skills add https://github.com/chenenpei/skills-collection --skill figma-design-review -y
```

```bash
npx skills add https://github.com/chenenpei/skills-collection --skill stock-analysis-audit -y
```

```bash
npx skills add https://github.com/chenenpei/skills-collection --skill market-screener -y
```

已克隆本仓库时，在仓库根目录：**全部安装**：

```bash
npx skills add . -y
```

本地安装 Material Continuum：

```bash
npx skills add . --skill material-continuum -y
```

浏览器导出依赖及使用方法见 [Material Continuum README](skills/material-continuum/README.md)。

Material Continuum 的展示页属于仓库文档，不会随单独安装的 skill 一起安装。维护展示页时运行：

```bash
node showcase/material-continuum/build.mjs
node showcase/material-continuum/build.mjs --check
node --test showcase/material-continuum/showcase.test.mjs
```

**单独安装**：

```bash
npx skills add . --skill code-simplify -y
```

```bash
npx skills add . --skill code-research -y
```

```bash
npx skills add . --skill figma-design-review -y
```

```bash
npx skills add . --skill stock-analysis-audit -y
```

```bash
npx skills add . --skill market-screener -y
```

## License

[MIT](LICENSE)
