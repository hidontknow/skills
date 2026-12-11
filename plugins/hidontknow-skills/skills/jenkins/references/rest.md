# REST 查询

CLI 没有跨任务查看构建状态的命令，`console` 也不打印它解析到的构建号和时间。这些信息用 Jenkins 的 JSON API 读取，地址和认证用同一组环境变量。凭据从标准输入或请求头传入，不出现在命令行参数里；只读查询，不调用任何会改状态的接口。

下文 `$U` 指去掉结尾 `/` 的 `JENKINS_URL`。文件夹内的任务路径写成 `job/<文件夹>/job/<任务>`。

跨任务查询的 `tree` 嵌套了一层 `jobs`，顶层任务和第一层文件夹里的任务一次都能取到；文件夹更深时对 `job/<文件夹>/api/json?...` 再查一次。`lastFailedBuild` 只含结果为 FAILURE 的构建。用户说的失败还包括 UNSTABLE 或 ABORTED 时改用 `lastUnsuccessfulBuild`，它也会算上 NOT_BUILT（被跳过、没真正运行的构建），按 `result` 字段筛掉。`timestamp` 是 UTC 毫秒，报告时间时写明时区。

## bash

```bash
set +x
U="${JENKINS_URL%/}"
jget() { printf 'user = "%s:%s"\n' "$JENKINS_USER_ID" "$JENKINS_API_TOKEN" | curl -fsS -K - "$U/$1"; }

# 所有任务最近一次失败的构建号和时间
jget 'api/json?tree=jobs%5Bname,lastFailedBuild%5Bnumber,timestamp%5D,jobs%5Bname,lastFailedBuild%5Bnumber,timestamp%5D%5D%5D'

# 某次构建的构建号、结果、时间和耗时；构建号可写 lastFailedBuild 等永久链接
jget 'job/<任务>/lastFailedBuild/api/json?tree=number,result,timestamp,duration'

# 纯文本日志，不含 Pipeline 的 ha://// 编码注释
jget 'job/<任务>/<构建号>/consoleText' | tail -n 200
```

## PowerShell

```powershell
$U = $env:JENKINS_URL.TrimEnd('/')
$h = @{ Authorization = 'Basic ' + [Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes("$($env:JENKINS_USER_ID):$($env:JENKINS_API_TOKEN)")) }

$r = Invoke-RestMethod -Headers $h -Uri "$U/api/json?tree=jobs[name,lastFailedBuild[number,timestamp],jobs[name,lastFailedBuild[number,timestamp]]]"
@($r.jobs) + @($r.jobs.jobs) | Where-Object lastFailedBuild |
    Sort-Object { $_.lastFailedBuild.timestamp } -Descending |
    Select-Object -First 5 name, @{ n = 'number'; e = { $_.lastFailedBuild.number } }, @{ n = 'utc'; e = { [DateTimeOffset]::FromUnixTimeMilliseconds($_.lastFailedBuild.timestamp) } }

(Invoke-RestMethod -Headers $h -Uri "$U/job/<任务>/<构建号>/consoleText") -split "`n" | Select-Object -Last 200
```
