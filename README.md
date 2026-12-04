# Trip Planner

把旅行照片、旧行程和当次偏好变成下一站推荐。适合独行、朋友同行和家庭出游。一次规划给出一个主推目的地、一个备选、主推方案的逐日安排、推荐依据和待核实事项。首版适合尚未选定目的地的旅行，资料读取全程只读。

## 安装与使用

整个 `skills/trip-planner/` 是唯一的 Skill 包。同一目录可交给支持 Agent Skills 的通用助手，也可作为绿联 Uliya 的提交目录。

- **Codex**。从仓库根目录运行 `mkdir -p ~/.agents/skills && test ! -e ~/.agents/skills/trip-planner && test ! -L ~/.agents/skills/trip-planner && cp -R skills/trip-planner ~/.agents/skills/`。已有同名 Skill 时先核对其来源，再决定如何更新。需要直接跟随本地仓库更新时，可用指向此目录的符号链接。安装后在对话里选择或提及 `$trip-planner`。
- **其他通用助手**。把整个目录放到宿主的技能目录中，再选择本人已授权的文件或云盘来源。可读取的文件类型取决于宿主工具。
- **绿联 Uliya**。用同一个 `skills/trip-planner/` 目录按官方流程提交。目标环境需支持工具包声明的公开专家委托，且用户需能访问指定相册或文档。 [绿联开发指南](https://hackathon.ugnas.com/skill-docs.php)

示例请求

> 用 Trip Planner 参考我指定的旧行程文档和旅行相册。我们从杭州出发，五月四天，带孩子和长者，坐公共交通，希望少走路。请推荐下一站，附每日安排和雨天备选。

本机和同步目录通过宿主的只读文件能力接入。在线云盘依赖已经连接并获授权的宿主工具。资料缺失时可补充相关内容，或确认用已有资料继续。实时价格、车程、开放时间和预约条件列为待核实。

## 开发与验收

将仓库根目录作为 PyCharm 项目打开。Skill 本身是 Markdown，无需安装 Python 依赖。先按 [验收用例](evals/acceptance-cases.md) 验证，再提交包内改动。评测素材都是合成数据，家庭图片绘制为不带定位元数据的湖景。A、B 两份复盘是同一输入的对照，每次只选一份。

安装 Uliya Skill Kit 后，从仓库根目录运行静态检查。

```sh
node "$HOME/.agents/skills/uliya-skill-kit/scripts/check-skill.mjs" skills/trip-planner
```

运行结果与验证范围见 [验证记录](evals/verification.md)。

## 来源和许可

家庭行程中的作息、休息、转场、室内备选和抵达及返程日减负思路参考 Ferrox Labs 的 [Murage Family Trip Planner](https://murage.ai/skills/family-trip-planner/SKILL.md)，上游标注 Apache-2.0。本项目重新编写中文流程，增加历史资料读取、目的地推荐、证据归并与多来源路由，并把家庭节奏扩展为按同行需求使用的规划规则。许可见 [Apache-2.0](LICENSE)。
