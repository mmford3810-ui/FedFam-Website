# Run locally. This rotates only the FedFam website password and signs out existing staff sessions.
$ErrorActionPreference = "Stop"
$firstSecret = Read-Host "New FedFam order-dashboard password (at least 16 characters)" -AsSecureString
$secondSecret = Read-Host "Confirm the new password" -AsSecureString
$firstPointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($firstSecret)
$secondPointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secondSecret)
$previousOutputEncoding = $OutputEncoding
try {
  if (-not [String]::Equals([Runtime.InteropServices.Marshal]::PtrToStringBSTR($firstPointer), [Runtime.InteropServices.Marshal]::PtrToStringBSTR($secondPointer), [StringComparison]::Ordinal)) { throw "Passwords do not match. Nothing was changed." }
  $OutputEncoding = [Text.UTF8Encoding]::new($false)
  [Runtime.InteropServices.Marshal]::PtrToStringBSTR($firstPointer) | node "$PSScriptRoot/rotate-admin-password.mjs"
  if ($LASTEXITCODE -ne 0) { throw "Review the password-rotation result above." }
} finally {
  $OutputEncoding = $previousOutputEncoding
  [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($firstPointer)
  [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($secondPointer)
  $firstSecret.Dispose()
  $secondSecret.Dispose()
}
