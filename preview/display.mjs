import { localSize } from './monitor-lookup.mjs';
import { execFile } from 'node:child_process';

// Only associate physical dimensions with the video mode when one monitor
// and one output mode can be identified. Ambiguous setups use saved profiles.
const displayQuery = `
$ErrorActionPreference = 'Stop'
$panels = @(Get-CimInstance -Namespace root/wmi -ClassName WmiMonitorBasicDisplayParams -ErrorAction SilentlyContinue | Where-Object Active)
if ($panels.Count -gt 1) { 'null'; exit }
$panel = $panels[0]
$connections = @(Get-CimInstance -Namespace root/wmi -ClassName WmiMonitorConnectionParams -ErrorAction SilentlyContinue | Where-Object Active)
if ($connections.Count -gt 1) { 'null'; exit }
$instance = if ($panel) { $panel.InstanceName } elseif ($connections.Count -eq 1) { $connections[0].InstanceName }
if (!$instance) { 'null'; exit }
$monitorId = $instance.Split([char]92)[1]
if (!$monitorId) { 'null'; exit }
$id = Get-CimInstance -Namespace root/wmi -ClassName WmiMonitorID -ErrorAction SilentlyContinue |
  Where-Object { $_.Active -and $_.InstanceName -eq $instance } | Select-Object -First 1
$model = if ($id) { -join ($id.UserFriendlyName | Where-Object { $_ -ne 0 } | ForEach-Object { [char]$_ }) }
$modes = @(Get-CimInstance -ClassName Win32_VideoController | Where-Object {
  $_.CurrentHorizontalResolution -gt 0 -and $_.CurrentVerticalResolution -gt 0
} | Select-Object CurrentHorizontalResolution,CurrentVerticalResolution -Unique)
$mode = if ($modes.Count -eq 1) { $modes[0] }
$widthMm = 10 * $panel.MaxHorizontalImageSize
$heightMm = 10 * $panel.MaxVerticalImageSize
$source = 'windows'
# Extract only the physical sizes in detailed timings, not serial descriptors.
$timings = @()
try {
  $reader = Get-CimInstance -Namespace root/wmi -ClassName WmiMonitorDescriptorMethods |
    Where-Object { $_.Active -and $_.InstanceName -eq $instance } | Select-Object -First 1
  $a = (Invoke-CimMethod -InputObject $reader -MethodName WmiGetMonitorRawEEdidV1Block -Arguments @{BlockId=[byte]0}).BlockContent
  if ($a.Count -eq 128 -and ($a[0..7] -join ',') -eq '0,255,255,255,255,255,255,0' -and (($a | Measure-Object -Sum).Sum % 256) -eq 0) {
    foreach ($i in 54,72,90,108) {
      if ($a[$i] -or $a[$i+1]) {
        $w = [int]$a[$i+12] + ([int]$a[$i+14] -band 240)*16
        $h = [int]$a[$i+13] + ([int]$a[$i+14] -band 15)*256
        if ($w -and $h) { $timings += ,@($w,$h) }
      }
    }
  }
} catch { }
if ($mode -and $widthMm -gt 0 -and $heightMm -gt 0) {
  $panelRatio = $widthMm / $heightMm
  $modeRatio = $mode.CurrentHorizontalResolution / $mode.CurrentVerticalResolution
  if ([Math]::Abs($modeRatio / $panelRatio - 1) -gt 0.07) {
    $widthMm = $null
    $heightMm = $null
  }
}
[pscustomobject]@{
  timings = $timings
  model = $model
  modelCode = $monitorId
  source = $source
  widthMm = $(if ($widthMm -gt 0) { $widthMm })
  heightMm = $(if ($heightMm -gt 0) { $heightMm })
  heightPx = $mode.CurrentVerticalResolution
  widthPx = $mode.CurrentHorizontalResolution
} | ConvertTo-Json -Depth 4 -Compress
`;

let pending;
let validUntil = 0;

export function readLocalDisplay() {
  if (process.platform !== 'win32') return Promise.resolve(null);
  if (pending && Date.now() < validUntil) return pending;
  validUntil = Date.now() + 15_000;
  pending = new Promise(resolve => {
    execFile('powershell.exe', ['-NoLogo', '-NoProfile', '-NonInteractive', '-Command', displayQuery],
      { windowsHide: true, timeout: 5000, maxBuffer: 8192 }, (error, stdout) => {
        if (error) return resolve(null);
        try {
          const data = JSON.parse(stdout.trim());
          if (data?.modelCode) {
            return resolve(localSize(data));
          }
        } catch { /* Use saved settings if Windows cannot identify a display. */ }
        resolve(null);
      });
  });
  return pending;
}

