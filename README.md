# esf-web

Frontend Next.js généré par Yowyob Initializr.

## Stack

- Next.js App Router
- TypeScript
- Yowyob Kernel client
- Docker-ready

## Démarrer

```bash
cp .env.example .env.local
npm install
npm run dev
npm run lint && npm run typecheck && npm run build   # avant chaque push
```

## Kernel

Services consommés : `organization,hrm,education,auth,actor,roles,file,product,sales,payment,inventory`

Ne jamais exposer une API key Kernel serveur dans le navigateur. Les variables `NEXT_PUBLIC_*` sont publiques.

Le relais `/api/kernel/…` ne laisse passer que les chemins de `KERNEL_ALLOWED_PATH_PREFIXES`, et répond
401 sans `Authorization: Bearer …`, sauf pour ceux de `KERNEL_PUBLIC_PATH_PREFIXES`.

## Production Yowyob

`docker-compose.prod.yml` déploie uniquement le frontend sur le réseau Traefik externe `yowyob`.
Le `.env` réel est installé sur le serveur par Ansible avec le mode `0600` et n'est jamais commité.
La clé Kernel reste côté serveur dans le BFF ; elle ne doit jamais porter le préfixe `NEXT_PUBLIC_`.
