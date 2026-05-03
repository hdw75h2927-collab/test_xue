import AsyncStorage from "@react-native-async-storage/async-storage";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "@/hooks/useColors";
import { useDeviceId } from "@/hooks/useDeviceId";
import { usePlan } from "@/hooks/usePlan";

type TabId = "premium" | "my" | "work" | "study";

interface CatalogItem {
  id: string;
  tab: "premium" | "work" | "study";
  name: string;
  trigger: string;
  action: string;
}

interface CustomFolder {
  id: string;
  name: string;
  color: string;
  icon: string;
  expanded: boolean;
}

interface MyScenario {
  id: string;
  name: string;
  trigger: string;
  action: string;
  enabled: boolean;
  runs: number;
  folderId?: string;
  fromTab?: "premium" | "work" | "study";
}

const TABS: { id: TabId; label: string; icon: string }[] = [
  { id: "premium", label: "Premium", icon: "star" },
  { id: "my", label: "Мои", icon: "heart" },
  { id: "work", label: "Работа", icon: "briefcase" },
  { id: "study", label: "Учёба", icon: "book" },
];

const TAB_COLORS: Record<TabId, string> = {
  premium: "#00E0FF",
  my: "#7A5CFF",
  work: "#00E5A0",
  study: "#FFB800",
};

const FOLDER_COLORS = ["#00E0FF", "#7A5CFF", "#00E5A0", "#FFB800", "#FF4444", "#FF6B35"];
const FOLDER_ICONS = ["folder", "briefcase", "book", "zap", "star", "heart", "home", "code"];

const PREMIUM: CatalogItem[] = [
  { id: "p1", tab: "premium", name: "Лидогенерация через Telegram", trigger: "Новое сообщение с ключевым словом", action: "Создать карточку лида в CRM" },
  { id: "p2", tab: "premium", name: "Автоответ на заявки 24/7", trigger: "Входящее сообщение", action: "Отправить приветственный скрипт" },
  { id: "p3", tab: "premium", name: "Еженедельный P&L отчёт", trigger: "Каждую пятницу в 18:00", action: "Сформировать и отправить отчёт" },
  { id: "p4", tab: "premium", name: "Мониторинг конкурентов", trigger: "Каждый день в 09:00", action: "Проанализировать цены и офферы" },
  { id: "p5", tab: "premium", name: "Прогревающая email-серия", trigger: "Новый подписчик", action: "Запустить 5-дневную серию писем" },
  { id: "p6", tab: "premium", name: "Уведомление о новой заявке", trigger: "Форма заполнена на сайте", action: "Уведомить менеджера в Telegram" },
  { id: "p7", tab: "premium", name: "Анализ тональности отзывов", trigger: "Новый отзыв на платформе", action: "AI-классификация + уведомление" },
  { id: "p8", tab: "premium", name: "Автогенерация КП", trigger: "Запрос от клиента", action: "Сгенерировать коммерческое предложение" },
  { id: "p9", tab: "premium", name: "Напоминание о неотвеченных заявках", trigger: "Заявка без ответа 24ч", action: "Уведомить ответственного менеджера" },
  { id: "p10", tab: "premium", name: "Сегментация клиентской базы", trigger: "Каждое воскресенье", action: "AI-группировка по поведению" },
  { id: "p11", tab: "premium", name: "Автопубликация кейсов", trigger: "Каждый вторник в 12:00", action: "Опубликовать кейс в соцсетях" },
  { id: "p12", tab: "premium", name: "Мониторинг упоминаний бренда", trigger: "Любое упоминание в сети", action: "Уведомление + реестр" },
  { id: "p13", tab: "premium", name: "Сводка продаж за день", trigger: "Каждый день в 20:00", action: "Краткий отчёт по выручке" },
  { id: "p14", tab: "premium", name: "Уведомление об оплате", trigger: "Платёж поступил", action: "Поздравление клиенту + запись в CRM" },
  { id: "p15", tab: "premium", name: "Контроль дедлайнов сделок", trigger: "Сделка без активности 3 дня", action: "Напомнить менеджеру и клиенту" },
  { id: "p16", tab: "premium", name: "Отчёт для инвестора", trigger: "1-е число месяца", action: "Сформировать инвест-дайджест" },
  { id: "p17", tab: "premium", name: "Прогноз выручки на месяц", trigger: "15-е число месяца", action: "AI-прогноз на основе воронки" },
  { id: "p18", tab: "premium", name: "Напоминание о встрече", trigger: "За 1 час до встречи", action: "Отправить напоминание участникам" },
  { id: "p19", tab: "premium", name: "Онбординг новых клиентов", trigger: "Новый клиент в CRM", action: "Запустить 7-дневную серию" },
  { id: "p20", tab: "premium", name: "Мониторинг NPS", trigger: "30 дней с покупки", action: "Отправить NPS-опрос" },
  { id: "p21", tab: "premium", name: "Эскалация тикетов поддержки", trigger: "Тикет открыт более 48ч", action: "Передать старшему менеджеру" },
  { id: "p22", tab: "premium", name: "Генерация описаний продуктов", trigger: "Новый товар добавлен", action: "AI-генерация SEO-описания" },
  { id: "p23", tab: "premium", name: "Сводка активности команды", trigger: "Каждую пятницу в 17:00", action: "Краткий командный отчёт" },
  { id: "p24", tab: "premium", name: "Анализ воронки продаж", trigger: "Каждый понедельник", action: "Визуализация узких мест" },
  { id: "p25", tab: "premium", name: "Автоматизация счетов-фактур", trigger: "Заказ подтверждён", action: "Выставить счёт и отправить клиенту" },
  { id: "p26", tab: "premium", name: "CEO-брифинг дня", trigger: "Каждый день в 08:00", action: "Дайджест ключевых метрик" },
  { id: "p27", tab: "premium", name: "Follow-up после встречи", trigger: "Встреча завершена", action: "Автоматически отправить summary" },
  { id: "p28", tab: "premium", name: "Мониторинг позиций в поиске", trigger: "Каждую среду", action: "Отчёт по SEO-позициям" },
  { id: "p29", tab: "premium", name: "Генерация постов для соцсетей", trigger: "Каждый день в 10:00", action: "Создать контент-план на неделю" },
  { id: "p30", tab: "premium", name: "Напоминание о продлении подписки", trigger: "За 7 дней до истечения", action: "Письмо + скидка клиенту" },
  { id: "p31", tab: "premium", name: "Создание задач из почты", trigger: "Новое письмо с задачей", action: "Создать задачу в Jira / Notion" },
  { id: "p32", tab: "premium", name: "Сводка рекламных кампаний", trigger: "Каждый день в 09:00", action: "Отчёт по расходам и конверсиям" },
  { id: "p33", tab: "premium", name: "Автоответ в нерабочее время", trigger: "Сообщение после 19:00", action: "Шаблонный ответ + очередь" },
  { id: "p34", tab: "premium", name: "Уведомление при превышении бюджета", trigger: "Расход >80% бюджета", action: "Алерт + пауза рекламы" },
  { id: "p35", tab: "premium", name: "Сегментация по активности", trigger: "Каждое воскресенье", action: "Разделить: активные / спящие" },
  { id: "p36", tab: "premium", name: "Автоматический A/B тест", trigger: "Новая кампания запущена", action: "Распределить трафик 50/50" },
  { id: "p37", tab: "premium", name: "Парсинг вакансий конкурентов", trigger: "Каждый понедельник", action: "Анализ трендов найма" },
  { id: "p38", tab: "premium", name: "Экспорт данных в Sheets", trigger: "Конец месяца", action: "Выгрузить аналитику в Google Sheets" },
  { id: "p39", tab: "premium", name: "Сделка закрыта — поздравление", trigger: "Статус сделки = Закрыта", action: "Поздравить команду в Telegram" },
  { id: "p40", tab: "premium", name: "Контроль KPI сотрудников", trigger: "Конец рабочей недели", action: "Сравнить показатели с планом" },
];

