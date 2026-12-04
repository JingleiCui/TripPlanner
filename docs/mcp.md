# 通用版如何使用 MCP / MCP setup for the general edition

[English](#english)

## 配置和调用分别在哪里

Trip Planner 的 `SKILL.md` 负责规划流程，[工具规则](../skills/trip-planner/references/tools.md) 负责说明什么时候查、需要哪些输入、如何判断结果可用。**连接服务器和授权由宿主助手及用户完成。** MCP 是宿主获取工具的一种方式，宿主内置搜索和已有连接器也可提供工具。单独安装 Skill 已经可以读资料和做离线规划。 [MCP 架构](https://modelcontextprotocol.io/docs/learn/architecture)

1. **选能力。** 优先选可返回公共交通路线、步行距离或天气预报的只读工具。查看服务商提供的 MCP 地址、支持地区和鉴权方式。
2. **在实际使用的宿主里连接。** 在 Codex 或 Claude Code 的 MCP 设置里添加该服务，并按提供方要求登录。CLI 可用 `codex mcp list` 或 `claude mcp list` 检查配置。列表出现服务只证明配置可见，接下来还要检查本轮能否调用所需工具。 [Codex 配置示例](https://developers.openai.com/learn/docs-mcp) · [Claude Code MCP 文档](https://code.claude.com/docs/en/mcp)
3. **做一次小查询。** 例如要求「只用已连接的地图工具，从杭州东站到西湖断桥附近走公交。列出换乘和步行段，注明查询时间」。确认助手实际取得工具结果。查天气时给出地点和具体日期，检查预报是否覆盖。
4. **用于规划。** 只把公开地点、日期、交通方式和必要条件给外部工具。回执里有查到的路线、预报或库存才引用。授权失效、工具无结果、超出预报期时标明待核实，继续用已知资料规划。

本仓库未绑定地图或天气服务商，也未附带密钥。地图和天气的实际连接器仍待端到端验证。[已有验证记录](../evals/verification.md)

## English

The assistant configures and authorizes MCP servers. Trip Planner’s [tool rules](../skills/trip-planner/references/tools.md) describe when to query, what to supply, and which returned facts can affect the plan. Built-in search and authorized connectors can also provide tools. Offline planning works without an MCP server. [MCP architecture](https://modelcontextprotocol.io/docs/learn/architecture)

1. Choose a read-only maps or weather service and obtain its supported endpoint and authentication instructions.
2. Add and authorize it in the assistant you actually use. Inspect configured servers with `codex mcp list` or `claude mcp list`. Confirm the required tool is exposed in the current session. [Codex example](https://developers.openai.com/learn/docs-mcp) · [Claude Code MCP documentation](https://code.claude.com/docs/en/mcp)
3. Try one public lookup. For transit, use two public landmarks and ask for transfers, walking legs, and the lookup time. For weather, supply a location and a date and confirm that the forecast covers it.
4. Use verified results in the itinerary. Share public places, dates, and query constraints with external tools. If access fails or a result does not cover the trip dates, flag the affected facts for verification and keep the rest of the draft.

This repository does not bundle a provider or credentials. End-to-end testing with live maps and weather connectors is pending. [Verification notes](../evals/verification.md)
