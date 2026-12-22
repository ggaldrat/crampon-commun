# crampon-commun

Code commun aux deux applis Crampon : Android (fork de PocketPal) et ordinateur (fork de Jan).
Du TypeScript pur, sans rien de propre à React Native ni au navigateur : chaque appli fournit
son accès au réseau (`fetchJson`).

- `router.ts` : quels outils montrer au modèle pour une question
- `turn.ts` : préparation d'un tour (outils + renseignements ajoutés d'office : horloge, heure d'un lieu, extrait Wikipédia)
- `tools.ts` : descriptions et exécution des outils (calculatrice, date et heure, Wikipédia)
- `calc.ts` : calculatrice sans eval
- `places.ts`, `clock.ts` : lieux → fuseaux, horloge
- `wikipedia.ts` : API MediaWiki, requête tirée de la question
- `prompt.ts` : la consigne de Crampon
- `untrusted.ts` : emballage du texte venu du web

Tests : `npm test` ; contre la vraie API de Wikipédia : `CRAMPON_LIVE=1 npx vitest --run live`.
