# 认证排障

启动器报 `JENKINS_URL is not set`，或 `jenkins who-am-i` 显示 anonymous 时，按下面顺序处理。

## 1. 代理进程是否继承了变量

用户在自己的终端里配置成功，不代表早已启动的代理进程已经继承。先在当前进程里检查 `JENKINS_URL`、`JENKINS_USER_ID`、`JENKINS_API_TOKEN` 是否存在，不要输出后两者的值。

## 2. 在当前进程里补入变量

### Linux / macOS

变量通常写在 `~/.bashrc`、`~/.zshrc` 或 `~/.profile` 里。当前 shell 没有时，重新 source 对应文件，或只在当前会话导出：

```bash
export JENKINS_URL='https://jenkins.example.com/'
export JENKINS_USER_ID='user'
# JENKINS_API_TOKEN 由用户自己在本机导出，不在聊天中传递。
```

代理进程若是从桌面环境而不是登录 shell 启动，可能读不到 `.bashrc`。这种情况请用户从已加载变量的终端重启代理。

### Windows

变量已保存为 Windows 用户环境变量时，可在当前 PowerShell 中只补入缺失的变量，再从该进程调用任一启动器：

```powershell
foreach ($name in @('JENKINS_URL', 'JENKINS_USER_ID', 'JENKINS_API_TOKEN')) {
    if (-not [Environment]::GetEnvironmentVariable($name, 'Process')) {
        $value = [Environment]::GetEnvironmentVariable($name, 'User')
        if ($value) { [Environment]::SetEnvironmentVariable($name, $value, 'Process') }
    }
}
Remove-Variable value -ErrorAction SilentlyContinue
```

## 3. 仍缺失时

请用户在本机配置或重启代理以继承环境；地址可以在聊天中确认，Token 不要让用户发到聊天中。

## 4. 身份正确但权限不足

报告具体缺少的权限（CLI 返回信息里通常会写明），不修改账号授权。
