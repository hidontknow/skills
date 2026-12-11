# PowerShell launcher for the Jenkins CLI. Mirrors scripts/jenkins (POSIX).
# No param() block on purpose: CLI flags such as -v or -f must reach jenkins-cli.jar
# untouched instead of being bound to PowerShell common parameters.

$ErrorActionPreference = 'Stop'

$jenkinsUrl = $env:JENKINS_URL
$jenkinsMode = if ($env:JENKINS_CLI_MODE) { $env:JENKINS_CLI_MODE } else { '-webSocket' }
$javaBin = if ($env:JENKINS_JAVA) { $env:JENKINS_JAVA } else { 'java' }

if (-not $jenkinsUrl) {
    [Console]::Error.WriteLine('error: JENKINS_URL is not set; set the target Jenkins URL first.')
    exit 78
}

$jar = if ($env:JENKINS_CLI_JAR) {
    $env:JENKINS_CLI_JAR
} elseif ($env:LOCALAPPDATA) {
    Join-Path $env:LOCALAPPDATA 'jenkins-skill\jenkins-cli.jar'
} else {
    Join-Path $HOME '.cache/jenkins-skill/jenkins-cli.jar'
}

if (-not (Test-Path -LiteralPath $jar) -or (Get-Item -LiteralPath $jar).Length -eq 0) {
    $jarUrl = if ($env:JENKINS_CLI_JAR_URL) { $env:JENKINS_CLI_JAR_URL } else { $jenkinsUrl.TrimEnd('/') + '/jnlpJars/jenkins-cli.jar' }
    New-Item -ItemType Directory -Force -Path (Split-Path -Parent $jar) | Out-Null
    $tmp = "$jar.download.$PID"
    [Console]::Error.WriteLine("jenkins-cli.jar not found; downloading from $jarUrl to $jar")
    try {
        $ProgressPreference = 'SilentlyContinue'
        Invoke-WebRequest -Uri $jarUrl -OutFile $tmp -UseBasicParsing
        $head = [byte[]]::new(2)
        $fs = [IO.File]::OpenRead($tmp)
        try { [void]$fs.Read($head, 0, 2) } finally { $fs.Dispose() }
        if ($head[0] -ne 0x50 -or $head[1] -ne 0x4B) {
            throw "$jarUrl did not return a JAR (check JENKINS_URL, proxy, or login page)"
        }
        Move-Item -Force -LiteralPath $tmp -Destination $jar
    } catch {
        Remove-Item -Force -LiteralPath $tmp -ErrorAction SilentlyContinue
        [Console]::Error.WriteLine("error: download failed: $($_.Exception.Message)")
        exit 69
    }
}

& $javaBin -jar $jar -s $jenkinsUrl $jenkinsMode @args
exit $LASTEXITCODE
