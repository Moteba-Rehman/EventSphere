# PowerShell script to generate self-signed SSL certificates for localhost development

$certDir = "certs"
if (-not (Test-Path $certDir)) {
    New-Item -ItemType Directory -Path $certDir
}

# Generate self-signed certificate
$cert = New-SelfSignedCertificate `
    -DnsName "localhost" `
    -CertStoreLocation "cert:\CurrentUser\My" `
    -KeyAlgorithm RSA `
    -KeyLength 2048 `
    -Provider "Microsoft RSA SChannel Cryptographic Provider" `
    -KeyExportPolicy Exportable `
    -KeyUsage DigitalSignature, KeyEncipherment `
    -Type SSLServerAuthentication

# Export certificate to PEM format
$certPath = "Cert:\CurrentUser\My\$($cert.Thumbprint)"
$pwd = ConvertTo-SecureString -String "temp" -Force -AsPlainText

# Export certificate
Export-Certificate -Cert $certPath -FilePath "$certDir\localhost.pem" -Type CERT

# Export private key (requires OpenSSL or similar tool)
# Note: Windows doesn't have native OpenSSL, so we'll use certutil
$pfxPath = "$certDir\localhost.pfx"
Export-PfxCertificate -Cert $certPath -FilePath $pfxPath -Password $pwd

Write-Host "Certificate generated. To extract the private key, you may need OpenSSL:"
Write-Host "openssl pkcs12 -in $pfxPath -nocerts -nodes -out $certDir\localhost-key.pem -passin pass:temp"
Write-Host ""
Write-Host "Alternatively, use the generate-cert.sh script with Git Bash or WSL"