const WORK: CatalogItem[] = [
  { id: "w1", tab: "work", name: "Утренний дайджест задач", trigger: "Каждый день в 08:00", action: "Сводка задач на день из Jira / Notion" },
  { id: "w2", tab: "work", name: "Напоминание о митинге", trigger: "За 10 минут до встречи", action: "Пуш с повесткой дня" },
  { id: "w3", tab: "work", name: "Задачи из письма", trigger: "Новое письмо с задачей", action: "Создать задачи в Trello / Notion" },
  { id: "w4", tab: "work", name: "Ежедневный стендап", trigger: "Каждый день в 09:30", action: "Запросить апдейты от команды" },
  { id: "w5", tab: "work", name: "Напоминание о дедлайне", trigger: "За 24 часа до срока", action: "Уведомить ответственного" },
  { id: "w6", tab: "work", name: "Итоги рабочего дня", trigger: "Каждый день в 18:30", action: "Сводка выполненных задач" },
  { id: "w7", tab: "work", name: "Уведомление о новом PR", trigger: "Pull Request открыт", action: "Сообщить команде в Telegram" },
  { id: "w8", tab: "work", name: "Трекинг рабочего времени", trigger: "Начало работы", action: "Запустить таймер, записать в журнал" },
  { id: "w9", tab: "work", name: "Еженедельная сводка по Jira", trigger: "Каждый понедельник в 09:00", action: "Отчёт: выполнено / в работе / заблокировано" },
  { id: "w10", tab: "work", name: "Сбой CI/CD", trigger: "Сборка упала", action: "Уведомить команду + создать задачу" },
  { id: "w11", tab: "work", name: "Отчёт о деплое", trigger: "Деплой завершён", action: "Сообщить в чат + записать версию" },
  { id: "w12", tab: "work", name: "Напоминание о Code Review", trigger: "PR открыт более 4 часов", action: "Напомнить ревьюеру" },
  { id: "w13", tab: "work", name: "Мониторинг доступности", trigger: "Сервис недоступен", action: "Алерт + создать incident" },
  { id: "w14", tab: "work", name: "Генерация Release Notes", trigger: "Тег создан в репозитории", action: "AI-генерация заметок о выпуске" },
  { id: "w15", tab: "work", name: "Алерт по ошибкам", trigger: "Error rate > 1%", action: "Уведомить дежурного разработчика" },
  { id: "w16", tab: "work", name: "Ежедневные метрики", trigger: "Каждый день в 09:00", action: "Отчёт по DAU / MAU / ошибкам" },
  { id: "w17", tab: "work", name: "Сортировка входящей почты", trigger: "Новое письмо", action: "AI-классификация по категориям" },
  { id: "w18", tab: "work", name: "Синхронизация задач", trigger: "Задача обновлена в Jira", action: "Обновить в Notion и Trello" },
  { id: "w19", tab: "work", name: "Уведомление о новом баге", trigger: "Баг создан в трекере", action: "Уведомить команду + назначить приоритет" },
  { id: "w20", tab: "work", name: "Генерация технического задания", trigger: "Запрос от PM", action: "AI-генерация ТЗ на основе описания" },
  { id: "w21", tab: "work", name: "Проверка качества кода", trigger: "Коммит отправлен", action: "Запустить линтер + отчёт" },
  { id: "w22", tab: "work", name: "Сводка по открытым тикетам", trigger: "Каждый день в 10:00", action: "Топ-5 самых старых тикетов" },
  { id: "w23", tab: "work", name: "Задача из Slack", trigger: "Сообщение с реакцией 🔖", action: "Создать задачу в Jira" },
  { id: "w24", tab: "work", name: "Трекинг изменений конфига", trigger: "Конфиг изменён", action: "Записать в журнал + уведомить" },
  { id: "w25", tab: "work", name: "Напоминание о ретроспективе", trigger: "Конец спринта", action: "Собрать фидбек от команды" },
  { id: "w26", tab: "work", name: "Генерация Changelog", trigger: "Релиз подготовлен", action: "AI-составление списка изменений" },
  { id: "w27", tab: "work", name: "Мониторинг производительности API", trigger: "P95 латентность > 500мс", action: "Алерт инфраструктурной команде" },
  { id: "w28", tab: "work", name: "Архивация старых задач", trigger: "Задача 30 дней без активности", action: "Переместить в архив" },
  { id: "w29", tab: "work", name: "Напоминание о планировании спринта", trigger: "За день до начала", action: "Собрать команду на планирование" },
  { id: "w30", tab: "work", name: "Истечение SSL-сертификата", trigger: "За 30 дней до истечения", action: "Уведомить DevOps-команду" },
  { id: "w31", tab: "work", name: "Генерация тест-кейсов", trigger: "Новая задача создана", action: "AI-генерация тест-кейсов" },
  { id: "w32", tab: "work", name: "Напоминание о резервном копировании", trigger: "Каждое воскресенье в 02:00", action: "Запустить бэкап + уведомить" },
  { id: "w33", tab: "work", name: "Мониторинг использования ресурсов", trigger: "CPU / RAM > 85%", action: "Алерт + автомасштабирование" },
  { id: "w34", tab: "work", name: "Еженедельный отчёт безопасности", trigger: "Каждый понедельник в 08:00", action: "Сводка уязвимостей и инцидентов" },
  { id: "w35", tab: "work", name: "Напоминание о заполнении отчёта", trigger: "Каждую пятницу в 16:00", action: "Напомнить сотрудникам" },
  { id: "w36", tab: "work", name: "Технический долг", trigger: "Каждый понедельник", action: "Отчёт по нерешённым tech-debt задачам" },
  { id: "w37", tab: "work", name: "Уведомление о завершении сборки", trigger: "Build завершён", action: "Сообщить в Slack / Telegram" },
  { id: "w38", tab: "work", name: "Задача при упоминании", trigger: "Упоминание в комментарии", action: "Создать задачу автоматически" },
  { id: "w39", tab: "work", name: "Комментарий в PR", trigger: "Новый комментарий в PR", action: "Уведомить автора" },
  { id: "w40", tab: "work", name: "Напоминание о документации", trigger: "Feature флаг активирован", action: "Создать задачу на документирование" },
];

