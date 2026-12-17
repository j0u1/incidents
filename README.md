# инциденты

> Курсовая работа за 3 курс

[![wakatime](https://wakatime.com/badge/user/42e0f82b-2688-4a48-85af-5eedd1812f70/project/f3aeb456-3b6e-42a5-8d2e-3be1ba379ffd.svg?style=flat)](https://wakatime.com/badge/user/42e0f82b-2688-4a48-85af-5eedd1812f70/project/f3aeb456-3b6e-42a5-8d2e-3be1ba379ffd)

Моно-репозиторий системы управления инцидентами. Позволяет регистрировать и отслеживать инциденты, настраивать статусы критичности, управлять участниками и разграничивать доступ по ролям и флагам.

> ⚠️ Часть второстепенного функционала (категории, назначение исполнителей на тикет, поиск по инцидентам) ещё в разработке

![превью сайта](./frontend/public/images/preview.webp)

---

Стек: `Nuxt 4`, `TypeScript`, `Tailwind CSS`, `Better Auth`, `Bun`, `Elysia`, `PostgreSQL`, `Prisma`, `Oxc`, `VueUse`, `Pinia`

![stack](https://skills.syvixor.com/api/icons?perline=15&i=nuxt,ts,tailwind,betterauth,bun,elysia,postgresql,oxc,vueuse,pinia)

---

## Функционал

- **Авторизация и регистрация (Better Auth):** вход по email + паролю и через GitHub OAuth. Возможность регистрации по email управляется флагом `features.register` в `frontend/app/config/features.ts`.
- **Роли и права доступа (RBAC):**
  - первый зарегистрированный пользователь автоматически получает системную роль **«Администратор»**;
  - все последующие пользователи получают роль по умолчанию (изначально **«Участник»**);
  - отдельная страница `/dashboard/roles` с модальным окном для создания и редактирования ролей, выбором названия, роли по умолчанию и чекбоксами флагов прав (`problems`, `statuses`, `users`, `roles`, `settings`, `stats`);
  - проверка прав работает на уровне навигации, маршрутов Nuxt и эндпоинтов API Elysia.
- **Участники (`/dashboard/users`):** просмотр списка пользователей, статистики по инцидентам и назначение ролей (с защитой от эскалации привилегий и снятия последнего администратора).
- **Инциденты (`/dashboard/problems`):** создание, просмотр списка (лента / сетка), просмотр отдельной карточки инцидента, редактирование и удаление.
- **Статусы (`/dashboard/statuses`) и обзор (`/dashboard`):** создание, редактирование (название, цвет, описание) и удаление статусов, а также отображение счётчиков и статистики по статусам.
- **Настройки (`/settings`):** выбор статуса по умолчанию для новых инцидентов.

---

## Настройка окружения (.env)

Шаблоны лежат в `frontend/.env.example` и `backend/.env.example`.

### Фронтенд (`frontend/.env`)

```env
NUXT_PUBLIC_AUTH_BASE_URL=http://localhost:8080
```

> В `frontend/nuxt.config.ts` значение `runtimeConfig.public.authBaseURL` по умолчанию равно `http://localhost:3000`, поэтому для локальной разработки с бэкендом на порту `8080` обязательно задайте `NUXT_PUBLIC_AUTH_BASE_URL`.

### Бэкенд (`backend/.env`)

```env
DATABASE_URL=postgresql://user:password@localhost:5432/incidents
BETTER_AUTH_SECRET=your-random-secret
BETTER_AUTH_URL=http://localhost:8080
TRUSTED_URL=http://localhost:3000
GITHUB_CLIENT_ID=your-github-client-id
GITHUB_CLIENT_SECRET=your-github-client-secret
BACKEND_PORT=8080
```

> `TRUSTED_URL` обязательна: она используется и в настройках CORS (`backend/src/index.ts`), и в `trustedOrigins` Better Auth (`backend/src/libs/auth.ts`).

### Конфигурация приложения (`frontend/app/config/features.ts`)

- `features.register` (по умолчанию `false`) — управляет отображением ссылки на регистрацию и доступом к `/register`. Для регистрации первого аккаунта по email + паролю переключите в `true` (либо используйте вход через GitHub).
- Права доступа к разделам (`problems`, `statuses`, `users`, `roles`, `settings`, `stats`) настраиваются в интерфейсе через роли.

---

## Запуск

### Бэкенд

```bash
cd backend
bun install

# Применить миграции PostgreSQL и сгенерировать Prisma Client
bun run prisma:deploy

bun run dev
```

### Фронтенд

```bash
cd frontend
bun install
bun run dev
```

### Проверка кода и сборка

```bash
# Бэкенд
cd backend
bun run lint
bunx tsc --noEmit

# Фронтенд
cd frontend
bun run lint
bun run build
```
