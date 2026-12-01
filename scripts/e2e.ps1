# Chạy E2E Maestro với thư mục tạm đặt trên ổ D (Maestro giải nén ~214 MB APK vào TEMP mỗi lần chạy, dễ đầy ổ C).
# Dùng: npm run test:e2e [-- <tệp hoặc thư mục flow>]
param([string]$Target = '.maestro')

$tmp = 'D:\FutureBoxes\.tmp-maestro'
New-Item -ItemType Directory -Force $tmp | Out-Null
$env:TEMP = $tmp
$env:TMP = $tmp
$env:JAVA_TOOL_OPTIONS = "-Dfile.encoding=UTF-8 -Djava.io.tmpdir=$tmp"
$env:PATH = "$env:PATH;$env:USERPROFILE\.maestro\bin;D:\Android\Sdk\platform-tools"

try {
  maestro test $Target --exclude-tags=needs-clock
  $code = $LASTEXITCODE
} finally {
  Get-ChildItem $tmp -Filter 'tmp*.apk' -Force -ErrorAction SilentlyContinue | Remove-Item -Force -ErrorAction SilentlyContinue
}
exit $code
