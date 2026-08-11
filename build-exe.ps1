# Compile le serveur Express en exécutable Windows autonome (Node SEA).
# Résultat : server/dist/tracking-server.exe (aucun Node requis sur le PC cible).
$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot

# 1. Bundle tout le JS en un seul fichier CommonJS
#    (les deps optionnelles du driver mongodb sont externes : jamais chargées en pratique)
npx esbuild index.js --bundle --platform=node --format=cjs --outfile=dist/server.cjs `
  --external:kerberos --external:@mongodb-js/zstd --external:@aws-sdk/credential-providers `
  --external:mongodb-client-encryption --external:snappy --external:socks `
  --external:gcp-metadata --external:aws4
if ($LASTEXITCODE -ne 0) { throw "esbuild a échoué" }

# 2. Génère le blob SEA
node --experimental-sea-config sea-config.json
if ($LASTEXITCODE -ne 0) { throw "génération du blob SEA échouée" }

# 3. Copie node.exe et injecte le blob
Copy-Item (Get-Command node).Source dist/tracking-server.exe -Force
npx postject dist/tracking-server.exe NODE_SEA_BLOB dist/sea-prep.blob --sentinel-fuse NODE_SEA_FUSE_fce680ab2cc467b6e072b8b5df1996b2
if ($LASTEXITCODE -ne 0) { throw "postject a échoué" }

Write-Host "OK -> $PSScriptRoot\dist\tracking-server.exe"
