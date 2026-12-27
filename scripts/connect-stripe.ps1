# Run locally from PowerShell; the API key is hidden and never written to disk.
$ErrorActionPreference = "Stop"
$secureStripeKey = Read-Host "Paste the live server API key for the FedFam Stripe account" -AsSecureString
$stripePointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secureStripeKey)
try {
  [Runtime.InteropServices.Marshal]::PtrToStringBSTR($stripePointer) | node "$PSScriptRoot/connect-stripe.mjs"
  if ($LASTEXITCODE -ne 0) { throw "Stripe setup did not finish. Review the message above." }
} finally {
  [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($stripePointer)
  $secureStripeKey.Dispose()
}
