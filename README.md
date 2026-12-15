# Cabosse

Boutique responsive de vases en chocolat personnalisables, inspirée de Cabosse,
avec modèle 3D sculpté, configurateur interactif, catalogue, recherche et panier
sauvegardé dans le navigateur.

Les titres utilisent Fraunces et le texte courant DM Sans, comme sur le site de
référence.

## Lancer le site en local

Depuis la racine du projet, démarrez un serveur HTTP statique :

```sh
python3 -m http.server 8000
```

Ouvrez ensuite <http://localhost:8000>. Le configurateur charge Three.js depuis
jsDelivr et le modèle 3D fourni, converti en `assets/vase-cabosse.glb`. Une
connexion internet est nécessaire pour afficher les modèles.

## Publication

Le site est publié avec GitHub Pages à l’adresse
<https://ophelierose1708-lgtm.github.io/ophelie/>. Le fichier `robots.txt`
autorise l’indexation et référence `sitemap.xml`. Pour apparaître dans les
résultats Google, ajoutez l’adresse comme propriété dans Google Search Console,
validez-en la propriété, puis envoyez le sitemap et demandez l’indexation de
l’URL d’accueil.

Le paiement n’est pas connecté à un prestataire : le panier fonctionne côté
navigateur et le bouton de paiement affiche les instructions de contact.