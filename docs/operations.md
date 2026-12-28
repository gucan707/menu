# 应用管理与恢复

## 图片

按 README 配置 TOS 后，通过桶策略只给匿名用户授予 `apps/menu/dishes/*` 的 `tos:GetObject`。禁止列举桶、写入或读取临时区。保留已有策略，避免打开整个桶的公共读。可参考[授权匿名用户](https://docs.volcengine.com/docs/torch-object-storage/authorizing-anonymous-users?lang=zh)。

- 访问地址默认为 `https://<桶名>.<TOS_ENDPOINT>/apps/menu/dishes/<文件名>.webp`。也可设置 `TOS_PUBLIC_BASE_URL=https://images.example.com`，域名需映射到桶根目录。仅使用没有路径的 HTTPS 来源。
- 图片名与对象不变即可一直使用，已有图片不需要重新上传。删除对象、收回权限、换域名都会影响旧链接。上线前在未登录窗口确认正式图片能读、临时图片不能读。
- 上传仍用 5 分钟签名，先写入私有的 `apps/menu/incoming/`，后端确认后复制到正式区。未配置 TOS 时仍读本地图片，备份仅含链接时无法靠相对路径找回丢失的本地图。

## 用 systemd 加载密钥

生产环境可把两对凭据分别交给 systemd 加密保管。每份明文是一个 JSON 对象，字段为 `access_key`、`secret_key`，使用临时凭据时另加 `session_token`。只通过可信管道交给 `systemd-creds encrypt`，凭据名称与下方一致。勿将明文放入仓库、启动参数或日志。

```ini
[Service]
LoadCredentialEncrypted=menu-tos-images:/etc/credstore.encrypted/menu-tos-images
LoadCredentialEncrypted=menu-tos-backups:/etc/credstore.encrypted/menu-tos-backups
LimitCORE=0
```

桶名、地域、Endpoint 和图片域名仍使用环境变量。服务从 `CREDENTIALS_DIRECTORY` 读取对应凭据，文件存在时整组优先，不混用环境里的令牌。未提供文件时兼容原有环境变量。更换凭据后重启菜单服务，先验证图片上传、备份和下载，再停用旧密钥。主机绑定的密文不能直接搬到新机器，迁移时为新主机重新发放密钥。

## 自动备份

1. 配置 `TOS_BACKUP_BUCKET`、`TOS_BACKUP_ACCESS_KEY`、`TOS_BACKUP_SECRET_KEY`。可另配 `TOS_BACKUP_SESSION_TOKEN`。备份身份只授予 `backups/menu/*` 的 `tos:GetObject`、`tos:PutObject`、`tos:AbortMultipartUpload`。图片身份仅能读写两个图片目录。两者都无需列举桶或删除对象。
2. `TOS_BACKUP_REGION`、`TOS_BACKUP_ENDPOINT` 默认取图片桶对应变量，未配置图片桶时需要单独填写。Endpoint 只写外网主机名。服务端和浏览器都应可访问。

### 图片和备份共用一个桶

将 `TOS_BACKUP_BUCKET` 显式设为与 `TOS_BUCKET` 相同的桶名，使用两个不同的 IAM 子用户和密钥。保留旧文件对外开放的路径，禁止全桶公开读。上线前从默认域名和自定义域名分别测试正式图片、临时图片和备份。匿名读取应依次返回 200、403、403。

共用桶时，每次备份先在新文件名下写入空对象，再通过 TOS 原始地址匿名读取。只有收到 403 和 `AccessDenied` 后才会写入真实数据。检查或备份失败时可能留下 0 字节占位文件，恢复时跳过。检查无法保护已存档的文件，后续修改策略或接入 CDN 时仍须确认备份目录不对外开放。
