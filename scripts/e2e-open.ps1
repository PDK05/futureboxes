# E2E F8 (Mở hộp): cần hộp đã tới giờ mở nên phải đẩy giờ emulator lên 8 ngày giữa hai nửa kịch bản.
# Giờ LUÔN được khôi phục (khối finally): đặt lại theo giờ máy chủ và bật lại tự động cập nhật giờ.
# Không thêm mã gỡ lỗi nào vào ứng dụng. Dùng: npm run test:e2e:open
$tmp = 'D:\FutureBoxes\.tmp-maestro'
New-Item -ItemType Directory -Force $tmp | Out-Null
$env:TEMP = $tmp
$env:TMP = $tmp
$env:JAVA_TOOL_OPTIONS = "-Dfile.encoding=UTF-8 -Djava.io.tmpdir=$tmp"
$env:PATH = "$env:PATH;$env:USERPROFILE\.maestro\bin;D:\Android\Sdk\platform-tools"

function Set-EmulatorTime([long]$ms) {
  adb shell settings put global auto_time 0 | Out-Null
  adb shell cmd alarm set-time $ms | Out-Null
}

$code = 1
try {
  maestro test .maestro/subflows/open-prepare.yaml
  if ($LASTEXITCODE -ne 0) { throw "Bước chuẩn bị lỗi (mã $LASTEXITCODE)" }
  $future = [DateTimeOffset]::UtcNow.AddDays(8).ToUnixTimeMilliseconds()
  Set-EmulatorTime $future
  maestro test .maestro/open-capsule.yaml
  $code = $LASTEXITCODE
} finally {
  # Khôi phục giờ thật dù flow lỗi hay bị ngắt.
  adb shell cmd alarm set-time ([DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds()) | Out-Null
  adb shell settings put global auto_time 1 | Out-Null
  Get-ChildItem $tmp -Filter 'tmp*.apk' -Force -ErrorAction SilentlyContinue | Remove-Item -Force -ErrorAction SilentlyContinue
}
exit $code
