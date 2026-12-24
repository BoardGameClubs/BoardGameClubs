---
layout: default
title: "Confidentialité"
description: "Comment Board Game Clubs gère tes données. En bref : nous ne collectons pas d'informations personnelles, n'utilisons pas de cookies et ne vendons rien."
permalink: /fr/privacy/
---

<div class="content-page" markdown="1">

# Politique de confidentialité

_Dernière mise à jour : {{ site.time | date: "%-d %B %Y" }}_

Board Game Clubs est un annuaire gratuit, maintenu par la communauté. Nous avons conçu le site pour collecter le moins d'informations possible à ton sujet.

## La version courte

- Nous ne te demandons pas de créer un compte.
- Nous n'utilisons pas de cookies pour le suivi ou la publicité.
- Nous ne vendons, ne partageons ni ne louons de données.
- Nous utilisons un outil d'analyse respectueux de la vie privée qui n'identifie pas les visiteurs.
- Certaines fonctionnalités (recherche par code postal, « Ma position ») envoient des données à des services tiers, mais uniquement si tu les utilises activement.
- Sur les pages en anglais, un service tiers devine ton pays à partir de ton adresse IP tant que tu n'en as pas choisi un.

## Ce que nous collectons

### Statistiques d'usage anonymes

Nous utilisons [GoatCounter](https://www.goatcounter.com/) pour compter les visites du site. GoatCounter est un service d'analyse open source et respectueux de la vie privée qui :

- **n'utilise pas** de cookies.
- **ne stocke pas** d'adresses IP (seulement un hash temporaire et salé qui change chaque jour pour dédupliquer les vues).
- **ne te suit pas** à travers d'autres sites.
- **ne vend pas** et **ne partage pas** de données.

Ce que nous voyons : des comptes anonymes de pages consultées, des référents et des catégories grossières d'appareil/navigateur.

Tous les détails dans la [politique de confidentialité de GoatCounter](https://www.goatcounter.com/help/privacy).

### Logs serveur

Le site est hébergé sur [GitHub Pages](https://docs.github.com/en/pages). GitHub peut enregistrer des logs webserver de base (par ex. adresses IP et horodatages de requêtes) pour la prévention des abus et la sécurité. Voir la [politique de confidentialité de GitHub](https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement) pour les détails.

### Détection du pays

Si tu ouvres une page en anglais sans avoir encore choisi de pays, ton navigateur demande à [ipapi.co](https://ipapi.co/) dans quel pays tu te trouves, pour que nous puissions afficher les clubs près de chez toi. ipapi.co reçoit pour cela ton adresse IP. Nous n'utilisons que le pays et nous ne le stockons pas. Dès que tu choisis un pays dans le menu, cette requête n'est plus envoyée. Elle n'a pas lieu sur les pages en français. Voir la [politique de confidentialité d'ipapi.co](https://ipapi.co/privacy/) pour les détails.

## Fonctionnalités optionnelles avec services tiers

Les fonctionnalités suivantes ne s'exécutent que si tu les utilises activement.

### Recherche par code postal

Si tu saisis un code postal dans le champ de recherche, nous l'envoyons à [Nominatim](https://nominatim.openstreetmap.org/) (le service de géocodage d'OpenStreetMap) pour récupérer les coordonnées et trier les clubs par distance. Nous ne stockons pas le code postal sur nos serveurs.

### « Ma position »

Si tu cliques sur « Ma position », ton navigateur te demande la permission et (si tu l'accordes) fournit à la page tes coordonnées approximatives, pour que nous puissions trier les clubs par distance. Ta position est utilisée uniquement dans ton navigateur : elle **n'est pas** envoyée à nos serveurs ni à des tiers. Elle est supprimée quand tu fermes ou rechargers la page.

### Tuiles de carte

La carte utilise des tuiles de [CARTO](https://carto.com/) et des données d'[OpenStreetMap](https://www.openstreetmap.org/). Quand la carte se charge, ton navigateur récupère les images des tuiles directement chez CARTO, ce qui peut enregistrer les informations de requête web habituelles. Voir la [notice de confidentialité de CARTO](https://carto.com/privacy/) et la [politique de confidentialité d'OpenStreetMap](https://wiki.osmfoundation.org/wiki/Privacy_Policy).

### Polices et scripts embarqués

Les polices, la bibliothèque de carte et les icônes sont servies par le site lui-même : charger une page n'envoie donc aucune requête à un CDN de polices ou de scripts.

## Enfants

Le site est un annuaire public et ne s'adresse pas aux enfants de moins de 13 ans. Nous ne collectons pas sciemment d'informations auprès d'enfants.

## Modifications de cette politique

Si la façon dont le site traite les données change, nous mettrons à jour cette page et la date en haut.

## Contact

Le site est tenu par des bénévoles. Pour toute question sur la confidentialité, [ouvre une issue sur GitHub](https://github.com/BoardGameClubs/BoardGameClubs/issues) ou contacte-nous via la page de contribution.

</div>
