---
name: iphone-reel
description: Piloter et VOIR un vrai téléphone depuis le Lenovo — ANDROID d'abord (la mère de Kevin, Mon Carnet : scrcpy + débogage à distance de Chrome), iPhone ensuite (Kevin et sa sœur : iphone-control, KATOPTRON). Outils gratuits choisis le 9.12.2026. À ouvrir dès qu'un test « sur téléphone réel » est demandé., installation, limites, sécurité. À ouvrir dès qu'un test « sur iPhone réel » est demandé, qu'un bug n'apparaît que sur iPhone, ou qu'on parle de contrôler un iPhone.
---

# iPhone réel — voir et toucher un vrai iPhone (Kevin 9.12.2026)

> « Il existe un dépôt GitHub qui donne accès aux appareils iPhone maintenant… installe tout, intègre comme il faut
> tout ce qu'il faut pour faciliter ton travail sur iPhone. »


## ⚠️ D'ABORD ANDROID (Kevin 9.12.2026 : « Ma mère est sur Android, ma sœur et moi sur iPhone »)
Mon Carnet (carnet.kd-mc.com) sert d'abord à sa mère → **le vrai appareil à tester en premier est Android (Chrome)**.
L'iPhone ne vient qu'ensuite (Kevin et sa sœur, les aidants). Déjà écrit le 8.12 dans NOTES_USER : ne plus l'oublier.

| Outil Android | Licence | Machine | Voir | Toucher | Sur le téléphone |
|---|---|---|---|---|---|
| **adb** (Android platform-tools, Google) | Apache-2.0 | Windows direct | captures (`adb exec-out screencap -p`) | `adb shell input tap x y` | Options pour les développeurs → Débogage USB (ou sans fil, Android 11+) |
| **scrcpy** (Genymobile) | Apache-2.0 | Windows direct | écran en direct sur le Lenovo | souris = doigt | rien de plus que adb |
| **Débogage à distance de Chrome** (`chrome://inspect` dans le Chrome du Lenovo) | gratuit | Windows | la page ouverte dans le Chrome du téléphone | outils de développement complets (console, erreurs JS, réseau) | Débogage USB |

Plus simple que l'iPhone : pas de compte Apple, pas de Mac, pas de signature. Le **débogage Chrome** donne les vraies erreurs
JavaScript du Carnet sur le téléphone, ce qu'aucun robot du cloud ne voit.

**Le téléphone de sa mère est le SIEN** : jamais sans l'accord de Kevin ET d'elle, téléphone posé à côté du Lenovo, session
courte, seulement Chrome sur `carnet.kd-mc.com`, rien d'autre ouvert, débogage USB coupé à la fin. Sans elle : un Android de
test de la maison, ou l'émulateur Android du Lenovo (Android Studio, gratuit) + la matrice Android des robots publics.

Mission type au pont (`pc-config`) : `winget install Genymobile.scrcpy` (contient adb) → brancher, accepter « Autoriser le
débogage » → `adb devices` → Chrome du Lenovo `chrome://inspect` → ouvrir carnet.kd-mc.com sur le téléphone → rapporter en
NOMBRES : modèle + version Android + version de Chrome, version du Carnet servie, erreurs console (n), jeux ouverts (n/n),
voix lue oui/non, débordements vus (n) ; captures gardées sur le Lenovo.

## iPhone — ce qui existe (lu le 9.12.2026, sources ouvertes)

| Outil | Licence | Machine | Voir l'écran | Toucher / taper | Ce qu'il faut sur l'iPhone |
|---|---|---|---|---|---|
| **iphone-control** (github.com/Derrors/iphone-control, Rust) | MIT | Linux ou macOS (sur le Lenovo : **WSL2 Ubuntu**) | oui, ~60 i/s | **oui** | **iOS 27 ou plus : rien** (contrôle natif). iOS 17-26 : WebDriverAgent signé avec un identifiant Apple gratuit (7 jours, re-signé tout seul) |
| **KATOPTRON** (github.com/AudioJones-Dev/katoptron-mcp, Node) | MIT | **Windows** directement | oui (go-ios, câble USB) | seulement avec WebDriverAgent signé (un Mac une fois) | Mode développeur + WDA pour toucher |

**Choix** : iphone-control dans WSL2 sur le Lenovo (voie principale : toucher sans compte Apple si l'iPhone est en iOS 27+) ;
KATOPTRON sous Windows en secours (captures seulement, sans rien installer sur l'iPhone). Les deux sont gratuits.
Écartés : services hébergés (l'écran de l'iPhone partirait chez un tiers), outils macOS seulement, dépôts archivés.

## Ce qui ne marche PAS depuis le cloud
Le conteneur cloud n'a ni USB ni iPhone. Tout passe par le Lenovo (mission au pont `pc-config`). Dans le cloud, on garde
l'émulation iPhone de Playwright (WebKit, 390×664) et les robots publics `*-plateformes.yml` : utiles, mais ce n'est pas l'iPhone.

## Installation sur le Lenovo (mission pc-config, une fois)
1. WSL2 Ubuntu (`wsl --install -d Ubuntu`) ; dans `.wslconfig` : `networkingMode=mirrored` (pour le Wi-Fi de l'iPhone).
2. Windows : `winget install usbipd` ; brancher l'iPhone (câble DATA), le déverrouiller, toucher « Faire confiance » (Kevin, code de l'iPhone).
   `usbipd list` → `usbipd bind --busid <id>` → `usbipd attach --wsl --busid <id>`.
3. Dans Ubuntu : `sudo apt install usbmuxd`, puis l'installeur signé du dépôt (télécharger `install.sh` de la dernière version,
   le LIRE, puis `sh install.sh` : il vérifie la signature Ed25519 et le SHA-256).
4. `iphone-control doctor` (chaque couche), puis `iphone-control wifi on` (ensuite plus besoin du câble).
5. Brancher à Claude Code du Lenovo : serveur MCP `iphone-control mcp` (stdio). La page de contrôle reste ‹employé› (jamais ouverte au réseau).
6. Secours Windows : Apple Devices (Microsoft Store) → `go install github.com/danielpaulus/go-ios@latest` → `ios list` →
   KATOPTRON `node dist/cli/main.js doctor` puis `shot --backend ios-usb --out shot.png`.

## Règles de sécurité (non négociables)
- **L'iPhone de Kevin seulement**, avec son accord pour chaque séance. Jamais le téléphone d'un autre (ni celui de sa mère) sans qu'elle-même dise oui.
- Usage : ouvrir Safari sur `*.kd-mc.com`, regarder, toucher les boutons de NOS apps. Jamais Messages, Mail, Photos, Réglages, banque,
  achats, ni aucune autre app : pas d'envoi, pas de suppression, pas de paiement depuis l'iPhone.
- Code de l'iPhone, Face ID, « Faire confiance » : Kevin seul.
- Arrêt d'urgence : iphone-control « pause / take over » ; KATOPTRON : fichier `.katoptron/PAUSED`. Débrancher le câble / couper le Wi-Fi suffit aussi.
- Captures : gardées sur le Lenovo, jamais dans le dépôt ni le pont (des NOMBRES et des verdicts seulement au pont).

## Utilisation type (pour une branche cloud)
Mission au pont à `pc-config` : « iPhone réel : ouvre <adresse> dans Safari, fais <geste>, rends : version servie, boutons visibles
(n), texte coupé (oui/non), erreurs. » Le Lenovo rend des nombres. Tant que la réponse manque : « confié au Lenovo (n° …) ».
