# LERO BOY INVESTMENT V2

Marketplace mobile-first pour acheter et vendre au Niger.

## État de cette version
Cette archive fournit une base initiale : interface publique, recherche, catégories, inscription/connexion, API produits, route d'administration protégée et configuration de déploiement Vercel.

## Important : base Neon
- Le projet Neon existant n'est ni supprimé ni modifié par cette application.
- Aucun script de migration ou de création de table ne s'exécute automatiquement.
- Le code suppose que les tables et colonnes décrites ci-dessous existent déjà dans la base.
- Vérifier le schéma réel avant de renseigner `DATABASE_URL`.

Tables attendues : `users`, `categories`, `products`.
Colonnes utilisées :
- users: id, full_name, email, whatsapp, phone, password_hash, role, is_blocked
- categories: id, name
- products: id, user_id, category_id, name, image_url, price, description, seller_name, whatsapp, status, created_at

## Installation locale
1. Installer Node.js 20 ou plus.
2. Décompresser cette archive.
3. Dans le dossier : `npm install`
4. Copier `.env.example` vers `.env`.
5. Renseigner `DATABASE_URL` et un `JWT_SECRET` long et aléatoire.
6. Lancer `npm start`, puis ouvrir `http://localhost:3000`.

## Déploiement Vercel
Importer le dépôt GitHub dans Vercel. Ajouter `DATABASE_URL`, `JWT_SECRET` et `NODE_ENV=production` dans les variables d'environnement Vercel. Ne jamais mettre les secrets dans GitHub.

## Limites connues — à traiter avant une mise en production
- La compatibilité exacte avec le schéma Neon n'a pas encore été vérifiée par une requête réelle.
- Aucun e-mail de vérification n'est envoyé pour l'instant.
- Les images utilisent une URL HTTPS; aucun téléversement de fichier n'est intégré.
- Le formulaire de publication et les outils complets du vendeur restent à terminer.
- L'interface d'administration complète reste à construire; seule l'API d'aperçu admin est présente.
- Aucun paiement, commission ou système de portefeuille n'est activé.
- Ajouter des tests automatisés, une politique de sauvegarde et une vérification CSRF adaptée avant production.

## Sécurité
- Les mots de passe sont hachés avec bcrypt.
- Le cookie de session est HttpOnly et SameSite=Lax.
- Les routes admin vérifient le rôle côté serveur.
- Les secrets doivent rester dans les variables d'environnement.
