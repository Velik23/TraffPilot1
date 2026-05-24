# TraffPilot

Внутренний трекер трафика для арбитража в Telegram.

## Быстрый старт

```bash
cp .env.example .env
docker-compose up postgres redis -d
npm install
npm run db:push
npm run db:seed    # admin@traffpilot.io / admin123
npm run dev
```

Открыть: http://localhost:3000

## Docker-деплой

```bash
cp .env.example .env  # заполнить AUTH_SECRET, пароли, домен
docker-compose up -d
```

## Команды

```bash
npm run dev          # Dev-сервер
npm run db:push      # Синхронизировать схему
npm run db:seed      # Начальные данные
npm run db:studio    # Prisma Studio
```

## Стек

Next.js 14 · TypeScript · Tailwind v4 · shadcn/ui · Prisma v7 · PostgreSQL 16 · Redis 7 · Auth.js v5 · grammY · BullMQ · Recharts

## Этапы

| # | Статус | Что |
|---|---|---|
| 1 | ✅ | Фундамент: Auth, проекты, layout, дашборд |
| 2 | 🔜 | Telegram бот: webhook, подписчики, welcome/auto-response |
| 3 | 🔜 | Сценарии + Рассылки: BullMQ, drip-цепочки |
| 4 | 🔜 | Лендинги + Домены + Пиксели |
| 5 | 🔜 | Статистика: события, аналитика, фильтры |
| 6 | 🔜 | Постбэки + Команда |
