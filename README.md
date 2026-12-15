# Maison Moulée

Boutique responsive de vases en chocolat personnalisables, avec configurateur
3D interactif, catalogue, recherche et panier sauvegardé dans le navigateur.

## Lancer le site en local

Depuis la racine du projet, démarrez un serveur HTTP statique :

```sh
python3 -m http.server 8000
```

Ouvrez ensuite <http://localhost:8000>. Le configurateur charge Three.js depuis
jsDelivr : une connexion internet est nécessaire pour afficher les modèles 3D.

## Publication

Le site est publié avec GitHub Pages à l’adresse
<https://ophelierose1708-lgtm.github.io/ophelie/>. Le fichier `robots.txt`
autorise l’indexation et référence `sitemap.xml`. Pour apparaître dans les
résultats Google, ajoutez l’adresse comme propriété dans Google Search Console,
validez-en la propriété, puis envoyez le sitemap et demandez l’indexation de
l’URL d’accueil.

Le paiement n’est pas connecté à un prestataire : le panier fonctionne côté
navigateur et le bouton de paiement affiche les instructions de contact.