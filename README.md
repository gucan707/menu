# 熊家小馆

给朋友和家人来家里吃饭时用的点菜网页。主人分享一顿饭的邀请链接，客人用手机选菜，主人根据大家的偏好定份量、列采购清单。也可以用电脑维护菜谱。

<table><tr><td width="50%"><img src="docs/mobile.png" alt="手机点菜菜单"></td><td width="50%"><img src="docs/options.png" alt="选择口味和忌口"></td></tr></table>

[电脑端预览](docs/desktop.png) · MIT · React + TypeScript + FastAPI + SQLite

## 先在本机体验

需要 Node.js 22 和 Python 3.11 或 3.12。以下命令适用于 macOS 和 Linux。

```sh
npm ci
npm run build
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -U pip
python -m pip install -r requirements.txt
MENU_DEMO=1 python -m uvicorn server:app --host 127.0.0.1 --port 8787 --no-access-log
```

打开 [点菜页](http://127.0.0.1:8787/) 和 [厨房管理](http://127.0.0.1:8787/admin)。本机演示模式带示例饭局和 12 道卡通菜品，点「进入厨房」免密体验。**演示模式仅用于本机，请勿通过端口转发、隧道或反向代理公开它。**

1. 从菜单选择麻婆豆腐，设置辣度和忌口，提交给厨师。昵称和留言都选填。
2. 在「大家想吃」查看汇总。每份点菜单对每道菜最多计一次，没有访客账号，人数为点单次数估计。昵称、留言和个人口味不在汇总中显示。
3. 在厨房查看点菜记录。点「确定菜单」决定实际份数，生成采购清单。加量、忌口、配菜等文字偏好需要厨师手动考虑。已勾选的采购状态会保存，重新生成会重置勾选。
4. 在「菜品」自定义选项。支持必填或选填、单选、多选、自由输入。食材可留空，缺数量时按适量列出。兼容的克与千克、毫升与升会合并。
5. 新建饭局，用「复制邀请链接」分享。正式模式中根页面仅展示菜谱，只有持邀请链接的客人能为该饭局点菜。饭局时间按照主人输入的当地时间展示，主人手动控制截止。演示地址 `127.0.0.1` 只在运行服务的设备上可用。

## 数据放在哪里

| 内容 | 位置 |
|---|---|
| 饭局、订单和点菜时的菜名与选项快照、菜谱、最终菜单、采购清单、发信队列 | `MENU_DATA/menu.db`，默认演示用 `data/demo`，正式用 `data/live` |
| 购物袋和「我的订单」回执 | 浏览器 localStorage，最近 80 份回执。清除本地记录不会取消服务器订单 |
| 菜品图片 | 默认 `MENU_DATA/pictures`，可配置 TOS。示例插画由 `src/Art.tsx` 绘制 |
| 数据导出 | 管理员「导出数据」返回 JSON，包含订单和备注，排除登录会话、邀请口令、预签名链接和图片正文 |

导出文件含私人内容，请单独妥善保存。完整备份还需要 SQLite 一致性快照和图片。不要把数据库、备份、个人配置或密钥提交到仓库。

## 正式运行

不设置 `MENU_DEMO`。在服务进程的环境或密钥管理器中提供变量，项目不会自动加载 .env。为单个数据目录启动一个 Uvicorn worker，保持前后端同源。生产环境使用独立账号和 HTTPS 反向代理，禁用默认访问日志或隐藏邀请链接和查询参数。

| 变量 | 用途 |
|---|---|
| `MENU_PASSWORD` | 必填，独立的随机强密码，至少 12 个字符 |
| `MENU_ORIGIN` | 必填，外部完整来源，例如 `https://menu.example.com` |
| `MENU_DATA` | 推荐设为发布目录之外的绝对路径，应用账号独占 |
| `SMTP_HOST`、`SMTP_USER`、`SMTP_PASSWORD`、`MAIL_TO` | 全部配置后发邮件通知，收件人固定。可选 `MAIL_FROM`、`SMTP_PORT`，使用隐式 TLS，默认 465 |
| `TOS_BUCKET`、`TOS_REGION`、`TOS_ENDPOINT` | 启用 TOS，外网 Endpoint 只写主机名 |
| `TOS_ACCESS_KEY`、`TOS_SECRET_KEY` | 仅后端使用；采用临时凭证时同时设置 `TOS_SESSION_TOKEN`，在过期前轮换并重启服务 |

```sh
.venv/bin/python -m uvicorn server:app --host 127.0.0.1 --port 8787 --no-access-log
```

- 正式环境从空饭局列表开始，仍有示例菜品，可在后台编辑或删除。请勿共用演示与正式数据目录。关闭演示后，首次分享前先创建饭局。
- 生产登录会话有效 24 小时。若只允许 VPN 管理，在反向代理同时限制 `/admin`、`/api/admin/`、`/api/session`、`/api/login`，保持后端仅监听回环地址。应用本身不识别 VPN。按实际部署设置可信代理、请求频率和大小限制，图片接口需允许 5 MiB。
- 邀请链接是持有即可使用的凭证，避免记录请求路径。菜单和菜品图片视为可公开内容，私人笔记只放在厨师备注中。下单后服务器先存订单，配置了邮件才会异步发送，失败最多尝试 5 次。未配置邮件时仍可在后台看订单。
- 上传照片时浏览器压缩到最长边 1200 像素，要求能编码 WebP。配置 TOS 后，网页按短期签名 POST 到 `apps/menu/incoming/`，服务端核对元数据并按源 ETag 复制到 `apps/menu/dishes/`。授权专用身份仅能读写这两个前缀。在桶 CORS 中允许菜单页面的精确 Origin 和 POST。为临时前缀设置生命周期清理。删除菜品不会自动删图。
- 本项目没有对接支付或访客账号系统。清除本机浏览数据后无法从服务端找回个人订单历史。

## 开发和检查

前端热更新可在上述后端运行时另开终端执行 `npm run dev`。Vite 将 `/api` 和 `/pictures` 转发到本机 8787 端口。服务端和前端的选项结构分别在 `server.py` 和 `src/shared.tsx`。

```sh
source .venv/bin/activate
python -m unittest discover -s tests -v
npm run build
```

自动测试用独立临时数据库和模拟邮件，不需要真实账号。
