# Valorant Tracker — Echidna#avar

Tracker Valorant personnel, statique (HTML/CSS/JS pur, sans build ni backend),
qui affiche le rang, les stats globales et l'historique de parties du compte
**Echidna#avar** (région EU) via l'API tierce [HenrikDev](https://docs.henrikdev.xyz).

## Mise en route

1. **Récupère une clé API HenrikDev** (gratuite) :
   - Rejoins le Discord officiel indiqué sur https://docs.henrikdev.xyz
   - Demande une clé "Basic" via leur bot (`/apply` ou équivalent selon leur process actuel).
2. **Ouvre `index.html`** dans ton navigateur (double-clic ou `python3 -m http.server` puis
   `http://localhost:8000` depuis ce dossier si tu préfères servir le site).
3. Clique sur **⚙ Paramètres** en haut à droite, colle ta clé API, vérifie le
   pseudo/tag/région (déjà pré-rempli avec `Echidna` / `avar` / `EU`), puis
   **Enregistrer & rafraîchir**.

La clé API est stockée uniquement dans le `localStorage` de ton navigateur —
elle n'est jamais commitée dans ce dépôt ni envoyée à un autre serveur que
l'API HenrikDev elle-même.

## Fonctionnalités

- Carte joueur : avatar, niveau de compte, rang actuel + RR, rang peak (meilleur rang atteint).
- Stats agrégées sur les dernières parties récupérées : winrate, K/D, ACS moyen, % headshots.
- Historique de parties avec résultat (victoire/défaite), score, carte, mode, agent joué et KDA.
- Filtre par mode de jeu (compétitif, non classé, deathmatch, spike rush).
- Mode debug (case à cocher dans les paramètres) pour afficher le JSON brut renvoyé par l'API,
  utile si un champ ne s'affiche pas comme prévu (l'API tierce évolue de temps en temps).

## Limitations connues

- Ceci utilise une **API non officielle** (HenrikDev), pas l'API Riot Games directe. Elle peut
  avoir des limites de requêtes (rate limit) et sa structure de réponse peut changer sans préavis
  — active le mode debug si des stats semblent manquantes ou incorrectes.
- Le site fait des appels réseau directement depuis le navigateur (pas de serveur intermédiaire),
  donc il doit être ouvert avec un accès Internet normal — il ne fonctionnera pas dans un
  environnement sans accès au domaine `api.henrikdev.xyz`.
- Prévu pour un seul joueur (Echidna#avar) : les champs pseudo/tag/région restent modifiables dans
  les paramètres si jamais tu changes de tag Riot.