const STUDY: CatalogItem[] = [
  { id: "s1", tab: "study", name: "Ежедневное напоминание об учёбе", trigger: "Каждый день в 19:00", action: "Уведомление с планом занятий" },
  { id: "s2", tab: "study", name: "Флэш-карточки по теме", trigger: "По запросу", action: "Генерация 10 карточек AI" },
  { id: "s3", tab: "study", name: "Краткое изложение статьи", trigger: "Ссылка отправлена в чат", action: "AI-краткое изложение за 30 сек" },
  { id: "s4", tab: "study", name: "Напоминание о дедлайне сдачи", trigger: "За 3 дня до срока", action: "Пуш + задачи на подготовку" },
  { id: "s5", tab: "study", name: "Персональный план обучения", trigger: "Новая цель создана", action: "AI генерирует 30-дневный план" },
  { id: "s6", tab: "study", name: "Тест по пройденному материалу", trigger: "После завершения темы", action: "5 вопросов для самопроверки" },
  { id: "s7", tab: "study", name: "Дайджест новостей по теме", trigger: "Каждое утро в 08:00", action: "Топ-5 публикаций по интересам" },
  { id: "s8", tab: "study", name: "Интервальное повторение", trigger: "По расписанию Anki", action: "Напоминание о повторении тем" },
  { id: "s9", tab: "study", name: "Объяснение сложной темы", trigger: "По запросу", action: "AI объясняет простыми словами" },
  { id: "s10", tab: "study", name: "Прогресс обучения за неделю", trigger: "Каждое воскресенье", action: "Сводка: пройдено / осталось" },
  { id: "s11", tab: "study", name: "Напоминание о вебинаре", trigger: "За 30 минут до начала", action: "Уведомление + ссылка" },
  { id: "s12", tab: "study", name: "Вопросы для самопроверки", trigger: "После прочтения главы", action: "AI генерирует 5 вопросов" },
  { id: "s13", tab: "study", name: "Поиск материалов по теме", trigger: "По запросу", action: "AI ищет лучшие источники" },
  { id: "s14", tab: "study", name: "Конспект лекции", trigger: "Видео / аудио загружено", action: "AI создаёт структурированный конспект" },
  { id: "s15", tab: "study", name: "Перевод и объяснение термина", trigger: "Термин отправлен в чат", action: "AI объясняет + примеры" },
  { id: "s16", tab: "study", name: "Дедлайн домашнего задания", trigger: "За 2 часа до срока", action: "Финальное напоминание" },
  { id: "s17", tab: "study", name: "Генерация плана эссе", trigger: "Тема эссе введена", action: "AI создаёт структуру + тезисы" },
  { id: "s18", tab: "study", name: "Новые курсы по теме", trigger: "Каждую неделю", action: "Мониторинг Coursera / Udemy" },
  { id: "s19", tab: "study", name: "Напоминание об экзамене", trigger: "За 7 дней до экзамена", action: "Создать план подготовки" },
  { id: "s20", tab: "study", name: "Создание ментальной карты", trigger: "По запросу", action: "AI строит mind-map по теме" },
  { id: "s21", tab: "study", name: "Список литературы", trigger: "Тема исследования введена", action: "AI генерирует библиографию" },
  { id: "s22", tab: "study", name: "Напоминание о групповом проекте", trigger: "За 5 дней до дедлайна", action: "Уведомить всех участников" },
  { id: "s23", tab: "study", name: "Краткий пересказ книги", trigger: "Название книги в чат", action: "AI: ключевые идеи за 5 минут" },
  { id: "s24", tab: "study", name: "Практические примеры", trigger: "По запросу", action: "AI подбирает реальные кейсы" },
  { id: "s25", tab: "study", name: "Новые статьи по теме", trigger: "Каждый день в 07:00", action: "Мониторинг arXiv / Habr" },
  { id: "s26", tab: "study", name: "Напоминание о конференции", trigger: "За 1 день до начала", action: "Повестка + ссылка" },
  { id: "s27", tab: "study", name: "Практические задания", trigger: "После теоретического блока", action: "AI генерирует 3 задачи" },
  { id: "s28", tab: "study", name: "Анализ ошибок в тесте", trigger: "Тест пройден", action: "AI объясняет ошибки и почему" },
  { id: "s29", tab: "study", name: "Словарь терминов", trigger: "Новая тема начата", action: "AI создаёт глоссарий" },
  { id: "s30", tab: "study", name: "YouTube-каналы по теме", trigger: "По запросу", action: "AI рекомендует топ-5 каналов" },
  { id: "s31", tab: "study", name: "Напоминание о подкасте", trigger: "Каждую среду в 20:00", action: "Ссылка на обновлённый подкаст" },
  { id: "s32", tab: "study", name: "Кейсы для практики", trigger: "Раз в неделю", action: "AI подбирает реальные бизнес-кейсы" },
  { id: "s33", tab: "study", name: "Стипендии и гранты", trigger: "Каждый месяц", action: "Мониторинг открытых конкурсов" },
  { id: "s34", tab: "study", name: "Саморефлексия недели", trigger: "Каждое воскресенье в 21:00", action: "Вопросы для анализа прогресса" },
  { id: "s35", tab: "study", name: "Резюме по изученной теме", trigger: "Тема изучена", action: "AI создаёт одностраничное резюме" },
  { id: "s36", tab: "study", name: "Открытые курсы", trigger: "По запросу", action: "Поиск бесплатных курсов" },
  { id: "s37", tab: "study", name: "Анализ прогресса за неделю", trigger: "Каждое воскресенье в 20:00", action: "Сводка: часов / тем / результатов" },
  { id: "s38", tab: "study", name: "План чтения на месяц", trigger: "1-е число месяца", action: "AI составляет список книг" },
  { id: "s39", tab: "study", name: "Поиск ментора", trigger: "Запрос на ментора", action: "Поиск в LinkedIn / сообществах" },
  { id: "s40", tab: "study", name: "Напоминание о саморазвитии", trigger: "Каждый день в 07:30", action: "Мотивационная цитата + 1 совет" },
];

