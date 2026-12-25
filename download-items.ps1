# Descarga los 58 sprites de Ã­tems MLBB (Fandom) a mlbb-counter/assets/items/<id>.png
# Uso: clic derecho > "Ejecutar con PowerShell" o:
#   powershell -ExecutionPolicy Bypass -File .\download-items.ps1
# Nota: Fandom puede devolver 403 sin headers de navegador; este script los incluye.

$ErrorActionPreference = 'Stop'
$BaseDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$OutDir = Join-Path $BaseDir 'assets\items'
New-Item -ItemType Directory -Force -Path $OutDir | Out-Null

$Headers = @{
  'User-Agent' = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'
  'Referer'    = 'https://mobile-legends.fandom.com/wiki/Equipment'
  'Accept'     = 'image/avif,image/webp,image/apng,image/*,*/*;q=0.8'
}

$Items = @(

  @{ Id = 'antique-cuirass'; Name = 'Antique Cuirass'; Url = 'https://static.wikia.nocookie.net/mobile-legends/images/4/40/Antique_Cuirass.png/revision/latest?cb=20240728122516' }
  @{ Id = 'athenas-shield'; Name = 'Athena''s Shield'; Url = 'https://static.wikia.nocookie.net/mobile-legends/images/2/21/Valkyrie%27s_Shield.png/revision/latest?cb=20240728122125' }
  @{ Id = 'blade-armor'; Name = 'Blade Armor'; Url = 'https://static.wikia.nocookie.net/mobile-legends/images/d/d9/Blade_Armor.png/revision/latest?cb=20240728123118' }
  @{ Id = 'brute-force-breastplate'; Name = 'Brute Force Breastplate'; Url = 'https://static.wikia.nocookie.net/mobile-legends/images/f/f6/Brute_Force_Breastplate.png/revision/latest?cb=20240728121246' }
  @{ Id = 'chastise-pauldron'; Name = 'Chastise Pauldron'; Url = 'https://static.wikia.nocookie.net/mobile-legends/images/2/2f/Chastise_Pauldron.png/revision/latest?cb=20251224045812' }
  @{ Id = 'cursed-helmet'; Name = 'Cursed Helmet'; Url = 'https://static.wikia.nocookie.net/mobile-legends/images/8/80/Cursed_Helmet.png/revision/latest?cb=20240728122832' }
  @{ Id = 'dominance-ice'; Name = 'Dominance Ice'; Url = 'https://static.wikia.nocookie.net/mobile-legends/images/e/e3/Dominance_Ice.png/revision/latest?cb=20240728122016' }
  @{ Id = 'fleeting-time'; Name = 'Fleeting Time'; Url = 'https://static.wikia.nocookie.net/mobile-legends/images/7/71/Fleeting_Time.png/revision/latest?cb=20240706155949' }
  @{ Id = 'guardian-helmet'; Name = 'Guardian Helmet'; Url = 'https://static.wikia.nocookie.net/mobile-legends/images/a/a3/Guardian_Helmet.png/revision/latest?cb=20240728122738' }
  @{ Id = 'immortality'; Name = 'Immortality'; Url = 'https://static.wikia.nocookie.net/mobile-legends/images/8/84/Immortality.png/revision/latest?cb=20240728121655' }
  @{ Id = 'oracle'; Name = 'Oracle'; Url = 'https://static.wikia.nocookie.net/mobile-legends/images/1/17/Oracle.png/revision/latest?cb=20240728122545' }
  @{ Id = 'queens-wings'; Name = 'Queen''s Wings'; Url = 'https://static.wikia.nocookie.net/mobile-legends/images/f/f4/Queen%27s_Wings.png/revision/latest?cb=20240728123011' }
  @{ Id = 'radiant-armor'; Name = 'Radiant Armor'; Url = 'https://static.wikia.nocookie.net/mobile-legends/images/d/d8/Radiant_Armor.png/revision/latest?cb=20240110073249' }
  @{ Id = 'thunder-belt'; Name = 'Thunder Belt'; Url = 'https://static.wikia.nocookie.net/mobile-legends/images/d/dd/Thunder_Belt.png/revision/latest?cb=20240303143710' }
  @{ Id = 'warrior-boots'; Name = 'Warrior Boots'; Url = 'https://static.wikia.nocookie.net/mobile-legends/images/4/4b/Warrior_Boots.png/revision/latest?cb=20210627055015' }
  @{ Id = 'tough-boots'; Name = 'Tough Boots'; Url = 'https://static.wikia.nocookie.net/mobile-legends/images/8/89/Tough_Boots.png/revision/latest?cb=20240110072337' }
  @{ Id = 'magic-boots'; Name = 'Magic Boots'; Url = 'https://static.wikia.nocookie.net/mobile-legends/images/5/5a/Magic_Shoes.png/revision/latest?cb=20240110072432' }
  @{ Id = 'arcane-boots'; Name = 'Arcane Boots'; Url = 'https://static.wikia.nocookie.net/mobile-legends/images/1/15/Arcane_Boots.png/revision/latest?cb=20240110072249' }
  @{ Id = 'rapid-boots'; Name = 'Rapid Boots'; Url = 'https://static.wikia.nocookie.net/mobile-legends/images/a/a4/Rapid_Boots.png/revision/latest?cb=20240110072315' }
  @{ Id = 'swift-boots'; Name = 'Swift Boots'; Url = 'https://static.wikia.nocookie.net/mobile-legends/images/0/07/Swift_Boots.png/revision/latest?cb=20210627055208' }
  @{ Id = 'demon-boots'; Name = 'Demon Boots'; Url = 'https://static.wikia.nocookie.net/mobile-legends/images/1/17/Demon_Shoes.png/revision/latest?cb=20240110072404' }
  @{ Id = 'conceal'; Name = 'Conceal'; Url = 'https://static.wikia.nocookie.net/mobile-legends/images/e/e0/Active_-_Conceal.png/revision/latest?cb=20210617144146' }
  @{ Id = 'encourage'; Name = 'Encourage'; Url = 'https://static.wikia.nocookie.net/mobile-legends/images/8/86/Passive_-_Encourage.png/revision/latest?cb=20210617144133' }
  @{ Id = 'favor'; Name = 'Favor'; Url = 'https://static.wikia.nocookie.net/mobile-legends/images/a/a0/Passive_-_Favor.png/revision/latest?cb=20210617144201' }
  @{ Id = 'dire-hit'; Name = 'Dire Hit'; Url = 'https://static.wikia.nocookie.net/mobile-legends/images/1/17/Passive_-_Dire_Hit.png/revision/latest?cb=20210617144227' }
  @{ Id = 'clock-of-destiny'; Name = 'Clock of Destiny'; Url = 'https://static.wikia.nocookie.net/mobile-legends/images/4/4a/Clock_of_Destiny.png/revision/latest?cb=20210627045114' }
  @{ Id = 'enchanted-talisman'; Name = 'Enchanted Talisman'; Url = 'https://static.wikia.nocookie.net/mobile-legends/images/2/21/Enchanted_Talisman.png/revision/latest?cb=20210627044432' }
  @{ Id = 'flask-of-the-oasis'; Name = 'Flask of the Oasis'; Url = 'https://static.wikia.nocookie.net/mobile-legends/images/c/c5/Flask_of_the_Oasis.png/revision/latest?cb=20240109135304' }
  @{ Id = 'glowing-wand'; Name = 'Glowing Wand'; Url = 'https://static.wikia.nocookie.net/mobile-legends/images/7/7a/Glowing_Wand.png/revision/latest?cb=20261222125005' }
  @{ Id = 'ice-queen-wand'; Name = 'Ice Queen Wand'; Url = 'https://static.wikia.nocookie.net/mobile-legends/images/d/da/Ice_Queen_Wand.png/revision/latest?cb=20210307060410' }
  @{ Id = 'winter-crown'; Name = 'Winter Crown'; Url = 'https://static.wikia.nocookie.net/mobile-legends/images/9/9d/Winter_Crown.png/revision/latest?cb=20240706160002' }
  @{ Id = 'demon-hunter-sword'; Name = 'Demon Hunter Sword'; Url = 'https://static.wikia.nocookie.net/mobile-legends/images/1/1a/Demon_Hunter_Sword.png/revision/latest?cb=20210731025511' }
  @{ Id = 'golden-staff'; Name = 'Golden Staff'; Url = 'https://static.wikia.nocookie.net/mobile-legends/images/8/80/Golden_Staff.png/revision/latest?cb=20210627031811' }
  @{ Id = 'corrosion-scythe'; Name = 'Corrosion Scythe'; Url = 'https://static.wikia.nocookie.net/mobile-legends/images/f/f3/Corrosion_Scythe.png/revision/latest?cb=20210627031037' }
  @{ Id = 'berserkers-fury'; Name = 'Berserker''s Fury'; Url = 'https://static.wikia.nocookie.net/mobile-legends/images/6/6c/Berserker%27s_Fury.png/revision/latest?cb=20240109135108' }
  @{ Id = 'haass-claws'; Name = 'Haas''s Claws'; Url = 'https://static.wikia.nocookie.net/mobile-legends/images/f/fd/Haas%27_Claws.png/revision/latest?cb=20240109133028' }
  @{ Id = 'windtalker'; Name = 'Windtalker'; Url = 'https://static.wikia.nocookie.net/mobile-legends/images/4/45/Windtalker.png/revision/latest?cb=20210616130246' }
  @{ Id = 'great-dragon-spear'; Name = 'Great Dragon Spear'; Url = 'https://static.wikia.nocookie.net/mobile-legends/images/d/d4/Great_Dragon_Spear.png/revision/latest?cb=20240109133223' }
  @{ Id = 'malefic-roar'; Name = 'Malefic Roar'; Url = 'https://static.wikia.nocookie.net/mobile-legends/images/1/12/Malefic_Roar.png/revision/latest?cb=20210616125818' }
  @{ Id = 'malefic-gun'; Name = 'Malefic Gun'; Url = 'https://static.wikia.nocookie.net/mobile-legends/images/7/72/Malefic_Gun.png/revision/latest?cb=20240706160025' }
  @{ Id = 'blade-of-the-heptaseas'; Name = 'Blade of the Heptaseas'; Url = 'https://static.wikia.nocookie.net/mobile-legends/images/e/ed/Blade_of_the_Heptaseas.png/revision/latest?cb=20210627031239' }
  @{ Id = 'hunter-strike'; Name = 'Hunter Strike'; Url = 'https://static.wikia.nocookie.net/mobile-legends/images/b/b9/Hunter_Strike.png/revision/latest?cb=20210731111742' }
  @{ Id = 'blade-of-despair'; Name = 'Blade of Despair'; Url = 'https://static.wikia.nocookie.net/mobile-legends/images/d/d5/Blade_of_Despair.png/revision/latest?cb=20210627031620' }
  @{ Id = 'endless-battle'; Name = 'Endless Battle'; Url = 'https://static.wikia.nocookie.net/mobile-legends/images/2/2b/Endless_Battle.png/revision/latest?cb=20240109134914' }
  @{ Id = 'sky-piercer'; Name = 'Sky Piercer'; Url = 'https://static.wikia.nocookie.net/mobile-legends/images/4/4f/Sky_Piercer.png/revision/latest?cb=20240731072745' }
  @{ Id = 'war-axe'; Name = 'War Axe'; Url = 'https://static.wikia.nocookie.net/mobile-legends/images/7/70/War_Axe.png/revision/latest?cb=20260813140811' }
  @{ Id = 'sea-halberd'; Name = 'Sea Halberd'; Url = 'https://static.wikia.nocookie.net/mobile-legends/images/8/83/Sea_Halberd.png/revision/latest?cb=20240109134257' }
  @{ Id = 'wind-of-nature'; Name = 'Wind of Nature'; Url = 'https://static.wikia.nocookie.net/mobile-legends/images/e/e3/Wind_of_Nature.png/revision/latest?cb=20240109132548' }
  @{ Id = 'rose-gold-meteor'; Name = 'Rose Gold Meteor'; Url = 'https://static.wikia.nocookie.net/mobile-legends/images/2/2b/Rose_Gold_Meteor.png/revision/latest?cb=20210627044010' }
  @{ Id = 'holy-crystal'; Name = 'Holy Crystal'; Url = 'https://static.wikia.nocookie.net/mobile-legends/images/6/64/Holy_Crystal.png/revision/latest?cb=20210731030840' }
  @{ Id = 'lightning-truncheon'; Name = 'Lightning Truncheon'; Url = 'https://static.wikia.nocookie.net/mobile-legends/images/e/ee/Lightning_Truncheon.png/revision/latest?cb=20210930074036' }
  @{ Id = 'wishing-lantern'; Name = 'Wishing Lantern'; Url = 'https://static.wikia.nocookie.net/mobile-legends/images/0/07/Wishing_Lantern.png/revision/latest?cb=20240706155956' }
  @{ Id = 'divine-glaive'; Name = 'Divine Glaive'; Url = 'https://static.wikia.nocookie.net/mobile-legends/images/9/9a/Divine_Glaive.png/revision/latest?cb=20210524101632' }
  @{ Id = 'genius-wand'; Name = 'Genius Wand'; Url = 'https://static.wikia.nocookie.net/mobile-legends/images/2/20/Genius_Wand.png/revision/latest?cb=20231008061208' }
  @{ Id = 'starlium-scythe'; Name = 'Starlium Scythe'; Url = 'https://static.wikia.nocookie.net/mobile-legends/images/2/26/Starlium_Scythe.png/revision/latest?cb=20240620140113' }
  @{ Id = 'concentrated-energy'; Name = 'Concentrated Energy'; Url = 'https://static.wikia.nocookie.net/mobile-legends/images/4/4e/Concentrated_Energy.png/revision/latest?cb=20210731031308' }
  @{ Id = 'feather-of-heaven'; Name = 'Feather of Heaven'; Url = 'https://static.wikia.nocookie.net/mobile-legends/images/e/ed/Feather_of_Heaven.png/revision/latest?cb=20240109140326' }
  @{ Id = 'blood-wings'; Name = 'Blood Wings'; Url = 'https://static.wikia.nocookie.net/mobile-legends/images/4/44/Blood_Wings.png/revision/latest?cb=20210305055304' }
)

