# Elyven — Réseau Minecraft 1.8.8 (UHC & Mini-Jeux)

Réseau Minecraft **1.8.8** inspiré d'Erisium, construit avec un proxy **BungeeCord**
et plusieurs serveurs **Spigot 1.8.8**.

> ⚠️ Ce dépôt contient **le code source des plugins uniquement**.
> Les serveurs de test (Spigot, BungeeCord, mondes) restent en local et ne sont
> pas versionnés (voir `.gitignore`).

## 🗺️ Architecture cible

```
                    ┌─────────────────────┐
   Joueur  ───────► │  BungeeCord (Proxy) │  ← point d'entrée (port 25565)
                    └──────────┬──────────┘
        ┌──────────────┬───────┴───────┬──────────────┐
        ▼              ▼               ▼              ▼
     lobby        uhc-lobby      minigames-lobby    uhc-1 ...
    (25566)        (25567)          (25568)        (25570)
   Serveurs Spigot 1.8.8 (chacun est un serveur Minecraft indépendant)
```

BungeeCord n'est **pas** un serveur Minecraft : c'est un proxy qui aiguille les
joueurs entre les serveurs Spigot.

## 🧰 Prérequis (à installer sur ta machine)

| Outil | Version | Rôle |
|-------|---------|------|
| **JDK 8** (Temurin/Adoptium) | 8 | Compiler & exécuter Spigot 1.8.8 |
| **IntelliJ IDEA Community** | récente | IDE (embarque Maven) |
| **Git** | récente | Versionner + requis par BuildTools |

## 📂 Organisation locale des dossiers

```
Elyven/                    ← ce dépôt Git
├── .gitignore
├── README.md
├── servers/               ← IGNORÉ par Git (serveurs de test)
│   ├── bungeecord/
│   ├── lobby/
│   ├── uhc-lobby/
│   └── minigames-lobby/
├── tools/                 ← IGNORÉ par Git (BuildTools + spigot.jar)
└── elyven-lobby/          ← projet Maven (plugin du lobby) — VERSIONNÉ
    ├── pom.xml
    └── src/main/{java,resources}/
```

## ⚒️ Mise en place de l'environnement

1. **Construire Spigot 1.8.8** avec BuildTools (installe aussi l'API dans `~/.m2`) :
   ```
   java -jar BuildTools.jar --rev 1.8.8
   ```
2. **Télécharger BungeeCord** depuis le Jenkins officiel (`ci.md-5.net`).
3. Configurer le proxy + le lobby (voir les instructions du projet).

## 🔨 Compiler le plugin

Depuis le dossier `elyven-lobby/` :
```
mvn clean package
```
Le plugin compilé se trouve dans `elyven-lobby/target/ElyvenLobby.jar`.
> Nécessite d'avoir lancé BuildTools au préalable (pour l'API Spigot dans `~/.m2`).

## 🚧 Feuille de route

- [x] **Étape 0** — Environnement + réseau de test + squelette Maven
- [ ] **Étape 1** — Plugin Lobby : mode Aventure, inventaire, boussole, protections
- [ ] **Étape 2** — Menu boussole (interface 27 slots : UHC / Mini-Jeux)
- [ ] **Étape 3** — Connexion BungeeCord (envoi vers `uhc-lobby` / `minigames-lobby`)
- [ ] **Étape 4+** — Lobbys UHC & Mini-Jeux, logique de jeu UHC…