const CATALOG: Record<string, CatalogItem[]> = { premium: PREMIUM, work: WORK, study: STUDY };

const API_BASE = Platform.OS === "web" ? "" : (process.env.EXPO_PUBLIC_DOMAIN ? `https://${process.env.EXPO_PUBLIC_DOMAIN}` : "");

export default function ScenariosScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const deviceId = useDeviceId();
  const { plan, limits } = usePlan();
  const isFree = plan === "free";
  const [activeTab, setActiveTab] = useState<TabId>(isFree ? "my" : "premium");
  const [myScenarios, setMyScenarios] = useState<MyScenario[]>([]);
  const [folders, setFolders] = useState<CustomFolder[]>([]);
  const [selectedItem, setSelectedItem] = useState<CatalogItem | null>(null);

  // New scenario modal
  const [showNewScenario, setShowNewScenario] = useState(false);
  const [newName, setNewName] = useState("");
  const [newTrigger, setNewTrigger] = useState("");
  const [newAction, setNewAction] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [newFolderId, setNewFolderId] = useState<string | undefined>();
  const [aiLoading, setAiLoading] = useState(false);

  // New folder modal
  const [showNewFolder, setShowNewFolder] = useState(false);
  const [folderName, setFolderName] = useState("");
  const [folderColor, setFolderColor] = useState(FOLDER_COLORS[0]);
  const [folderIcon, setFolderIcon] = useState(FOLDER_ICONS[0]);

  // Edit modal
  const [editScenario, setEditScenario] = useState<MyScenario | null>(null);

  // Load from DB first, fallback to AsyncStorage
  useEffect(() => {
    if (!deviceId) return;

    // Load scenarios
    fetch(`${API_BASE}/api/sync/scenarios`, { headers: { "x-device-id": deviceId } })
      .then((r) => r.ok ? r.json() : null)
      .then((rows) => {
        if (Array.isArray(rows) && rows.length > 0) {
          const mapped: MyScenario[] = rows.map((r: any) => ({
            id: r.id, name: r.name, trigger: r.trigger, action: r.action,
            enabled: r.enabled, runs: r.runs, folderId: r.folderId ?? undefined,
            fromTab: r.fromTab as any ?? undefined,
          }));
          setMyScenarios(mapped);
          AsyncStorage.setItem("aiops_my_v3", JSON.stringify(mapped));
        } else {
          AsyncStorage.getItem("aiops_my_v3").then((d) => { if (d) setMyScenarios(JSON.parse(d)); });
        }
      })
      .catch(() => {
        AsyncStorage.getItem("aiops_my_v3").then((d) => { if (d) setMyScenarios(JSON.parse(d)); });
      });

    // Load folders
    fetch(`${API_BASE}/api/sync/folders`, { headers: { "x-device-id": deviceId } })
      .then((r) => r.ok ? r.json() : null)
      .then((rows) => {
        if (Array.isArray(rows) && rows.length > 0) {
          const mapped: CustomFolder[] = rows.map((r: any) => ({
            id: r.id, name: r.name, color: r.color, icon: r.icon, expanded: true,
          }));
          setFolders(mapped);
          AsyncStorage.setItem("aiops_folders_v1", JSON.stringify(mapped));
        } else {
          AsyncStorage.getItem("aiops_folders_v1").then((d) => { if (d) setFolders(JSON.parse(d)); });
        }
      })
      .catch(() => {
        AsyncStorage.getItem("aiops_folders_v1").then((d) => { if (d) setFolders(JSON.parse(d)); });
      });
  }, [deviceId]);

  const saveMy = (list: MyScenario[]) => {
    setMyScenarios(list);
    AsyncStorage.setItem("aiops_my_v3", JSON.stringify(list));
    if (deviceId) {
      fetch(`${API_BASE}/api/sync/scenarios`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-device-id": deviceId },
        body: JSON.stringify({ scenarios: list }),
      }).catch(() => {});
    }
  };

  const saveFolders = (list: CustomFolder[]) => {
    setFolders(list);
    AsyncStorage.setItem("aiops_folders_v1", JSON.stringify(list));
    if (deviceId) {
      fetch(`${API_BASE}/api/sync/folders`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-device-id": deviceId },
        body: JSON.stringify({ folders: list }),
      }).catch(() => {});
    }
  };

  const addFromCatalog = (item: CatalogItem) => {
    if (isFree && myScenarios.length >= limits.maxScenarios) {
      setSelectedItem(null);
      router.push("/subscription");
      return;
    }
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    const s: MyScenario = { id: item.id + "_" + Date.now(), name: item.name, trigger: item.trigger, action: item.action, enabled: true, runs: 0, fromTab: item.tab };
    saveMy([s, ...myScenarios]);
    setSelectedItem(null);
  };

  const createScenario = () => {
    if (!newName.trim()) return;
    if (isFree && myScenarios.length >= limits.maxScenarios) {
      setShowNewScenario(false);
      router.push("/subscription");
      return;
    }
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    const s: MyScenario = { id: "custom_" + Date.now(), name: newName.trim(), trigger: newTrigger.trim() || "По запросу", action: newAction.trim() || "Выполнить задачу", enabled: true, runs: 0, folderId: newFolderId };
    saveMy([s, ...myScenarios]);
    setShowNewScenario(false);
    setNewName(""); setNewTrigger(""); setNewAction(""); setNewDesc(""); setNewFolderId(undefined);
  };

  const askAI = async () => {
    if (!newDesc.trim()) return;
    setAiLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: [{
            role: "user",
            content: `Помоги создать сценарий автоматизации. Вот описание: "${newDesc}".
Ответь ТОЛЬКО в формате JSON (без markdown):
{"name":"...","trigger":"...","action":"..."}
где:
- name: короткое название сценария (до 50 символов)
- trigger: событие которое запускает сценарий
- action: что происходит в результате`
          }]
        }),
      });
      if (res.ok) {
        const data = await res.json();
        const jsonMatch = data.reply.match(/\{[^}]+\}/);
        if (jsonMatch) {
          const parsed = JSON.parse(jsonMatch[0]);
          if (parsed.name) setNewName(parsed.name);
          if (parsed.trigger) setNewTrigger(parsed.trigger);
          if (parsed.action) setNewAction(parsed.action);
        }
      }
    } catch {}
    setAiLoading(false);
  };

  const createFolder = () => {
    if (!folderName.trim()) return;
    if (isFree) {
      setShowNewFolder(false);
      router.push("/subscription");
      return;
    }
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    const f: CustomFolder = { id: "folder_" + Date.now(), name: folderName.trim(), color: folderColor, icon: folderIcon, expanded: true };
    saveFolders([...folders, f]);
    setShowNewFolder(false);
    setFolderName(""); setFolderColor(FOLDER_COLORS[0]); setFolderIcon(FOLDER_ICONS[0]);
  };

  const toggleScenario = (id: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    saveMy(myScenarios.map((s) => s.id === id ? { ...s, enabled: !s.enabled } : s));
  };

  const deleteScenario = (id: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    saveMy(myScenarios.filter((s) => s.id !== id));
  };

  const toggleFolder = (id: string) => {
    saveFolders(folders.map((f) => f.id === id ? { ...f, expanded: !f.expanded } : f));
  };

  const deleteFolder = (id: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    saveMy(myScenarios.filter((s) => s.folderId !== id));
    saveFolders(folders.filter((f) => f.id !== id));
  };

  const accentColor = TAB_COLORS[activeTab];

  const renderCatalogItem = (item: CatalogItem) => (
    <Pressable
      key={item.id}
      onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); setSelectedItem(item); }}
      style={[styles.catalogCard, { backgroundColor: colors.card, borderColor: colors.border }]}
    >
      <View style={[styles.cardDot, { backgroundColor: accentColor }]} />
      <View style={{ flex: 1, gap: 4 }}>
        <Text style={[styles.cardName, { color: colors.foreground, fontFamily: "Inter_600SemiBold" }]}>{item.name}</Text>
        <View style={styles.triggerRow}>
          <Feather name="zap" size={10} color={colors.mutedForeground} />
          <Text style={[styles.triggerText, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]} numberOfLines={1}>{item.trigger}</Text>
        </View>
      </View>
      <Pressable
        onPress={() => addFromCatalog(item)}
        style={[styles.addBtn, { backgroundColor: accentColor + "22", borderColor: accentColor + "55" }]}
      >
        <Feather name="plus" size={15} color={accentColor} />
      </Pressable>
    </Pressable>
  );

  const renderMyScenario = (s: MyScenario, compact = false) => {
    const tabColor = s.fromTab ? TAB_COLORS[s.fromTab] : colors.accent;
    return (
      <Pressable
        key={s.id}
        onLongPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium); setEditScenario(s); }}
        style={[styles.myCard, { backgroundColor: colors.card, borderColor: s.enabled ? tabColor + "55" : colors.border }]}
      >
        <View style={styles.myCardTop}>
          <View style={[styles.myTabDot, { backgroundColor: tabColor }]} />
          <Text style={[styles.cardName, { color: colors.foreground, fontFamily: "Inter_600SemiBold", flex: 1 }]} numberOfLines={1}>{s.name}</Text>
          <TouchableOpacity onPress={() => toggleScenario(s.id)} style={[styles.toggle, { backgroundColor: s.enabled ? tabColor + "33" : colors.secondary }]}>
            <View style={[styles.toggleKnob, { backgroundColor: s.enabled ? tabColor : colors.mutedForeground, transform: [{ translateX: s.enabled ? 18 : 0 }] }]} />
          </TouchableOpacity>
        </View>
        <View style={styles.triggerRow}>
          <Feather name="zap" size={10} color={colors.mutedForeground} />
          <Text style={[styles.triggerText, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>{s.trigger}</Text>
        </View>
        <View style={styles.triggerRow}>
          <Feather name="arrow-right" size={10} color={colors.primary} />
          <Text style={[styles.triggerText, { color: colors.primary, fontFamily: "Inter_400Regular" }]}>{s.action}</Text>
        </View>
        <View style={styles.myCardFooter}>
          <Text style={{ color: colors.mutedForeground, fontSize: 11, fontFamily: "Inter_400Regular" }}>Запусков: {s.runs}</Text>
          <TouchableOpacity onPress={() => deleteScenario(s.id)}>
            <Feather name="trash-2" size={15} color={colors.mutedForeground} />
          </TouchableOpacity>
        </View>
      </Pressable>
    );
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      {/* Header */}
      <View style={{ paddingTop: topPad + 12, paddingHorizontal: 16, paddingBottom: 10, backgroundColor: colors.background }}>
        <View style={styles.headerRow}>
          <Text style={[styles.title, { color: colors.foreground, fontFamily: "Inter_700Bold" }]}>Сценарии</Text>
          <View style={[styles.countBadge, { backgroundColor: colors.primary + "22" }]}>
            <Text style={[styles.countText, { color: colors.primary, fontFamily: "Inter_600SemiBold" }]}>120 автоматизаций</Text>
          </View>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6, paddingBottom: 2 }}>
          {TABS.map((tab) => {
            const color = TAB_COLORS[tab.id];
            const isActive = activeTab === tab.id;
            const isLocked = isFree && tab.id === "premium";
            return (
              <Pressable
                key={tab.id}
                onPress={() => {
                  if (isLocked) { router.push("/subscription"); return; }
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  setActiveTab(tab.id);
                }}
                style={[styles.tab, { backgroundColor: isActive ? color : colors.card, borderColor: isActive ? color : colors.border, opacity: isLocked ? 0.6 : 1 }]}
              >
                <Feather name={isLocked ? "lock" : tab.icon as any} size={13} color={isActive ? "#000" : colors.mutedForeground} />
                <Text style={[styles.tabText, { color: isActive ? "#000" : colors.mutedForeground, fontFamily: isActive ? "Inter_700Bold" : "Inter_400Regular" }]}>{tab.label}</Text>
                {tab.id === "my" && myScenarios.length > 0 && (
                  <View style={[styles.tabCount, { backgroundColor: isActive ? "#00000033" : colors.accent }]}>
                    <Text style={[styles.tabCountText, { color: isActive ? "#000" : "#fff" }]}>{myScenarios.length}</Text>
                  </View>
                )}
                {isLocked && (
                  <View style={[styles.tabCount, { backgroundColor: "#FFB80033" }]}>
                    <Text style={[styles.tabCountText, { color: "#FFB800" }]}>PRO</Text>
                  </View>
                )}
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {/* Catalog tabs */}
      {activeTab !== "my" && (
        <FlatList
          data={CATALOG[activeTab]}
          keyExtractor={(i) => i.id}
          contentContainerStyle={{ padding: 14, paddingBottom: Platform.OS === "web" ? 34 + 84 : 100, gap: 10 }}
          showsVerticalScrollIndicator={false}
          ListHeaderComponent={
            <Text style={[styles.subtitle, { color: colors.mutedForeground, fontFamily: "Inter_400Regular", marginBottom: 4 }]}>
              {activeTab === "premium" ? "40 бизнес-автоматизаций • Нажми + чтобы добавить" : activeTab === "work" ? "40 рабочих сценариев" : "40 учебных сценариев"}
            </Text>
          }
          renderItem={({ item }) => renderCatalogItem(item)}
        />
      )}

      {/* My tab */}
      {activeTab === "my" && (
        <ScrollView
          contentContainerStyle={{ padding: 14, paddingBottom: Platform.OS === "web" ? 34 + 84 : 100, gap: 12 }}
          showsVerticalScrollIndicator={false}
        >
          {/* Free plan limit banner */}
          {isFree && (
            <Pressable
              onPress={() => router.push("/subscription")}
              style={[styles.freeBanner, { backgroundColor: colors.primary + "12", borderColor: colors.primary + "40" }]}
            >
              <Feather name="zap" size={14} color={colors.primary} />
              <Text style={[{ flex: 1, color: colors.mutedForeground, fontSize: 12, fontFamily: "Inter_400Regular" }]}>
                Базовый план: <Text style={{ color: colors.primary, fontFamily: "Inter_600SemiBold" }}>{myScenarios.length}/{limits.maxScenarios} сценариев</Text>. Нажми для Premium
              </Text>
              <Feather name="chevron-right" size={14} color={colors.primary} />
            </Pressable>
          )}

          {/* Action buttons */}
          <View style={{ flexDirection: "row", gap: 10 }}>
            <Pressable
              onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); setShowNewScenario(true); }}
              style={[styles.actionBtn, { backgroundColor: colors.primary, flex: 1, opacity: isFree && myScenarios.length >= limits.maxScenarios ? 0.5 : 1 }]}
            >
              <Feather name="plus" size={16} color="#000" />
              <Text style={[styles.actionBtnText, { color: "#000", fontFamily: "Inter_700Bold" }]}>Новый сценарий</Text>
            </Pressable>
            <Pressable
              onPress={() => { if (isFree) { router.push("/subscription"); return; } Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); setShowNewFolder(true); }}
              style={[styles.actionBtn, { backgroundColor: colors.card, borderColor: colors.border, borderWidth: 1, flex: 1 }]}
            >
              <Feather name={isFree ? "lock" : "folder-plus"} size={16} color={isFree ? colors.mutedForeground : colors.accent} />
              <Text style={[styles.actionBtnText, { color: isFree ? colors.mutedForeground : colors.foreground, fontFamily: "Inter_600SemiBold" }]}>{isFree ? "Папки (Premium)" : "Новая папка"}</Text>
            </Pressable>
          </View>

          {myScenarios.length === 0 && folders.length === 0 && (
            <View style={styles.empty}>
              <View style={[styles.emptyIcon, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <Feather name="zap" size={32} color={colors.mutedForeground} />
              </View>
              <Text style={[styles.emptyTitle, { color: colors.foreground, fontFamily: "Inter_600SemiBold" }]}>Нет активных сценариев</Text>
              <Text style={[styles.emptyText, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>Создай свой или добавь из Premium, Работа, Учёба</Text>
            </View>
          )}

          {/* Folders */}
          {folders.map((folder) => {
            const folderScenarios = myScenarios.filter((s) => s.folderId === folder.id);
            return (
              <View key={folder.id}>
                <Pressable
                  onPress={() => toggleFolder(folder.id)}
                  style={[styles.folderHeader, { backgroundColor: colors.card, borderColor: folder.color + "44" }]}
                >
                  <View style={[styles.folderIcon, { backgroundColor: folder.color + "22" }]}>
                    <Feather name={folder.icon as any} size={16} color={folder.color} />
                  </View>
                  <Text style={[styles.folderName, { color: colors.foreground, fontFamily: "Inter_600SemiBold", flex: 1 }]}>{folder.name}</Text>
                  <Text style={[{ color: colors.mutedForeground, fontSize: 12, fontFamily: "Inter_400Regular", marginRight: 8 }]}>{folderScenarios.length}</Text>
                  <Feather name={folder.expanded ? "chevron-up" : "chevron-down"} size={16} color={colors.mutedForeground} />
                  <TouchableOpacity onPress={() => deleteFolder(folder.id)} style={{ marginLeft: 8 }}>
                    <Feather name="trash-2" size={14} color={colors.mutedForeground} />
                  </TouchableOpacity>
                </Pressable>
                {folder.expanded && folderScenarios.length > 0 && (
                  <View style={{ paddingLeft: 12, gap: 8, marginTop: 8 }}>
                    {folderScenarios.map((s) => renderMyScenario(s, true))}
                  </View>
                )}
                {folder.expanded && folderScenarios.length === 0 && (
                  <Pressable
                    onPress={() => { setNewFolderId(folder.id); setShowNewScenario(true); }}
                    style={[styles.folderEmpty, { borderColor: colors.border }]}
                  >
                    <Feather name="plus" size={14} color={colors.mutedForeground} />
                    <Text style={[{ color: colors.mutedForeground, fontSize: 13, fontFamily: "Inter_400Regular" }]}>Добавить сценарий в папку</Text>
                  </Pressable>
                )}
              </View>
            );
          })}

          {/* Standalone scenarios (no folder) */}
          {myScenarios.filter((s) => !s.folderId).map((s) => renderMyScenario(s))}
        </ScrollView>
      )}

      {/* Catalog Detail Modal */}
      <Modal visible={!!selectedItem} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalSheet, { backgroundColor: colors.card, borderColor: colors.border }]}>
            {selectedItem && (
              <>
                <View style={styles.modalHandle} />
                <Text style={[styles.modalTitle, { color: colors.foreground, fontFamily: "Inter_700Bold" }]}>{selectedItem.name}</Text>
                <View style={[styles.modalRow, { backgroundColor: colors.background, borderColor: colors.border }]}>
                  <Feather name="zap" size={14} color={accentColor} />
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.modalRowLabel, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>Триггер</Text>
                    <Text style={[styles.modalRowVal, { color: colors.foreground, fontFamily: "Inter_500Medium" }]}>{selectedItem.trigger}</Text>
                  </View>
                </View>
                <View style={[styles.modalRow, { backgroundColor: colors.background, borderColor: colors.border }]}>
                  <Feather name="arrow-right" size={14} color={colors.primary} />
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.modalRowLabel, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>Действие</Text>
                    <Text style={[styles.modalRowVal, { color: colors.foreground, fontFamily: "Inter_500Medium" }]}>{selectedItem.action}</Text>
                  </View>
                </View>
                <View style={styles.modalBtns}>
                  <Pressable onPress={() => setSelectedItem(null)} style={[styles.cancelBtn, { borderColor: colors.border }]}>
                    <Text style={{ color: colors.mutedForeground, fontFamily: "Inter_500Medium" }}>Отмена</Text>
                  </Pressable>
                  <Pressable onPress={() => addFromCatalog(selectedItem)} style={[styles.confirmBtn, { backgroundColor: accentColor }]}>
                    <Feather name="plus" size={16} color="#000" />
                    <Text style={{ color: "#000", fontFamily: "Inter_700Bold" }}>Добавить</Text>
                  </Pressable>
                </View>
              </>
            )}
          </View>
        </View>
      </Modal>

      {/* New Scenario Modal */}
      <Modal visible={showNewScenario} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalSheet, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={styles.modalHandle} />
            <Text style={[styles.modalTitle, { color: colors.foreground, fontFamily: "Inter_700Bold" }]}>Новый сценарий</Text>

            {/* AI help */}
            <View style={[styles.aiHelpBox, { backgroundColor: colors.primary + "10", borderColor: colors.primary + "33" }]}>
              <Text style={[{ color: colors.mutedForeground, fontSize: 12, fontFamily: "Inter_400Regular", marginBottom: 6 }]}>
                Опиши задачу — AI заполнит поля автоматически
              </Text>
              <View style={{ flexDirection: "row", gap: 8 }}>
                <TextInput
                  value={newDesc}
                  onChangeText={setNewDesc}
                  placeholder="Например: напоминать о встречах за 15 минут..."
                  placeholderTextColor={colors.mutedForeground}
                  style={[styles.input, { backgroundColor: colors.background, color: colors.foreground, borderColor: colors.border, flex: 1 }]}
                  multiline
                />
                <Pressable onPress={askAI} disabled={aiLoading || !newDesc.trim()} style={[styles.aiBtn, { backgroundColor: colors.primary + (aiLoading ? "44" : "") }]}>
                  {aiLoading ? <ActivityIndicator size="small" color="#000" /> : <Feather name="cpu" size={16} color="#000" />}
                </Pressable>
              </View>
            </View>

            <TextInput value={newName} onChangeText={setNewName} placeholder="Название сценария *" placeholderTextColor={colors.mutedForeground}
              style={[styles.input, { backgroundColor: colors.background, color: colors.foreground, borderColor: colors.border }]} />
            <TextInput value={newTrigger} onChangeText={setNewTrigger} placeholder="Триггер (когда запускается)"
              placeholderTextColor={colors.mutedForeground}
              style={[styles.input, { backgroundColor: colors.background, color: colors.foreground, borderColor: colors.border }]} />
            <TextInput value={newAction} onChangeText={setNewAction} placeholder="Действие (что происходит)"
              placeholderTextColor={colors.mutedForeground}
              style={[styles.input, { backgroundColor: colors.background, color: colors.foreground, borderColor: colors.border }]} />

            {folders.length > 0 && (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                <Pressable onPress={() => setNewFolderId(undefined)} style={[styles.folderChip, { backgroundColor: !newFolderId ? colors.primary + "22" : colors.secondary, borderColor: !newFolderId ? colors.primary : colors.border }]}>
                  <Text style={{ color: !newFolderId ? colors.primary : colors.mutedForeground, fontSize: 12, fontFamily: "Inter_500Medium" }}>Без папки</Text>
                </Pressable>
                {folders.map((f) => (
                  <Pressable key={f.id} onPress={() => setNewFolderId(f.id)} style={[styles.folderChip, { backgroundColor: newFolderId === f.id ? f.color + "22" : colors.secondary, borderColor: newFolderId === f.id ? f.color : colors.border }]}>
                    <Feather name={f.icon as any} size={11} color={newFolderId === f.id ? f.color : colors.mutedForeground} />
                    <Text style={{ color: newFolderId === f.id ? f.color : colors.mutedForeground, fontSize: 12, fontFamily: "Inter_500Medium" }}>{f.name}</Text>
                  </Pressable>
                ))}
              </ScrollView>
            )}

            <View style={styles.modalBtns}>
              <Pressable onPress={() => { setShowNewScenario(false); setNewName(""); setNewTrigger(""); setNewAction(""); setNewDesc(""); setNewFolderId(undefined); }} style={[styles.cancelBtn, { borderColor: colors.border }]}>
                <Text style={{ color: colors.mutedForeground, fontFamily: "Inter_500Medium" }}>Отмена</Text>
              </Pressable>
              <Pressable onPress={createScenario} disabled={!newName.trim()} style={[styles.confirmBtn, { backgroundColor: newName.trim() ? colors.primary : colors.secondary }]}>
                <Feather name="check" size={16} color={newName.trim() ? "#000" : colors.mutedForeground} />
                <Text style={{ color: newName.trim() ? "#000" : colors.mutedForeground, fontFamily: "Inter_700Bold" }}>Создать</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* New Folder Modal */}
      <Modal visible={showNewFolder} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalSheet, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={styles.modalHandle} />
            <Text style={[styles.modalTitle, { color: colors.foreground, fontFamily: "Inter_700Bold" }]}>Новая папка</Text>
            <TextInput value={folderName} onChangeText={setFolderName} placeholder="Название папки" placeholderTextColor={colors.mutedForeground}
              style={[styles.input, { backgroundColor: colors.background, color: colors.foreground, borderColor: colors.border }]} />
            <Text style={[{ color: colors.mutedForeground, fontSize: 12, fontFamily: "Inter_400Regular", marginBottom: 8 }]}>Цвет</Text>
            <View style={{ flexDirection: "row", gap: 10, marginBottom: 12 }}>
              {FOLDER_COLORS.map((c) => (
                <Pressable key={c} onPress={() => setFolderColor(c)} style={[styles.colorDot, { backgroundColor: c, borderColor: folderColor === c ? "#fff" : "transparent" }]} />
              ))}
            </View>
            <Text style={[{ color: colors.mutedForeground, fontSize: 12, fontFamily: "Inter_400Regular", marginBottom: 8 }]}>Иконка</Text>
            <View style={{ flexDirection: "row", gap: 10, flexWrap: "wrap", marginBottom: 12 }}>
              {FOLDER_ICONS.map((icon) => (
                <Pressable key={icon} onPress={() => setFolderIcon(icon)} style={[styles.iconDot, { backgroundColor: folderIcon === icon ? folderColor + "33" : colors.secondary, borderColor: folderIcon === icon ? folderColor : colors.border }]}>
                  <Feather name={icon as any} size={16} color={folderIcon === icon ? folderColor : colors.mutedForeground} />
                </Pressable>
              ))}
            </View>
            <View style={styles.modalBtns}>
              <Pressable onPress={() => { setShowNewFolder(false); setFolderName(""); }} style={[styles.cancelBtn, { borderColor: colors.border }]}>
                <Text style={{ color: colors.mutedForeground, fontFamily: "Inter_500Medium" }}>Отмена</Text>
              </Pressable>
              <Pressable onPress={createFolder} disabled={!folderName.trim()} style={[styles.confirmBtn, { backgroundColor: folderName.trim() ? folderColor : colors.secondary }]}>
                <Feather name="folder-plus" size={16} color={folderName.trim() ? "#000" : colors.mutedForeground} />
                <Text style={{ color: folderName.trim() ? "#000" : colors.mutedForeground, fontFamily: "Inter_700Bold" }}>Создать</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* Edit Scenario Modal */}
      <Modal visible={!!editScenario} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalSheet, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={styles.modalHandle} />
            <Text style={[styles.modalTitle, { color: colors.foreground, fontFamily: "Inter_700Bold" }]}>Редактировать</Text>
            {editScenario && (
              <>
                <TextInput
                  defaultValue={editScenario.name}
                  onChangeText={(t) => setEditScenario({ ...editScenario, name: t })}
                  placeholder="Название"
                  placeholderTextColor={colors.mutedForeground}
                  style={[styles.input, { backgroundColor: colors.background, color: colors.foreground, borderColor: colors.border }]}
                />
                <TextInput
                  defaultValue={editScenario.trigger}
                  onChangeText={(t) => setEditScenario({ ...editScenario, trigger: t })}
                  placeholder="Триггер"
                  placeholderTextColor={colors.mutedForeground}
                  style={[styles.input, { backgroundColor: colors.background, color: colors.foreground, borderColor: colors.border }]}
                />
                <TextInput
                  defaultValue={editScenario.action}
                  onChangeText={(t) => setEditScenario({ ...editScenario, action: t })}
                  placeholder="Действие"
                  placeholderTextColor={colors.mutedForeground}
                  style={[styles.input, { backgroundColor: colors.background, color: colors.foreground, borderColor: colors.border }]}
                />
                <View style={styles.modalBtns}>
                  <Pressable onPress={() => setEditScenario(null)} style={[styles.cancelBtn, { borderColor: colors.border }]}>
                    <Text style={{ color: colors.mutedForeground, fontFamily: "Inter_500Medium" }}>Отмена</Text>
                  </Pressable>
                  <Pressable
                    onPress={() => {
                      saveMy(myScenarios.map((s) => s.id === editScenario.id ? editScenario : s));
                      setEditScenario(null);
                      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                    }}
                    style={[styles.confirmBtn, { backgroundColor: colors.primary }]}
                  >
                    <Feather name="check" size={16} color="#000" />
                    <Text style={{ color: "#000", fontFamily: "Inter_700Bold" }}>Сохранить</Text>
                  </Pressable>
                </View>
              </>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  headerRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 12 },
  title: { fontSize: 26 },
  countBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
  countText: { fontSize: 12 },
  tab: { flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, borderWidth: 1 },
  tabText: { fontSize: 13 },
  tabCount: { width: 18, height: 18, borderRadius: 9, justifyContent: "center", alignItems: "center" },
  tabCountText: { fontSize: 10, fontFamily: "Inter_700Bold" },
  subtitle: { fontSize: 13 },
  catalogCard: { flexDirection: "row", alignItems: "center", borderRadius: 16, borderWidth: 1, padding: 14, gap: 12 },
  cardDot: { width: 8, height: 8, borderRadius: 4, flexShrink: 0 },
  cardName: { fontSize: 14 },
  triggerRow: { flexDirection: "row", alignItems: "center", gap: 5 },
  triggerText: { fontSize: 12, flex: 1 },
  addBtn: { width: 32, height: 32, borderRadius: 16, borderWidth: 1, justifyContent: "center", alignItems: "center" },
  freeBanner: { flexDirection: "row", alignItems: "center", gap: 8, padding: 11, borderRadius: 12, borderWidth: 1 },
  actionBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 7, paddingVertical: 12, paddingHorizontal: 16, borderRadius: 14 },
  actionBtnText: { fontSize: 14 },
  empty: { alignItems: "center", gap: 14, paddingTop: 40 },
  emptyIcon: { width: 70, height: 70, borderRadius: 35, borderWidth: 1, justifyContent: "center", alignItems: "center" },
  emptyTitle: { fontSize: 18 },
  emptyText: { fontSize: 14, textAlign: "center" },
  folderHeader: { flexDirection: "row", alignItems: "center", borderRadius: 14, borderWidth: 1, padding: 12, gap: 10 },
  folderIcon: { width: 32, height: 32, borderRadius: 10, justifyContent: "center", alignItems: "center" },
  folderName: { fontSize: 15 },
  folderEmpty: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, borderWidth: 1, borderStyle: "dashed", borderRadius: 12, padding: 12, marginTop: 8 },
  myCard: { borderRadius: 16, borderWidth: 1, padding: 14, gap: 8 },
  myCardTop: { flexDirection: "row", alignItems: "center", gap: 8 },
  myTabDot: { width: 8, height: 8, borderRadius: 4 },
  toggle: { width: 44, height: 24, borderRadius: 12, padding: 2, justifyContent: "center" },
  toggleKnob: { width: 20, height: 20, borderRadius: 10 },
  myCardFooter: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  modalOverlay: { flex: 1, backgroundColor: "#00000088", justifyContent: "flex-end" },
  modalSheet: { borderTopLeftRadius: 24, borderTopRightRadius: 24, borderWidth: 1, padding: 20, gap: 12, maxHeight: "90%" },
  modalHandle: { width: 40, height: 4, borderRadius: 2, backgroundColor: "#ffffff33", alignSelf: "center", marginBottom: 4 },
  modalTitle: { fontSize: 18 },
  modalRow: { flexDirection: "row", alignItems: "flex-start", gap: 10, padding: 14, borderRadius: 14, borderWidth: 1 },
  modalRowLabel: { fontSize: 11 },
  modalRowVal: { fontSize: 14, marginTop: 2 },
  modalBtns: { flexDirection: "row", gap: 10, marginTop: 4 },
  cancelBtn: { flex: 1, borderWidth: 1, borderRadius: 14, padding: 14, alignItems: "center" },
  confirmBtn: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, borderRadius: 14, padding: 14 },
  input: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10, fontSize: 14 },
  aiHelpBox: { borderWidth: 1, borderRadius: 14, padding: 12, gap: 4 },
  aiBtn: { width: 42, height: 42, borderRadius: 21, justifyContent: "center", alignItems: "center" },
  folderChip: { flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20, borderWidth: 1 },
  colorDot: { width: 26, height: 26, borderRadius: 13, borderWidth: 2 },
  iconDot: { width: 40, height: 40, borderRadius: 12, borderWidth: 1, justifyContent: "center", alignItems: "center" },
});
