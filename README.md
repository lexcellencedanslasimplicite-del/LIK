# LIKORA

LIKORA est un réseau social permettant aux créateurs de recevoir une part des revenus générés par les likes et commentaires de leur communauté.

## Architecture

- React 19 + Vite + TypeScript
- React Router
- Supabase Auth, PostgreSQL, Storage et SQL sécurisé
- Lucide React
- Interface bilingue française/anglaise
- Paiements manuels au lancement

## Installation

```powershell
npm install
Copy-Item .env.example .env
npm run dev
```

Renseigner dans `.env` :

- `VITE_SUPABASE_URL` : URL Supabase
- `VITE_SUPABASE_ANON_KEY` : clé publique anonyme uniquement
- `VITE_WHATSAPP_NUMBER` : numéro WhatsApp international sans `+`, par exemple `242xxxxxxxx`

## Base de données Supabase

Le projet cible est `https://smtopffuzlawblmfoqxk.supabase.co`.

Les migrations SQL reproductibles se trouvent dans `supabase/migrations/`. Après authentification auprès de Supabase CLI et liaison au projet existant, appliquer les migrations en attente :

```powershell
npx supabase login
npx supabase link --project-ref smtopffuzlawblmfoqxk
npx supabase db push
```

Ne pas créer un nouveau projet Supabase. Vérifier les migrations appliquées avant toute opération de production.

## Création du premier administrateur

Après création du compte administrateur dans Supabase Auth :

```sql
insert into public.user_roles(user_id, role)
values ('UUID_DE_L_UTILISATEUR', 'admin')
on conflict (user_id) do update set role = 'admin';
```

Ne jamais attribuer ce rôle depuis le navigateur ni exposer la clé `service_role`.

## Fonctionnement financier

- Activation utilisateur : 500 FCFA unique
- Like : 25 FCFA
- Commentaire : 10 FCFA
- Créateur : 2 500 FCFA/mois
- Créateur Plus : 5 000 FCFA/mois
- Recharge minimale : 500 FCFA
- Retrait minimal : 10 000 FCFA
- Répartition des interactions : 90 % créateur / 10 % LIKORA

Les mouvements financiers doivent être exécutés par les fonctions SQL sécurisées incluses dans la migration. Les soldes ne sont pas modifiables directement par les politiques RLS ni par le navigateur.

## Buckets

- `payment-proofs` : privé, limité aux formats JPG/PNG/WEBP, 5 Mo
- `post-media` : médias des publications

## Tests avant production

1. Vérifier l’authentification et les profils.
2. Valider manuellement un paiement d’activation.
3. Tester un like puis son retrait puis un nouveau like.
4. Tester un commentaire avec un solde insuffisant.
5. Vérifier 90/10 avec des montants en centimes.
6. Tester les recharges, retraits et blocages.
7. Vérifier les politiques RLS avec plusieurs utilisateurs.
8. Désigner un administrateur puis tester ses seules routes autorisées.

## Déploiement

Construire avec `npm run build`, puis déployer le dossier `dist` sur Vercel, Netlify ou un hébergement statique compatible SPA.

Configurer les variables d’environnement sur la plateforme de déploiement. Les fichiers `.env` locaux ne doivent jamais être versionnés.

## Avant l’hébergement

- Définir `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` et `VITE_WHATSAPP_NUMBER` dans les variables d’environnement de l’hébergeur.
- Créer et tester un compte administrateur avec le rôle `admin` dans Supabase.
- Tester les parcours d’inscription, de paiement manuel, de validation admin, d’abonnement, de publication vidéo et de retrait.
- Configurer un service d’envoi d’e-mails si les réponses de l’espace admin doivent être envoyées directement depuis LIKORA.
- Les paiements Mobile Money sont soumis à une validation manuelle; aucun paiement automatique n’est intégré.
- Compléter la revue des textes légaux, qui sont actuellement des rubriques informatives et non des documents juridiques complets.