$Ok = @()
$Fail = @()
$i = 0
foreach ($item in $Items) {
  $i++
  $dest = Join-Path $OutDir ($item.Id + '.png')
  Write-Host ("[{0}/{1}] {2}" -f $i, $Items.Count, $item.Id) -NoNewline
  try {
    Invoke-WebRequest -Uri $item.Url -OutFile $dest -Headers $Headers -MaximumRedirection 5 -TimeoutSec 30
    if ((Test-Path $dest) -and ((Get-Item $dest).Length -gt 200)) {
      $Ok += $item.Id
      Write-Host "  OK" -ForegroundColor Green
    } else {
      $Fail += $item.Id
      Write-Host "  FAIL (archivo pequeÃ±o)" -ForegroundColor Red
    }
  } catch {
    $Fail += $item.Id
    Write-Host ("  FAIL: " + $_.Exception.Message) -ForegroundColor Red
  }
}

Write-Host ""
Write-Host "==============================="
Write-Host ("Descargados OK: {0}/{1}" -f $Ok.Count, $Items.Count) -ForegroundColor Cyan
if ($Fail.Count -gt 0) {
  Write-Host ("Fallaron ({0}):" -f $Fail.Count) -ForegroundColor Yellow
  foreach ($f in $Fail) { Write-Host (" - " + $f) -ForegroundColor Yellow }
} else {
  Write-Host "Todos los Ã­tems se descargaron correctamente." -ForegroundColor Green
}
Write-Host "Carpeta destino: $OutDir"
