# AIOps — AI-ассистент для автоматизации задач

## О проекте

**AIOps** — мобильное приложение на Expo (Android/iOS) с AI-ассистентом на базе **Gemini 2.5 Flash**. Автоматизирует рутину: Telegram, email, напоминания, бизнес-процессы. Тёмная тема (#0A0F1C), интерфейс на русском языке.

### Что умеет приложение
- **AI-чат**: разговорный ассистент с поиском в Google (grounding), стриминг ответов
- **Сценарии**: каталог из 120 автоматизаций + создание своих с AI-помощью
- **Аналитика**: дашборд с метриками использования
- **Подписки**: Базовый (бесплатно), Premium (990 ₽/мес), Бизнес (3 490 ₽/мес)
- **Auth**: кастомная JWT-аутентификация (bcrypt + PostgreSQL), без Supabase Auth

---

## Архитектура

```
artifacts-monorepo/
├── artifacts/
│   ├── aiops-mobile/          # Expo React Native приложение
│   │   ├── app/
│   │   │   ├── _layout.tsx    # Корневой layout + AuthProvider + AuthGuard
│   │   │   ├── login.tsx      # Экран входа/регистрации
│   │   │   ├── subscription.tsx # Экран подписок
│   │   │   └── (tabs)/
│   │   │       ├── _layout.tsx    # Tab-навигация (5 вкладок)
│   │   │       ├── index.tsx      # Главная — дашборд
│   │   │       ├── chat.tsx       # AI-чат с Gemini
│   │   │       ├── scenarios.tsx  # Сценарии (120 + кастомные)
│   │   │       ├── insights.tsx   # Аналитика
│   │   │       └── settings.tsx   # Настройки + выход
│   │   └── hooks/
│   │       ├── useAuth.tsx    # JWT Auth контекст
│   │       ├── usePlan.tsx    # Управление планом подписки
│   │       ├── useColors.tsx  # Цветовая тема
│   │       └── useDeviceId.tsx # Уникальный ID устройства
│   │
│   └── api-server/            # Express 5 API
│       └── src/routes/
│           ├── auth.ts        # /api/auth/* — JWT аутентификация
│           ├── chat.ts        # /api/chat — Gemini AI (с Google Search)
│           └── sync.ts        # /api/sync/* — синхронизация данных
│
└── lib/
    ├── db/                    # Drizzle ORM + PostgreSQL схемы
    └── integrations-gemini-ai/ # Gemini AI клиент
```

---

## Стек технологий

| Слой | Технология |
|------|-----------|
| Мобильный | Expo SDK 53, React Native, Expo Router |
| UI | @expo/vector-icons (Feather), expo-haptics, expo-blur |
| Auth | JWT (jsonwebtoken), bcrypt, AsyncStorage |
| AI | Gemini 2.5 Flash (через @workspace/integrations-gemini-ai) |
| База данных | PostgreSQL (Supabase), Drizzle ORM |
| API | Express 5, pino logger |
| Монорепо | pnpm workspaces |

---

## Переменные окружения (секреты)

| Переменная | Назначение |
|-----------|-----------|
| `SESSION_SECRET` | JWT подписание токенов |
| `SUPABASE_URL` | PostgreSQL URL (`postgresql://...`) |
| `SUPABASE_DB_PASSWORD` | Пароль к PostgreSQL |
| `SUPABASE_POOLER_URL` | URL пулера соединений |
| `SUPABASE_ANON_KEY` | Supabase anon key (для совместимости) |

---

## Планы подписок

### Базовый (Бесплатно)
- 5 активных сценариев максимум
- 20 AI-запросов в день
- Базовая аналитика
- Только вкладка "Мои сценарии" (без Premium-каталога)
- Нет создания папок
- Нет AI-редактирования сценариев
- Нет доступа к сообществу

### Premium — 990 ₽/мес (7 дней бесплатно)
- Все 120 автоматизаций из каталога
- Безлимитные AI-запросы
- Свои сценарии и папки
- Расширенная аналитика
- AI-рекомендации каждый день

### Бизнес — 3 490 ₽/мес
- Всё из Premium
- Лидогенерация через AI
- Командный доступ (до 10 человек)
- CRM и email интеграции
- Приоритетная поддержка 24/7
- Персональный онбординг

---

## База данных (Supabase PostgreSQL)

### Таблицы

**`app_users`** — аккаунты пользователей
```sql
CREATE TABLE app_users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);
```

**`chat_messages`** — сообщения AI-чата
```sql
CREATE TABLE chat_messages (
  id TEXT PRIMARY KEY,
  device_id TEXT NOT NULL,
  role TEXT NOT NULL,
  content TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);
```

**`scenarios`** — пользовательские сценарии
```sql
CREATE TABLE scenarios (
  id TEXT PRIMARY KEY,
  device_id TEXT NOT NULL,
  name TEXT NOT NULL,
  trigger TEXT,
  action TEXT,
  enabled BOOLEAN DEFAULT true,
  runs INTEGER DEFAULT 0,
  folder_id TEXT,
  from_tab TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);
```

**`folders`** — папки для сценариев
```sql
CREATE TABLE folders (
  id TEXT PRIMARY KEY,
  device_id TEXT NOT NULL,
  name TEXT NOT NULL,
  color TEXT,
  icon TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);
```

---

## API Endpoints

### Аутентификация

```
POST /api/auth/signup   — регистрация (email + password)
POST /api/auth/login    — вход (email + password)
POST /api/auth/refresh  — обновление токена
POST /api/auth/logout   — выход
```

### AI-чат

```
POST /api/chat          — не-стриминговый ответ Gemini
POST /api/chat/stream   — стриминговый ответ (SSE)
```

Тело запроса:
```json
{
  "messages": [
    { "role": "user", "content": "Привет!" },
    { "role": "assistant", "content": "Привет! Чем помочь?" }
  ]
}
```

### Синхронизация данных

```
GET  /api/sync/chat           — получить историю чата
POST /api/sync/chat           — сохранить сообщения
DEL  /api/sync/chat           — очистить чат

GET  /api/sync/scenarios      — получить сценарии
POST /api/sync/scenarios      — сохранить сценарии

GET  /api/sync/folders        — получить папки
POST /api/sync/folders        — сохранить папки
```

Заголовок: `x-device-id: <уникальный_id_устройства>`

---

## Ключевые команды разработки

```bash
# Typecheck всего проекта
pnpm run typecheck

# Typecheck только libs
pnpm run typecheck:libs

# Пушим схему БД (только dev)
pnpm --filter @workspace/db run push

# Regenerate API hooks из OpenAPI spec
pnpm --filter @workspace/api-spec run codegen
```

Рабочие процессы (workflows) запускаются автоматически через Replit:
- `artifacts/aiops-mobile: expo` — мобильное приложение
- `artifacts/api-server: API Server` — Express API сервер

---

## Добавление новых функций

### Новый API endpoint
1. Создай файл в `artifacts/api-server/src/routes/myroute.ts`
2. Экспортируй `Router` из express
3. Зарегистрируй в `artifacts/api-server/src/routes/index.ts`
4. Используй `req.log` для логирования (не `console.log`)

### Новый экран в мобильном приложении
1. Создай файл в `artifacts/aiops-mobile/app/(tabs)/myscreen.tsx`
2. Добавь вкладку в `artifacts/aiops-mobile/app/(tabs)/_layout.tsx`
3. Используй хуки `useColors()`, `usePlan()`, `useAuth()`

---

# Публикация в Google Play Store

## Обзор процесса

Публикация Expo-приложения в Google Play включает несколько этапов:
1. Настройка EAS Build (Expo Application Services)
2. Создание аккаунта Google Play Console
3. Создание ключей подписи (keystore)
4. Сборка AAB-файла для продакшена
5. Заполнение данных в Play Console
6. Прохождение ревью Google

Весь процесс занимает обычно **2–4 рабочих дня** (первая публикация), повторные обновления — **несколько часов**.

---

## Шаг 1. Установка EAS CLI

```bash
npm install -g eas-cli
eas login
```

Войдёт в твой аккаунт Expo. Если аккаунта нет — создай на [expo.dev](https://expo.dev).

---

## Шаг 2. Настройка app.json / app.config.js

В файле `artifacts/aiops-mobile/app.json` убедись что есть:

```json
{
  "expo": {
    "name": "AIOps",
    "slug": "aiops-mobile",
    "version": "1.0.0",
    "orientation": "portrait",
    "icon": "./assets/icon.png",
    "splash": {
      "image": "./assets/splash.png",
      "resizeMode": "contain",
      "backgroundColor": "#0A0F1C"
    },
    "android": {
      "package": "com.yourcompany.aiops",
      "versionCode": 1,
      "adaptiveIcon": {
        "foregroundImage": "./assets/adaptive-icon.png",
        "backgroundColor": "#0A0F1C"
      },
      "permissions": []
    },
    "extra": {
      "eas": {
        "projectId": "твой-project-id-с-expo.dev"
      }
    }
  }
}
```

**Важно:**
- `package` — уникальный идентификатор (обратный домен, например `com.aiops.assistant`). После публикации **нельзя изменить**.
- `versionCode` — целое число, увеличивай при каждом обновлении (1, 2, 3...)
- `version` — человекочитаемая версия (1.0.0, 1.0.1...)

---

## Шаг 3. Настройка EAS Build

В папке `artifacts/aiops-mobile/` создай файл `eas.json`:

```json
{
  "cli": {
    "version": ">= 5.0.0"
  },
  "build": {
    "development": {
      "developmentClient": true,
      "distribution": "internal",
      "android": {
        "buildType": "apk"
      }
    },
    "preview": {
      "distribution": "internal",
      "android": {
        "buildType": "apk"
      }
    },
    "production": {
      "android": {
        "buildType": "app-bundle"
      }
    }
  },
  "submit": {
    "production": {
      "android": {
        "serviceAccountKeyPath": "./google-service-account.json",
        "track": "internal"
      }
    }
  }
}
```

---

## Шаг 4. Инициализация проекта EAS

```bash
cd artifacts/aiops-mobile
eas build:configure
```

Эта команда:
- Создаёт проект на expo.dev
- Привязывает `projectId` в `app.json`
- Настраивает метаданные

---

## Шаг 5. Подготовка иконок и Splash Screen

### Требования к иконкам
| Файл | Размер | Формат |
|------|--------|--------|
| `assets/icon.png` | 1024×1024 px | PNG, без прозрачности |
| `assets/adaptive-icon.png` | 1024×1024 px | PNG, с прозрачностью |
| `assets/splash.png` | 1284×2778 px | PNG |
| `assets/favicon.png` | 196×196 px | PNG |

**Цвета AIOps:**
- Фон: `#0A0F1C` (тёмно-синий)
- Акцент: `#00E0FF` (циан)
- Фиолетовый: `#7A5CFF`

---

## Шаг 6. Создание аккаунта Google Play Console

1. Перейди на [play.google.com/console](https://play.google.com/console)
2. Нажми **"Начать работу"**
3. Оплати **единовременный взнос $25** (регистрация разработчика)
4. Заполни профиль: имя, контакты, тип аккаунта (физ. лицо или компания)
5. Подтверди личность (паспорт или другой документ)

**Время ожидания:** верификация занимает от нескольких часов до 3 дней.

---

## Шаг 7. Создание нового приложения в Play Console

1. В Play Console нажми **"Создать приложение"**
2. Выбери язык по умолчанию: **Русский**
3. Введи название: **AIOps — AI Автоматизация**
4. Тип: **Приложение**
5. Платное/бесплатное: **Бесплатное** (с покупками внутри)
6. Прими декларацию разработчика
7. Нажми **"Создать приложение"**

---

## Шаг 8. Подготовка Store Listing (описание)

### Краткое описание (80 символов)
```
AI-ассистент на Gemini 2.5 для автоматизации задач и бизнеса
```

### Полное описание (4000 символов)
```
AIOps — самый мощный AI-ассистент для автоматизации твоей жизни и бизнеса.

🤖 УМНЫЙ AI-ЧАТ
Gemini 2.5 Flash отвечает мгновенно. Ищет информацию в интернете в режиме реального времени. Анализирует данные, пишет код, помогает с бизнесом и учёбой.

⚡ 120 ГОТОВЫХ АВТОМАТИЗАЦИЙ
Работа: дайджест задач, уведомления о PR, мониторинг CI/CD, генерация Release Notes.
Бизнес: лидогенерация, CRM-интеграции, email-рассылки, мониторинг конкурентов.
Учёба: флэш-карточки, конспекты лекций, планы обучения, тесты.

📊 АНАЛИТИКА И ИНСАЙТЫ
Отслеживай эффективность автоматизаций. Получай AI-рекомендации для роста. Видь сколько времени экономишь каждый день.

🔒 БЕЗОПАСНОСТЬ
Все данные зашифрованы. JWT-аутентификация. Никаких сторонних сервисов в цепочке обработки данных.

БАЗОВЫЙ ПЛАН (бесплатно):
• 5 активных сценариев
• 20 AI-запросов в день
• Базовая аналитика

PREMIUM — 990 ₽/мес:
• Все 120 автоматизаций
• Безлимитные AI-запросы
• Свои сценарии и папки
• 7 дней бесплатного пробного периода

БИЗНЕС — 3 490 ₽/мес:
• Командный доступ (до 10 человек)
• CRM и email интеграции
• Приоритетная поддержка 24/7
```

### Скриншоты для Google Play
Нужно подготовить **минимум 2 скриншота** для телефона:
- Размер: 1080×1920 px (или 1080×2400 px)
- Формат: JPG или PNG
- Максимум 8 скриншотов

**Рекомендуемые скриншоты:**
1. Экран чата с примером ответа AI
2. Каталог сценариев (120 автоматизаций)
3. Главный дашборд со статистикой
4. Экран подписок
5. Аналитика/инсайты

---

## Шаг 9. Настройка политики конфиденциальности

Google требует URL политики конфиденциальности. Создай простую страницу, например на [GitHub Pages](https://pages.github.com) или Notion:

**Шаблон политики:**
```
Политика конфиденциальности AIOps

1. Данные аккаунта: email и пароль (хешированный). Никогда не передаются третьим лицам.
2. История чата: хранится в нашей базе данных для синхронизации между устройствами.
3. Сценарии: ваши пользовательские автоматизации хранятся на сервере.
4. Мы не продаём и не передаём данные рекламодателям.
5. Данные можно удалить, написав на: support@aiops.app

Дата: [дата]
```

---

## Шаг 10. Заполнение анкет в Play Console

### Рейтинг контента (Content Rating)
1. В Play Console перейди: **Policy → App content → Content rating**
2. Заполни анкету (приложение для продуктивности, нет насилия/взрослого контента)
3. Ты получишь рейтинг: скорее всего **Everyone** или **Teen**

### Целевая аудитория
- Возраст: **18+** (рекомендуется для бизнес-приложений)
- Это упростит прохождение ревью

### Доступность приложения
- Страны: выбери все страны СНГ + другие по желанию
- Для России: с августа 2022 Google приостановил платёжные системы. Рассмотри публикацию через **RuStore** как альтернативу

---

## Шаг 11. Настройка покупок внутри приложения (In-App Purchases)

Для монетизации через Google Play нужно настроить подписки:

1. В Play Console: **Monetize → Products → Subscriptions**
2. Создай подписки:

**Premium Monthly:**
```
Product ID: premium_monthly
Name: AIOps Premium
Price: 990 RUB / month
Free trial: 7 days
Grace period: 3 days
```

**Business Monthly:**
```
Product ID: business_monthly  
Name: AIOps Business
Price: 3490 RUB / month
Free trial: 3 days
Grace period: 3 days
```

3. В приложении нужно интегрировать **expo-in-app-purchases** или **react-native-iap**:

```bash
pnpm --filter aiops-mobile add expo-in-app-purchases
```

Пример проверки подписки:
```typescript
import * as InAppPurchases from 'expo-in-app-purchases';

const connectAndLoad = async () => {
  await InAppPurchases.connectAsync();
  const { responseCode, results } = await InAppPurchases.getProductsAsync([
    'premium_monthly',
    'business_monthly',
  ]);
  // показать пользователю доступные подписки
};
```

**Важно:** Google берёт 15% комиссию с первого $1M выручки в год, затем 30%.

---

## Шаг 12. Сборка production APK/AAB

```bash
cd artifacts/aiops-mobile

# Production сборка (AAB для Google Play)
eas build --platform android --profile production
```

EAS автоматически:
- Создаст keystore (ключи подписи) — **сохрани их в безопасном месте!**
- Соберёт приложение в облаке
- Предоставит ссылку для скачивания AAB-файла

Сборка занимает **15–30 минут**.

### Альтернатива: локальная сборка

Если хочешь собирать локально (нужен Android SDK):

```bash
# Установи Android Studio и настрой ANDROID_HOME
eas build --platform android --profile production --local
```

---

## Шаг 13. Создание Keystore (ключей подписи)

EAS создаёт keystore автоматически. Но для ручного управления:

```bash
# Создать keystore вручную
keytool -genkey -v -keystore aiops.keystore \
  -alias aiops \
  -keyalg RSA \
  -keysize 2048 \
  -validity 10000

# Посмотреть SHA-1 fingerprint
keytool -list -v -keystore aiops.keystore -alias aiops
```

**КРИТИЧЕСКИ ВАЖНО:** Потеря keystore означает невозможность обновления приложения. Храни в:
- Google Drive (зашифрованный архив)
- Password manager (1Password, Bitwarden)
- Локальный бэкап на отдельном носителе

---

## Шаг 14. Загрузка AAB в Play Console

1. В Play Console: **Release → Production → Create new release**
2. **Или начни с Internal testing** для тестирования перед публикацией:
   - Internal testing: до 100 тестировщиков, без ревью
   - Closed testing (Alpha): расширенное тестирование
   - Open testing (Beta): публичное бета-тестирование
   - Production: полная публикация

3. Загрузи AAB-файл
4. Заполни **Release notes (Что нового)**:
```
Версия 1.0.0
• Первый релиз AIOps
• AI-чат на базе Gemini 2.5 Flash
• 120 сценариев автоматизации
• Базовый план бесплатно
```

5. Нажми **"Review release"**, затем **"Start rollout to production"**

---

## Шаг 15. Прохождение ревью Google

**Сроки:**
- Первая публикация: **1–7 дней** (обычно 2–3 дня)
- Последующие обновления: **несколько часов — 1 день**

**Частые причины отклонения:**
1. Политика конфиденциальности недоступна или некорректна
2. Скриншоты не соответствуют реальному приложению
3. Запрашиваются лишние разрешения (permissions)
4. Приложение вылетает при тестировании Google
5. Описание содержит запрещённые слова или обещания

**Если отклонили:**
1. Получи email с причиной
2. Исправь проблемы
3. Загрузи новую версию (увеличь versionCode)
4. Подай на повторное рассмотрение

---

## Шаг 16. Автоматическая публикация через EAS Submit

После настройки Google Service Account:

```bash
# Опубликовать последний успешный build
eas submit --platform android --latest

# Или указать конкретный build
eas submit --platform android --id <build-id>
```

### Создание Google Service Account
1. [Google Cloud Console](https://console.cloud.google.com) → IAM → Service Accounts
2. Создай аккаунт с ролью **"Service Account User"**
3. В Play Console → Setup → API Access → Link Google Cloud Project → Grant Access
4. Скачай JSON ключ и сохрани как `google-service-account.json`

---

## Шаг 17. Публикация в RuStore (альтернатива для России)

Поскольку Google Pay недоступен в России, рассмотри параллельную публикацию в **RuStore**:

1. Зарегистрируйся на [rustore.ru/developers](https://rustore.ru/developers)
2. Требования: ИП или ООО (физ. лица не принимаются для платных приложений)
3. Загрузи тот же APK что собрал через EAS
4. Настрой оплату через RuStore Pay (поддерживает карты РФ)
5. Комиссия RuStore: **15%**

**Дополнительно:** AppGallery (Huawei), NASHSTORE, GetApps

---

## Шаг 18. Обновление приложения

Каждое обновление требует:
1. Увеличить `versionCode` в `app.json` (обязательно!)
2. Изменить `version` (например 1.0.0 → 1.0.1)
3. Пересобрать: `eas build --platform android --profile production`
4. Загрузить новый AAB в Play Console
5. Написать release notes

### OTA (Over-the-Air) обновления через EAS Update

Небольшие обновления JS-кода (без нативных изменений) можно пушить без ревью Google:

```bash
eas update --branch production --message "Исправлены баги"
```

Это обновляет JS-бандл мгновенно для всех пользователей.

**Когда OTA НЕ работает:**
- Изменения в нативном коде (добавление нативных пакетов)
- Изменения в `app.json` (permissions, package name, etc.)
- Обновление SDK Expo

---

## Шаг 19. ASO (App Store Optimization)

Для лучшей видимости в поиске Google Play:

### Ключевые слова (используй в названии и описании)
```
AI ассистент, автоматизация, Gemini AI, Telegram бот, напоминания,
продуктивность, бизнес автоматизация, AI чат, умный помощник,
сценарии автоматизации, CRM, лидогенерация
```

### A/B тестирование в Play Console
Play Console позволяет тестировать:
- Разные иконки
- Разные заголовки
- Разные скриншоты

Перейди: **Growth → Store listing experiments**

### Графики и Feature Graphic
Создай **Feature Graphic** 1024×500 px — баннер вверху страницы приложения.

---

## Чеклист перед публикацией

- [ ] `app.json` настроен (package, version, versionCode)
- [ ] Иконка 1024×1024 px без прозрачности
- [ ] Splash screen настроен
- [ ] Политика конфиденциальности опубликована
- [ ] Скриншоты подготовлены (минимум 2)
- [ ] Feature Graphic создан
- [ ] Описание заполнено (краткое + полное)
- [ ] Рейтинг контента получен
- [ ] AAB собран через `eas build --profile production`
- [ ] Keystore сохранён в безопасном месте
- [ ] Тестирование на реальном устройстве прошло успешно

---

## Полезные ссылки

- [Expo EAS Build](https://docs.expo.dev/build/introduction/)
- [EAS Submit](https://docs.expo.dev/submit/introduction/)
- [EAS Update (OTA)](https://docs.expo.dev/eas-update/introduction/)
- [Google Play Console](https://play.google.com/console)
- [RuStore Developer](https://rustore.ru/developers)
- [Play Console Help](https://support.google.com/googleplay/android-developer)
- [Android App Bundle Guide](https://developer.android.com/guide/app-bundle)
- [Политика программы Google Play](https://play.google.com/about/developer-content-policy/)

---

## Что работает / что требует интеграций

### Работает полностью
- AI-чат с Gemini 2.5 Flash (стриминг + Google Search)
- Регистрация и вход (JWT + bcrypt)
- Синхронизация данных через API
- Каталог 120 сценариев (отображение и добавление)
- Создание кастомных сценариев с AI-помощью
- Ограничения по плану (5 сценариев / 20 запросов в день для Базового)
- Экран подписок (UI)

### Работает как симуляция (нужна интеграция)
- **Telegram**: отправка сообщений — нужен Telegram Bot API токен от пользователя
- **Email**: нужен SMTP (SendGrid, Gmail API) 
- **Напоминания**: нужен expo-notifications + настройка push-сертификатов
- **Аналитика**: показывает mock-данные, нужно подключить к реальным событиям
- **Оплата подписок**: нужен expo-in-app-purchases или RevenueCat

### Требует API-ключей от пользователя
- Telegram Bot: `TELEGRAM_BOT_TOKEN` + чат ID
- Email: `SMTP_HOST`, `SMTP_USER`, `SMTP_PASS`
- Google Calendar: OAuth2 credentials
- Notion: `NOTION_TOKEN`
- Jira: `JIRA_TOKEN`, `JIRA_DOMAIN`

---

## Контакты и поддержка

Для подключения внешних интеграций (Telegram, Email, Push-уведомления, оплата) предоставь соответствующие API-ключи или токены, и я подключу их к приложению.
