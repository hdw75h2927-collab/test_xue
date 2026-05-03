# AIOps — Android AI Automation App

## Обзор

**AIOps** — мобильное Android-приложение (React Native / Expo SDK 53) с AI-ассистентом на базе **Gemini 2.5 Flash**. Тёмная тема (#0A0F1C, #00E0FF, #7A5CFF). Весь UI на русском языке.

---

## Архитектура

```
workspace/
├── artifacts/
│   ├── aiops-mobile/          # React Native / Expo Android app
│   │   ├── app/
│   │   │   ├── (tabs)/        # Главная, Сценарии, Чат, Аналитика, Настройки
│   │   │   ├── command-center.tsx  # Командный Центр (Telegram, Email, Notion)
│   │   │   ├── login.tsx      # Экран авторизации
│   │   │   └── _layout.tsx    # Root layout + auth guard
│   │   ├── hooks/
│   │   │   ├── useAuth.tsx    # JWT auth context
│   │   │   ├── usePlan.tsx    # Planы (free/premium/business)
│   │   │   └── useColors.tsx  # Цветовая тема
│   │   ├── app.json           # Expo config (android package: com.aiops.assistant)
│   │   └── eas.json           # EAS Build конфиг
│   └── api-server/            # Express 5 + Gemini 2.5 Flash API
│       └── src/routes/
│           ├── auth.ts        # JWT авторизация (bcrypt)
│           ├── chat.ts        # Gemini AI + streaming + ACTION-detection
│           ├── voice.ts       # Голосовой ввод (audio → Gemini → text)
│           ├── integrations.ts # AES-256-GCM зашифрованные интеграции
│           └── sync.ts        # Синхронизация данных
├── lib/
│   └── db/                    # Drizzle ORM + PostgreSQL (Supabase)
└── pnpm-workspace.yaml
```

---

## Как запустить локально (Replit)

### 1. API Сервер
Запускается автоматически через workflow `artifacts/api-server: API Server`.

Для ручного запуска:
```bash
pnpm --filter @workspace/api-server run dev
```

### 2. Expo / Mobile App
Запускается через workflow `artifacts/aiops-mobile: expo`.

Ручной запуск:
```bash
EXPO_PUBLIC_SUPABASE_URL=$SUPABASE_URL \
EXPO_PUBLIC_SUPABASE_ANON_KEY=$SUPABASE_ANON_KEY \
EXPO_PACKAGER_PROXY_URL=https://$REPLIT_EXPO_DEV_DOMAIN \
EXPO_PUBLIC_DOMAIN=$REPLIT_DEV_DOMAIN \
EXPO_PUBLIC_REPL_ID=$REPL_ID \
REACT_NATIVE_PACKAGER_HOSTNAME=$REPLIT_DEV_DOMAIN \
pnpm exec expo start --localhost --port $PORT
```

### 3. Просмотр в браузере
После запуска открой в Preview панели или перейди по адресу `https://$REPLIT_DEV_DOMAIN/aiops-mobile/`.

---

## Сборка APK для Android

### Способ 1: EAS Build (рекомендуется)

```bash
# Установи EAS CLI
npm install -g eas-cli

# Войди в Expo аккаунт
eas login

# Сгенерируй native Android файлы
cd artifacts/aiops-mobile
npx expo prebuild --platform android

# Сборка APK (preview)
eas build --platform android --profile preview

# Сборка AAB для Google Play (production)
eas build --platform android --profile production
```

### Способ 2: Android Studio (локально)

```bash
# 1. Сгенерируй native проект
cd artifacts/aiops-mobile
npx expo prebuild --platform android --no-install

# 2. Открой папку android/ в Android Studio
# 3. Build → Generate Signed Bundle/APK

# Требования: JDK 17+, Android SDK 33+
```

### Способ 3: Development Build (для разработки)

```bash
eas build --platform android --profile development
# Установи полученный APK на устройство
# Теперь приложение работает без Expo Go, с твоим кодом
```

---

## Переменные окружения (Secrets)

| Переменная | Описание |
|---|---|
| `SESSION_SECRET` | JWT + AES-256 ключ (мин. 32 символа) |
| `SUPABASE_URL` | URL проекта Supabase |
| `SUPABASE_ANON_KEY` | Публичный ключ Supabase |
| `SUPABASE_DB_PASSWORD` | Пароль БД |
| `SUPABASE_POOLER_URL` | URL пулера соединений |

Управление через Replit Secrets (вкладка Secrets в панели).

---

## База данных (Supabase PostgreSQL)

### Таблицы

```sql
-- Пользователи (кастомная auth)
CREATE TABLE app_users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Сообщения чата
CREATE TABLE chat_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  device_id TEXT,
  role TEXT NOT NULL,
  content TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Сценарии автоматизации
CREATE TABLE scenarios (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  device_id TEXT,
  name TEXT NOT NULL,
  description TEXT,
  trigger TEXT,
  action TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Зашифрованные интеграции (AES-256-GCM)
CREATE TABLE user_integrations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  type TEXT NOT NULL,           -- 'telegram', 'email', 'notion', 'openai'
  encrypted_config TEXT NOT NULL,
  iv TEXT NOT NULL,
  auth_tag TEXT NOT NULL,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(user_id, type)
);
```

---

## API Endpoints

### Auth
| Метод | URL | Описание |
|---|---|---|
| POST | `/api/auth/signup` | Регистрация (bcrypt, JWT) |
| POST | `/api/auth/login` | Вход |
| POST | `/api/auth/refresh` | Обновить JWT токен |
| POST | `/api/auth/logout` | Выход |

### AI Chat
| Метод | URL | Описание |
|---|---|---|
| POST | `/api/chat` | Обычный запрос к Gemini |
| POST | `/api/chat/stream` | Стриминг (SSE) |
| POST | `/api/chat/voice` | Голосовой ввод (base64 audio) |

### Командный Центр (Integrations)
| Метод | URL | Описание |
|---|---|---|
| GET | `/api/integrations` | Список интеграций пользователя |
| GET | `/api/integrations/:type` | Конфиг (маскированный) |
| POST | `/api/integrations/:type` | Сохранить зашифрованный конфиг |
| DELETE | `/api/integrations/:type` | Удалить интеграцию |
| POST | `/api/integrations/telegram/send` | Отправить Telegram сообщение |
| GET | `/api/integrations/telegram/test` | Проверить бот токен |
| POST | `/api/integrations/email/send` | Отправить email |

### Sync
| Метод | URL | Описание |
|---|---|---|
| GET | `/api/sync/chat` | Получить историю чата |
| POST | `/api/sync/chat` | Сохранить сообщения |
| DELETE | `/api/sync/chat` | Очистить историю |

---

## Командный Центр — Настройка интеграций

### Telegram Bot

1. Открой [@BotFather](https://t.me/botfather) в Telegram
2. Напиши `/newbot` → получи **Bot Token** (вида `1234567890:ABC...`)
3. Узнай **Chat ID**: напиши боту, открой `https://api.telegram.org/bot<TOKEN>/getUpdates`
4. В приложении: **Настройки → Командный Центр → Telegram → Настроить**
5. Вставь токен и Chat ID → **Сохранить**
6. Нажми ✅ для проверки

После настройки напиши в чате: **«Отправь в Telegram: Привет!»** — бот пришлёт реальное сообщение.

### Email (SMTP)

Настройки для популярных провайдеров:

| Провайдер | Host | Port |
|---|---|---|
| Gmail | smtp.gmail.com | 587 |
| Яндекс | smtp.yandex.ru | 587 |
| Mail.ru | smtp.mail.ru | 587 |
| Outlook | smtp.office365.com | 587 |

**Gmail**: создай App Password в [myaccount.google.com/apppasswords](https://myaccount.google.com/apppasswords) (включи 2FA).

В приложении: **Настройки → Командный Центр → Email → Настроить**

### Notion

1. Открой [notion.so/my-integrations](https://www.notion.so/my-integrations)
2. Создай интеграцию → получи **Integration Token** (`secret_...`)
3. Скопируй **Database ID** из URL базы данных
4. Добавь интеграцию к нужной базе данных в Notion

### OpenAI

1. Открой [platform.openai.com/api-keys](https://platform.openai.com/api-keys)
2. Создай новый ключ (`sk-...`)
3. В приложении: **Командный Центр → OpenAI → Настроить**

---

## Создание сценариев через чат

AI автоматически определяет намерение создать автоматизацию. Примеры запросов:

```
Создай сценарий: каждое утро отправлять дайджест новостей в Telegram
Автоматизируй: напоминание о встрече за 30 минут
Добавь сценарий: еженедельный отчёт на email каждую пятницу
Сделай автоматизацию: уведомление при новом лиде
```

После ответа AI появится диалог подтверждения. При нажатии «Создать» — сценарий сохраняется в базе данных и доступен во вкладке **Сценарии**.

---

## Gemini Live — Голосовой ввод

В чате нажми кнопку 🎤 (микрофон) слева от кнопки отправки:

1. Кнопка станет красной — идёт запись
2. Нажми ещё раз (⏹) — запись остановится
3. AI обработает голос и ответит текстом
4. Ответ будет зачитан вслух (Text-to-Speech на русском)

**Требования**: разрешение на микрофон, Android 8+

---

## Безопасность API ключей

Все ключи в Командном Центре шифруются **AES-256-GCM** перед сохранением в БД:

```
Ключ пользователя → AES-256-GCM (ключ = SHA-256(SESSION_SECRET))
              ↓
Зашифрованные данные + IV + AuthTag
              ↓
PostgreSQL (user_integrations)
```

- Ключ шифрования хранится только в `SESSION_SECRET` (Replit Secrets)
- В БД хранится только зашифрованный blob — не читаемый без ключа
- При отображении в UI — маскируются (первые 4 + последние 4 символа)
- Для удаления — запись полностью удаляется из БД

---

## Публикация в Google Play

### Шаг 1: Подготовка
```bash
# Обнови версию в app.json
"versionCode": 2,  # увеличивай при каждом релизе
"version": "1.0.1"

# Сборка AAB
eas build --platform android --profile production
```

### Шаг 2: Google Play Console
1. [play.google.com/console](https://play.google.com/console) → Создать приложение
2. Загрузи AAB в **Internal Testing** → затем **Production**
3. Заполни: описание (RU), скриншоты, иконка 512×512, баннер 1024×500

### Шаг 3: Store Listing (русский)
- **Название**: AIOps — AI Автоматизация
- **Краткое описание**: Автоматизируй бизнес с Gemini AI
- **Категория**: Бизнес / Продуктивность
- **Рейтинг**: PEGI 3 / Everyone

### Шаг 4: Политики
Обязательно для приложений с AI:
- Политика конфиденциальности (укажи URL)
- Политика использования данных (AI-раздел)

---

## Планы подписки

| План | Цена | AI/день | Сценариев | Интеграции |
|---|---|---|---|---|
| Базовый | Бесплатно | 20 | 5 | — |
| Premium | 990 ₽/мес | Безлимит | 50 | Telegram, Email |
| Бизнес | 3490 ₽/мес | Безлимит | Безлимит | Все |

Управление через `hooks/usePlan.tsx`.

---

## Технологии

| Компонент | Технология |
|---|---|
| Mobile | React Native, Expo SDK 53, Expo Router |
| AI | Google Gemini 2.5 Flash (via @google/genai) |
| Search | Google Search Grounding (в Gemini) |
| Backend | Express 5, TypeScript |
| Database | PostgreSQL (Supabase), Drizzle ORM |
| Auth | Custom JWT, bcrypt (rounds=12) |
| Encryption | AES-256-GCM (Node.js crypto) |
| Voice | expo-av (запись), expo-speech (TTS) |
| Build | EAS Build (Expo Application Services) |
| Package mgr | pnpm workspaces |
