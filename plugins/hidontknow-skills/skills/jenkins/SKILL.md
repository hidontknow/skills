---
name: jenkins
description: 通过 Jenkins CLI 查询任务、构建状态和日志，排查构建失败，按授权触发构建或管理任务。当用户要操作 Jenkins、查构建结果或排查构建失败时使用。
---

# Jenkins CLI

## 调用

按当前 shell 选启动器，路径相对本 `SKILL.md` 所在目录解析：bash 和 Git Bash 用 `bash scripts/jenkins`，PowerShell 用 `scripts/jenkins.ps1`，CMD 用 `scripts/jenkins.cmd`。下文 `jenkins ...` 指所选启动器。各平台的完整写法、环境变量和 CLI JAR 缓存见 [references/launchers.md](references/launchers.md)。

启动器只依赖 Java 17 以上，地址和认证全部来自环境变量，原样返回 CLI 的退出码。首次运行会从目标 Jenkins 下载 `jenkins-cli.jar`，提示写到 stderr。启动器自己只用两个退出码：78 表示没有设置 `JENKINS_URL`；69 表示 CLI JAR 下载失败，按 launchers.md 的「CLI JAR」一节排查。其他非零退出码来自 CLI，原因看 stderr 的 `ERROR:` 行，例如任务不存在是 3，永久链接没有对应构建是 4。

## 认证与首次检查

`JENKINS_URL`、`JENKINS_USER_ID`、`JENKINS_API_TOKEN` 只检查是否已设置，后两者的值不输出。Token 只从环境变量继承，不写进命令、日志或回复；调用时保持命令跟踪关闭（bash 的 `set -x`、PowerShell 的 `Set-PSDebug -Trace`）。

先执行 `jenkins who-am-i`。显示 anonymous 时，先查代理进程是否继承了变量，再查凭据本身，步骤见 [references/auth.md](references/auth.md)。身份正确但权限不足时，报告缺少的具体权限，账号授权保持原样。

## 查询与排查

任务用真实名称，文件夹内的任务写完整路径。`jenkins help COMMAND` 给出服务端当前支持的选项。

```bash
jenkins list-jobs                                    # 只有名字；可加视图名或文件夹名
jenkins console 'folder/job' -n 100                  # 不写构建号时取 lastBuild
jenkins console 'folder/job' lastFailedBuild -n 200  # 构建号也可写 lastSuccessfulBuild 等永久链接
jenkins get-job 'folder/job'                         # 任务配置 XML
```

`console` 总是带 `-n`，不带时输出整份日志。它的退出码 0 只表示读到了日志，构建结果看末尾的 `Finished:` 行。Pipeline 任务的 CLI 日志里夹着大量 `ha:////` 编码注释。

CLI 查不到跨任务的构建状态，也不打印构建号和时间。"最近哪次构建失败""某次构建的构建号和时间"这类问题，以及需要干净日志时，用 [references/rest.md](references/rest.md) 里的只读 JSON API，一次请求覆盖所有任务，不要逐个任务读日志去猜。

日志和任务配置可能含业务敏感内容或凭据，只摘录与问题相关、已脱敏的片段。

## 触发构建

先确定任务、参数和目标环境：

```bash
jenkins help build
jenkins build 'folder/job' -p KEY=value -f -v
```

`-f` 跟随构建并以构建结果作为退出码，0 表示成功。中断 CLI 不会中断构建，此时退出码为 125；只有用户要求连同构建一起取消时才改用 `-s`。网络失败后先确认构建是否已入队或已启动，再决定是否重试，避免重复部署。

## 授权边界

修改或删除任务、取消构建、重启 Jenkins、执行 Groovy 都要在用户授权范围内进行；已有明确授权就直接执行。需要审批的变更先准备好准确目标和可审阅内容。磁盘监控刷新只在任务要求时执行，不用作连接检查。SSH 登录宿主机只用于任务确实需要的主机诊断，Jenkins 账号没有的权限仍按授权处理。

## 验证与报告

CLI 已连上、构建已入队、构建已完成、部署已验收是四个不同的结果，按实际达到的那一步报告，并附任务名、构建号和状态。验证过部署才报告部署成功。
