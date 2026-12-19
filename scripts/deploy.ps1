param([switch]$Temporary)
$ErrorActionPreference = "Stop"
npm run build
if (-not (Test-Path ".git")) { git init; git branch -M main }
$remote = "https://github.com/madhukarri444-hub/loadshare.git"
if ((git remote) -contains "origin") { git remote set-url origin $remote } else { git remote add origin $remote }
git add .
git commit -m "feat: loadshare SHORE 5th edition" --allow-empty
git push -u origin main
if ($Temporary) { npx vercel deploy --temporary --prod } else { npx vercel --prod --force }
