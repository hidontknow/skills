# 启动器与调用方式

技能目录指本文件上一级、`SKILL.md` 所在的目录。以下示例把它记为 `<技能目录>`。它在源码仓库中是 `plugins/hidontknow-skills/skills/jenkins`，以实际找到的 `SKILL.md` 所在目录为准。

## 运行要求

只需要 Java 17 或更高；`java` 不在 PATH 时用 `JENKINS_JAVA` 指定可执行文件路径。首次运行还要能访问目标 Jenkins，以下载 CLI JAR，见「CLI JAR」一节。

## 按平台和 shell 选择

| 平台 | Shell | 启动器 | 调用方式 |
| --- | --- | --- | --- |
| Linux / macOS | bash、zsh 等 | `scripts/jenkins` | `bash "<技能目录>/scripts/jenkins" ...` |
| Windows | Git Bash | `scripts/jenkins` | `bash "<技能目录>/scripts/jenkins" ...` |
| Windows | PowerShell | `scripts/jenkins.ps1` | `& "<技能目录>\scripts\jenkins.ps1" ...` |
| Windows | CMD | `scripts/jenkins.cmd` | `"<技能目录>\scripts\jenkins.cmd" ...` |

`scripts/jenkins` 由 Linux、macOS 和 Git Bash 共用，检测到 `cygpath` 时才转换 Windows 路径。

### bash（Linux、macOS、Git Bash）

```bash
jenkins_skill_dir="/path/to/jenkins"   # 换成实际技能目录，Git Bash 写成 /c/... 形式
jenkins() { bash "$jenkins_skill_dir/scripts/jenkins" "$@"; }
jenkins who-am-i
echo "exit=$?"
```

示例统一用 `bash` 调用，因为安装渠道复制文件时可能丢掉可执行位。macOS 自带的 bash 3.2 可以运行该脚本，zsh 同样用这个函数写法。

### Windows PowerShell

```powershell
$jenkinsSkill = 'C:\path\to\jenkins'   # 换成实际技能目录
$jenkinsCli = Join-Path $jenkinsSkill 'scripts\jenkins.ps1'
& $jenkinsCli who-am-i
& $jenkinsCli list-jobs
# 执行后通过 $LASTEXITCODE 检查 CLI 退出码。
# 不要把输出接到 Select-Object -First 之类会提前终止管道的命令后再读退出码，先存到变量。
```

PowerShell 启动器故意不声明 `param()`，这样 `-v`、`-f` 等 CLI 参数不会被 PowerShell 当成自己的通用参数截走。

### Windows CMD

```bat
"C:\path\to\jenkins\scripts\jenkins.cmd" who-am-i
```

在另一个 `.cmd` / `.bat` 脚本中调用时加 `call`，让控制流返回调用方，并检查 `%ERRORLEVEL%`。

参数引用按当前 shell 的规则：POSIX shell 和 PowerShell 单双引号都可以，CMD 只认双引号，单引号不具备分组作用。

## 环境变量

| 变量 | 作用 | 必填 | 未设置时 |
| --- | --- | --- | --- |
| `JENKINS_URL` | 目标 Jenkins 地址 | 是 | 启动器报错并以退出码 78 结束 |
| `JENKINS_USER_ID` | 认证用户 | 是 | 以匿名身份连接 |
| `JENKINS_API_TOKEN` | 认证 Token | 是 | 以匿名身份连接 |
| `JENKINS_CLI_MODE` | 连接模式 | 否 | `-webSocket` |
| `JENKINS_JAVA` | Java 可执行文件路径 | 否 | `java` |
| `JENKINS_CLI_JAR` | CLI JAR 路径；文件不存在时下载到这里 | 否 | 见下方「CLI JAR」的默认缓存位置 |
| `JENKINS_CLI_JAR_URL` | CLI JAR 下载地址 | 否 | `<JENKINS_URL>/jnlpJars/jenkins-cli.jar` |

经反向代理连接时，默认的 `-webSocket` 模式可能报来源校验错误，可设 `JENKINS_CLI_MODE=-http` 改用 HTTP 模式再试。

各平台设置方式见 [auth.md](auth.md)。

## CLI JAR

技能不附带 `jenkins-cli.jar`。启动器找不到 JAR 时，从目标 Jenkins 的 `/jnlpJars/jenkins-cli.jar` 下载，因此客户端版本总是与服务端一致。下载先写入临时文件，确认是 JAR 后才替换。

默认缓存位置（`JENKINS_CLI_JAR` 可覆盖）：

| 平台 | 位置 |
| --- | --- |
| Windows（PowerShell、CMD、Git Bash 共用） | `%LOCALAPPDATA%\jenkins-skill\jenkins-cli.jar` |
| Linux / macOS | `${XDG_CACHE_HOME:-~/.cache}/jenkins-skill/jenkins-cli.jar` |

缓存放在技能目录之外，插件更新或重装不会丢失。下载依赖：POSIX 用 `curl` 或 `wget`，PowerShell 用 `Invoke-WebRequest`，CMD 用 Windows 10 起自带的 `curl.exe`。

下载失败或下载到的不是 JAR 时，启动器以退出码 69 结束，按以下顺序排查：

1. `JENKINS_URL` 是否正确、当前网络能否访问；下载 `/jnlpJars/` 通常无需登录。
2. 反向代理或登录页是否拦截了 `/jnlpJars/`。必要时把 `JENKINS_CLI_JAR_URL` 指到可访问的入口。
3. 无法联网下载时，把已有的 `jenkins-cli.jar` 放到默认缓存位置，或用 `JENKINS_CLI_JAR` 指向它。

升级 Jenkins 后客户端与服务端版本差异过大可能报错。删除缓存文件即可，下次运行会重新下载。`java -jar <JAR> -version` 可查看缓存的版本。
