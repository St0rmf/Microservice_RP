Romain PASSILLY M1 CYBERSECURITE 2025 -Architecture Microservices



##  1. Introduction

Ce travail consiste à concevoir une architecture complète reposant sur une série de microservices.
L’objectif principal est de montrer comment plusieurs services indépendants peuvent fonctionner ensemble, tout en restant découplés, sécurisés et supervisés.

Pour cela, l’architecture s'appuie sur plusieurs composants :

Docker pour l'orchestration et l’isolation des services

Keycloak pour la gestion centralisée de l’authentification (via des tokens JWT)

Traefik comme passerelle d'entrée (reverse-proxy, routage HTTP et gestion du HTTPS)

Prometheus et Grafana pour la collecte et la visualisation des métriques

L'objectif final était d’obtenir une plateforme complète et sécurisée, capable de supporter des services indépendants tout en offrant un fonctionnement cohérent.

##  2. Architecture Globale

L’architecture générale repose sur quatre blocs :

Le client (un front-end qui consommerait les API)

La sécurité, assurée par Keycloak

La passerelle Traefik, chargée du routage et du chiffrement HTTPS

Les microservices, chacun responsable d’un domaine fonctionnel

La supervision, avec Prometheus/Grafana

![Architecture Microservices](/mermaid.png)


## 3. Présentation des microservices
3.1. user-service

Service en charge de la gestion des utilisateurs.
Les informations sont stockées dans une base PostgreSQL dédiée.

Endpoints principaux :

GET /users/me : informations de l'utilisateur issu du token

GET /users/health : état du service

Ce service vérifie systématiquement la validité d’un token JWT émis par Keycloak.

3.2. product-service

Service dédié aux produits du catalogue.
Il s’appuie lui aussi sur une base PostgreSQL.

Endpoints principaux :

GET /products

GET /products/:id

3.3. cart-service

Gestion du panier utilisateur.
Le stockage repose ici encore sur PostgreSQL.

Fonctionnalités principales :

GET /cart

POST /cart/add

DELETE /cart/remove

3.4. order-service

Service responsable de la création et du suivi des commandes.
Il dispose également de sa propre base PostgreSQL.

Endpoints principaux :

POST /orders

GET /orders/user/:id

##  4. Sécurité – Keycloak

Keycloak sert de point central pour authentifier les utilisateurs.
Voici les étapes clé de la configuration :

Création d’un realm dédié : ecommerce

Ajout d’un client nommé frontend

Création d’un utilisateur : alice

Activation du mot de passe sans validation imposée

Désactivation du "SSL Required" pour fonctionner en local

Une fois l’utilisateur authentifié, Keycloak génère un token JWT.
Ce token est transmis aux microservices et vérifié grâce à la clé publique RSA extraite du realm.

Chaque service dispose donc d’un middleware qui valide la signature du token avant d'exécuter la requête.

##  5. Gateway – Traefik et HTTPS

Traefik fait office de point d'entrée unique dans toute la plateforme.
Son rôle :

Rediriger les requêtes vers le bon microservice

Appliquer les règles de routage selon l’URL (/users, /products, etc.)

Gérer le certificat et la terminaison HTTPS

Servir de tableau de bord pour visualiser les routes actives

Configuration HTTPS en local

Un certificat local a été généré avec :

mkcert maboutique.test


Les fichiers obtenus (cert.pem et key.pem) sont placés dans :

gateway/traefik/certs/


Puis utilisés par Traefik pour la partie TLS.

Exemple de règle Traefik :

traefik.http.routers.user.rule=Host(`maboutique.test`) && PathPrefix(`/users`)
traefik.http.routers.user.entrypoints=websecure
traefik.http.routers.user.tls=true

##  6. Supervision – Prometheus & Grafana
6.1. Prometheus

Prometheus interroge régulièrement les services pour récupérer leurs métriques.
Chaque microservice expose une route /metrics conforme au format Prometheus.

Le fichier prometheus.yml contient la liste des services à scrapper.

6.2. Grafana

Grafana est connecté à Prometheus.
Il permet d’afficher visuellement :

le nombre de requêtes

les temps de réponse

l’activité des services

les erreurs éventuelles

Des dashboards personnalisés ont été créés pour suivre l’activité des microservices.

## 7. Infrastructure – Docker Compose

Tous les éléments du projet sont orchestrés via un seul fichier docker-compose.yml.

Les services incluent :

Traefik

Keycloak + base PostgreSQL

Les 4 microservices (user, product, cart, order)

Les bases PostgreSQL correspondantes

Prometheus

Grafana

Le lancement complet se fait avec :

docker compose up -d --build

##  8. Tests et Vérifications
8.1. Récupération du token utilisateur

Pour se connecter et obtenir un token JWT :

curl -X POST http://maboutique.test:8081/realms/ecommerce/protocol/openid-connect/token \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "client_id=frontend" \
  -d "grant_type=password" \
  -d "username=alice" \
  -d "password=alicel"


Une variable d’environnement a été créée pour faciliter la suite :

export TOKEN="eyJhbGciOi..."

8.2. Test d’un endpoint sécurisé
curl https://maboutique.test/users/me \
  -H "Authorization: Bearer $TOKEN"

## 9. Conclusion

Le projet aboutit à une architecture microservices complète et cohérente, assurant :

Une séparation nette des responsabilités

Une authentification centralisée via Keycloak

Une exposition sécurisée des API en HTTPS grâce à Traefik

Un monitoring avancé via Prometheus et Grafana

L’ensemble constitue une base solide pour déployer des architectures distribuées modernes et évolutives.