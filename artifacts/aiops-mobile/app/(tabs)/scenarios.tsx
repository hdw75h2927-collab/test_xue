import AsyncStorage from "@react-native-async-storage/async-storage";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React, { useEffect, useState } from "react";
import {
  FlatList,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "@/hooks/useColors";

type TabId = "premium" | "my" | "work" | "study";

interface Scenario {
  id: string;
  name: string;
  trigger: string;
  action: string;
  enabled: boolean;
  runs: number;
  tab: TabId;
}

const TABS: { id: TabId; label: string; icon: string }[] = [
  { id: "premium", label: "Premium", icon: "star" },
  { id: "my", label: "Мои", icon: "heart" },
  { id: "work", label: "Работа", icon: "briefcase" },
  { id: "study", label: "Учёба", icon: "book" },
];

const PREMIUM_SCENARIOS: Omit<Scenario, "enabled" | "runs">[] = [
  { id: "p1", tab: "premium", name: "Лидогенерация через Telegram", trigger: "Новое сообщение с ключевым словом", action: "Создать карточку лида в CRM" },
  { id: "p2", tab: "premium", name: "Автоответ на заявки", trigger: "Входящее сообщение 24/7", action: "Отправить приветственный скрипт" },
  { id: "p3", tab: "premium", name: "Еженедельный P&L отчёт", trigger: "Каждую пятницу в 18:00", action: "Сформировать и отправить отчёт" },
  { id: "p4", tab: "premium", name: "Мониторинг конкурентов", trigger: "Каждый день в 09:00", action: "Проанализировать цены и спецпредложения" },
  { id: "p5", tab: "premium", name: "Прогревающая email-серия", trigger: "Новый подписчик", action: "Запустить 5-дневную серию писем" },
  { id: "p6", tab: "premium", name: "Уведомление о новой заявке", trigger: "Форма заполнена на сайте", action: "Уведомить менеджера в Telegram" },
  { id: "p7", tab: "premium", name: "Анализ тональности отзывов", trigger: "Новый отзыв на платформе", action: "AI-классификация + уведомление" },
  { id: "p8", tab: "premium", name: "Автогенерация КП", trigger: "Запрос от клиента", action: "Сгенерировать коммерческое предложение" },
  { id: "p9", tab: "premium", name: "Напоминание о неотвеченных заявках", trigger: "Заявка без ответа 24ч", action: "Уведомить ответственного менеджера" },
  { id: "p10", tab: "premium", name: "Сегментация базы клиентов", trigger: "Каждое воскресенье в 00:00", action: "AI-группировка по поведению" },
  { id: "p11", tab: "premium", name: "Автопубликация кейсов", trigger: "Каждый вторник в 12:00", action: "Опубликовать кейс в соцсетях" },
  { id: "p12", tab: "premium", name: "Мониторинг упоминаний бренда", trigger: "Любое упоминание в сети", action: "Уведомление + реестр упоминаний" },
  { id: "p13", tab: "premium", name: "Сводка продаж за день", trigger: "Каждый день в 20:00", action: "Краткий отчёт по выручке" },
  { id: "p14", tab: "premium", name: "Уведомление об оплате", trigger: "Платёж поступил", action: "Поздравление клиенту + запись в CRM" },
  { id: "p15", tab: "premium", name: "Контроль дедлайнов сделок", trigger: "Сделка без активности 3 дня", action: "Напомнить менеджеру и клиенту" },
  { id: "p16", tab: "premium", name: "Отчёт для инвестора", trigger: "1-е число месяца", action: "Сформировать инвест-дайджест" },
  { id: "p17", tab: "premium", name: "Парсинг вакансий конкурентов", trigger: "Каждый понедельник в 08:00", action: "Анализ трендов найма конкурентов" },
  { id: "p18", tab: "premium", name: "Прогноз выручки на месяц", trigger: "15-е число месяца", action: "AI-прогноз на основе воронки" },
  { id: "p19", tab: "premium", name: "Напоминание о встрече", trigger: "За 1 час до встречи", action: "Отправить напоминание участникам" },
  { id: "p20", tab: "premium", name: "Онбординг новых клиентов", trigger: "Новый клиент в CRM", action: "Запустить 7-дневную серию обучения" },
  { id: "p21", tab: "premium", name: "Мониторинг NPS", trigger: "30 дней с покупки", action: "Отправить NPS-опрос" },
  { id: "p22", tab: "premium", name: "Эскалация тикетов поддержки", trigger: "Тикет открыт более 48ч", action: "Передать тикет старшему менеджеру" },
  { id: "p23", tab: "premium", name: "Генерация описаний продуктов", trigger: "Новый товар добавлен", action: "AI-генерация SEO-описания" },
  { id: "p24", tab: "premium", name: "Сводка активности команды", trigger: "Каждую пятницу в 17:00", action: "Краткий командный отчёт" },
  { id: "p25", tab: "premium", name: "Анализ воронки продаж", trigger: "Каждый понедельник", action: "Визуализация узких мест воронки" },
  { id: "p26", tab: "premium", name: "Автоматизация счетов-фактур", trigger: "Заказ подтверждён", action: "Выставить счёт и отправить клиенту" },
  { id: "p27", tab: "premium", name: "Контроль KPI сотрудников", trigger: "Конец рабочей недели", action: "Сравнить показатели с планом" },
  { id: "p28", tab: "premium", name: "CEO-брифинг", trigger: "Каждый день в 08:00", action: "Дайджест ключевых метрик для CEO" },
  { id: "p29", tab: "premium", name: "Follow-up после встречи", trigger: "Встреча завершена", action: "Автоматически отправить summary" },
  { id: "p30", tab: "premium", name: "Мониторинг позиций в поиске", trigger: "Каждую среду", action: "Отчёт по SEO-позициям" },
  { id: "p31", tab: "premium", name: "Генерация постов для соцсетей", trigger: "Каждый день в 10:00", action: "Создать контент-план на неделю" },
  { id: "p32", tab: "premium", name: "Напоминание о продлении подписки", trigger: "За 7 дней до истечения", action: "Письмо + скидка клиенту" },
  { id: "p33", tab: "premium", name: "Создание задач из почты", trigger: "Новое письмо с задачей", action: "Создать задачу в Jira / Notion" },
  { id: "p34", tab: "premium", name: "Сводка рекламных кампаний", trigger: "Каждый день в 09:00", action: "Отчёт по расходам и конверсиям" },
  { id: "p35", tab: "premium", name: "Экспорт данных в Sheets", trigger: "Конец месяца", action: "Выгрузить аналитику в Google Sheets" },
  { id: "p36", tab: "premium", name: "Автоответ в нерабочее время", trigger: "Сообщение после 19:00", action: "Шаблонный ответ + запись в очередь" },
  { id: "p37", tab: "premium", name: "Уведомление при превышении бюджета", trigger: "Расход >80% бюджета", action: "Алерт маркетологу + пауза рекламы" },
  { id: "p38", tab: "premium", name: "Сегментация по активности", trigger: "Каждое воскресенье", action: "Разделить базу: активные / спящие" },
  { id: "p39", tab: "premium", name: "Сделка закрыта — праздник", trigger: "Статус сделки = Закрыта", action: "Поздравить команду в Telegram" },
  { id: "p40", tab: "premium", name: "Автоматический A/B тест", trigger: "Новая кампания запущена", action: "Распределить трафик 50/50" },
];

const WORK_SCENARIOS: Omit<Scenario, "enabled" | "runs">[] = [
  { id: "w1", tab: "work", name: "Утренний дайджест задач", trigger: "Каждый день в 08:00", action: "Сводка задач на день из Jira / Notion" },
  { id: "w2", tab: "work", name: "Напоминание о митинге", trigger: "За 10 минут до встречи", action: "Пуш-уведомление с повесткой" },
  { id: "w3", tab: "work", name: "Задачи из письма", trigger: "Новое письмо с [@tasks]", action: "Создать задачи в Trello / Notion" },
  { id: "w4", tab: "work", name: "Ежедневный стендап", trigger: "Каждый день в 09:30", action: "Запросить апдейты у команды в Telegram" },
  { id: "w5", tab: "work", name: "Напоминание о дедлайне", trigger: "За 24 часа до срока", action: "Уведомить ответственного" },
  { id: "w6", tab: "work", name: "Итоги дня", trigger: "Каждый день в 18:30", action: "Сводка выполненных задач" },
  { id: "w7", tab: "work", name: "Уведомление о новом PR", trigger: "Pull Request открыт", action: "Сообщить команде в Telegram" },
  { id: "w8", tab: "work", name: "Задача при упоминании", trigger: "Упоминание в комментарии", action: "Создать задачу автоматически" },
  { id: "w9", tab: "work", name: "Трекинг рабочего времени", trigger: "Начало работы", action: "Запустить таймер, записать в журнал" },
  { id: "w10", tab: "work", name: "Еженедельная сводка по Jira", trigger: "Каждый понедельник в 09:00", action: "Отчёт: выполнено / в работе / заблокировано" },
  { id: "w11", tab: "work", name: "Сбой CI/CD", trigger: "Сборка упала", action: "Уведомить команду + создать задачу" },
  { id: "w12", tab: "work", name: "Отчёт о деплое", trigger: "Деплой завершён", action: "Сообщить в чат + записать версию" },
  { id: "w13", tab: "work", name: "Напоминание о Code Review", trigger: "PR открыт более 4 часов", action: "Напомнить ревьюеру" },
  { id: "w14", tab: "work", name: "Мониторинг доступности", trigger: "Сервис недоступен", action: "Алерт команде + создать incident" },
  { id: "w15", tab: "work", name: "Генерация Release Notes", trigger: "Тег создан в репозитории", action: "AI-генерация заметок о выпуске" },
  { id: "w16", tab: "work", name: "Алерт по ошибкам", trigger: "Error rate > 1%", action: "Уведомить дежурного разработчика" },
  { id: "w17", tab: "work", name: "Ежедневные метрики", trigger: "Каждый день в 09:00", action: "Отчёт по DAU / MAU / ошибкам" },
  { id: "w18", tab: "work", name: "Сортировка почты", trigger: "Новое письмо", action: "AI-классификация по категориям" },
  { id: "w19", tab: "work", name: "Напоминание о заполнении отчёта", trigger: "Каждую пятницу в 16:00", action: "Напомнить сотрудникам" },
  { id: "w20", tab: "work", name: "Синхронизация задач", trigger: "Задача обновлена в Jira", action: "Обновить в Notion и Trello" },
  { id: "w21", tab: "work", name: "Уведомление о новом баге", trigger: "Баг создан в трекере", action: "Уведомить команду + назначить приоритет" },
  { id: "w22", tab: "work", name: "Генерация технического задания", trigger: "Запрос от продукт-менеджера", action: "AI-генерация ТЗ на основе описания" },
  { id: "w23", tab: "work", name: "Проверка качества кода", trigger: "Коммит отправлен", action: "Запустить линтер + отчёт" },
  { id: "w24", tab: "work", name: "Напоминание о документации", trigger: "Feature флаг активирован", action: "Создать задачу на документирование" },
  { id: "w25", tab: "work", name: "Сводка по открытым тикетам", trigger: "Каждый день в 10:00", action: "Топ-5 самых старых тикетов" },
  { id: "w26", tab: "work", name: "Уведомление о завершении сборки", trigger: "Build завершён", action: "Сообщить в Slack / Telegram" },
  { id: "w27", tab: "work", name: "Задача из Slack", trigger: "Сообщение с 🔖 реакцией", action: "Создать задачу в Jira" },
  { id: "w28", tab: "work", name: "Трекинг изменений конфига", trigger: "Конфиг изменён", action: "Записать в журнал + уведомить" },
  { id: "w29", tab: "work", name: "Напоминание о ретроспективе", trigger: "Конец спринта", action: "Собрать фидбек от команды" },
  { id: "w30", tab: "work", name: "Генерация Changelog", trigger: "Релиз подготовлен", action: "AI-составление списка изменений" },
  { id: "w31", tab: "work", name: "Уведомление о комментарии в PR", trigger: "Новый комментарий", action: "Уведомить автора PR" },
  { id: "w32", tab: "work", name: "Мониторинг производительности API", trigger: "P95 латентность > 500мс", action: "Алерт инфраструктурной команде" },
  { id: "w33", tab: "work", name: "Архивация старых задач", trigger: "Задача не трогалась 30 дней", action: "Переместить в архив автоматически" },
  { id: "w34", tab: "work", name: "Напоминание о планировании спринта", trigger: "За день до начала спринта", action: "Собрать команду на планирование" },
  { id: "w35", tab: "work", name: "Технический долг", trigger: "Каждый понедельник", action: "Отчёт по нерешённым tech-debt задачам" },
  { id: "w36", tab: "work", name: "Истечение SSL-сертификата", trigger: "За 30 дней до истечения", action: "Уведомить DevOps-команду" },
  { id: "w37", tab: "work", name: "Генерация тест-кейсов", trigger: "Новая задача создана", action: "AI-генерация тест-кейсов" },
  { id: "w38", tab: "work", name: "Напоминание о резервном копировании", trigger: "Каждое воскресенье в 02:00", action: "Запустить бэкап + уведомить о статусе" },
  { id: "w39", tab: "work", name: "Мониторинг использования ресурсов", trigger: "CPU / RAM > 85%", action: "Алерт + автомасштабирование" },
  { id: "w40", tab: "work", name: "Еженедельный отчёт безопасности", trigger: "Каждый понедельник в 08:00", action: "Сводка уязвимостей и инцидентов" },
];

const STUDY_SCENARIOS: Omit<Scenario, "enabled" | "runs">[] = [
  { id: "s1", tab: "study", name: "Ежедневное напоминание об учёбе", trigger: "Каждый день в 19:00", action: "Уведомление с планом занятий" },
  { id: "s2", tab: "study", name: "Флэш-карточки по теме", trigger: "По запросу", action: "Генерация 10 карточек AI" },
  { id: "s3", tab: "study", name: "Краткое изложение статьи", trigger: "Ссылка отправлена в чат", action: "AI-краткое изложение за 30 сек" },
  { id: "s4", tab: "study", name: "Напоминание о дедлайне сдачи", trigger: "За 3 дня до срока", action: "Пуш + создать задачи на подготовку" },
  { id: "s5", tab: "study", name: "Персональный план обучения", trigger: "Новая цель создана", action: "AI генерирует 30-дневный план" },
  { id: "s6", tab: "study", name: "Тест по пройденному материалу", trigger: "После завершения темы", action: "5 вопросов для самопроверки" },
  { id: "s7", tab: "study", name: "Дайджест новостей по теме", trigger: "Каждое утро в 08:00", action: "Топ-5 публикаций по области интересов" },
  { id: "s8", tab: "study", name: "Интервальное повторение", trigger: "По расписанию Anki", action: "Напоминание о повторении тем" },
  { id: "s9", tab: "study", name: "Объяснение сложной темы", trigger: "По запросу", action: "AI объясняет простыми словами" },
  { id: "s10", tab: "study", name: "Прогресс обучения", trigger: "Каждое воскресенье", action: "Сводка: пройдено / осталось" },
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
  { id: "s28", tab: "study", name: "Анализ ошибок", trigger: "Тест пройден", action: "AI объясняет где ошибся и почему" },
  { id: "s29", tab: "study", name: "Поиск ментора", trigger: "Запрос на ментора", action: "Поиск в LinkedIn / Reddit" },
  { id: "s30", tab: "study", name: "Напоминание о дискуссии", trigger: "Обсуждение запланировано", action: "За 15 мин до начала" },
  { id: "s31", tab: "study", name: "Словарь терминов", trigger: "Новая тема начата", action: "AI создаёт глоссарий ключевых понятий" },
  { id: "s32", tab: "study", name: "YouTube-каналы по теме", trigger: "По запросу", action: "AI рекомендует топ-5 каналов" },
  { id: "s33", tab: "study", name: "Напоминание о подкасте", trigger: "Каждую среду в 20:00", action: "Ссылка на обновлённый подкаст" },
  { id: "s34", tab: "study", name: "Кейсы для практики", trigger: "Раз в неделю", action: "AI подбирает реальные бизнес-кейсы" },
  { id: "s35", tab: "study", name: "Стипендии и гранты", trigger: "Каждый месяц", action: "Мониторинг открытых конкурсов" },
  { id: "s36", tab: "study", name: "Саморефлексия недели", trigger: "Каждое воскресенье в 21:00", action: "Вопросы для анализа прогресса" },
  { id: "s37", tab: "study", name: "Резюме по теме", trigger: "Тема изучена", action: "AI создаёт одностраничное резюме" },
  { id: "s38", tab: "study", name: "Открытые курсы", trigger: "По запросу", action: "Поиск бесплатных курсов на платформах" },
  { id: "s39", tab: "study", name: "Анализ прогресса за неделю", trigger: "Каждое воскресенье в 20:00", action: "Сводка: часов / тем / результатов" },
  { id: "s40", tab: "study", name: "План чтения на месяц", trigger: "1-е число месяца", action: "AI составляет список книг" },
];

const ALL_CATALOG = [...PREMIUM_SCENARIOS, ...WORK_SCENARIOS, ...STUDY_SCENARIOS];

const TAB_COLORS: Record<TabId, string> = {
  premium: "#00E0FF",
  my: "#7A5CFF",
  work: "#00E5A0",
  study: "#FFB800",
};

export default function ScenariosScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const [activeTab, setActiveTab] = useState<TabId>("premium");
  const [myScenarios, setMyScenarios] = useState<Scenario[]>([]);
  const [selectedScenario, setSelectedScenario] = useState<Omit<Scenario, "enabled" | "runs"> | null>(null);
  const [searchText, setSearchText] = useState("");

  useEffect(() => {
    AsyncStorage.getItem("aiops_scenarios_v2").then((d) => {
      if (d) setMyScenarios(JSON.parse(d));
    });
  }, []);

  const save = (list: Scenario[]) => {
    setMyScenarios(list);
    AsyncStorage.setItem("aiops_scenarios_v2", JSON.stringify(list));
  };

  const addToMy = (s: Omit<Scenario, "enabled" | "runs">) => {
    if (myScenarios.find((m) => m.id === s.id)) {
      setSelectedScenario(null);
      return;
    }
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    const ns: Scenario = { ...s, id: s.id + "_" + Date.now(), enabled: true, runs: 0 };
    save([ns, ...myScenarios]);
    setSelectedScenario(null);
  };

  const toggle = (id: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    save(myScenarios.map((s) => (s.id === id ? { ...s, enabled: !s.enabled } : s)));
  };

  const remove = (id: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    save(myScenarios.filter((s) => s.id !== id));
  };

  const catalogForTab = (tab: TabId) => {
    const source = tab === "premium" ? PREMIUM_SCENARIOS : tab === "work" ? WORK_SCENARIOS : STUDY_SCENARIOS;
    if (!searchText) return source;
    return source.filter((s) => s.name.toLowerCase().includes(searchText.toLowerCase()));
  };

  const accentColor = TAB_COLORS[activeTab];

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

        {/* Tabs */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
          {TABS.map((tab) => {
            const color = TAB_COLORS[tab.id];
            const isActive = activeTab === tab.id;
            return (
              <Pressable
                key={tab.id}
                onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); setActiveTab(tab.id); }}
                style={[styles.tab, {
                  backgroundColor: isActive ? color : colors.card,
                  borderColor: isActive ? color : colors.border,
                }]}
              >
                <Feather name={tab.icon as any} size={13} color={isActive ? "#000" : colors.mutedForeground} />
                <Text style={[styles.tabText, { color: isActive ? "#000" : colors.mutedForeground, fontFamily: isActive ? "Inter_700Bold" : "Inter_400Regular" }]}>
                  {tab.label}
                </Text>
                {tab.id === "my" && myScenarios.length > 0 && (
                  <View style={[styles.tabCount, { backgroundColor: isActive ? "#00000033" : colors.accent }]}>
                    <Text style={[styles.tabCountText, { color: isActive ? "#000" : "#fff" }]}>{myScenarios.length}</Text>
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
          data={catalogForTab(activeTab)}
          keyExtractor={(i) => i.id}
          contentContainerStyle={{ padding: 14, paddingBottom: Platform.OS === "web" ? 34 + 84 : 100, gap: 10 }}
          showsVerticalScrollIndicator={false}
          ListHeaderComponent={
            <View style={{ marginBottom: 4 }}>
              <Text style={[styles.subtitle, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>
                {activeTab === "premium" ? "40 бизнес-автоматизаций • Premium" : activeTab === "work" ? "40 рабочих сценариев" : "40 учебных сценариев"}
              </Text>
            </View>
          }
          renderItem={({ item }) => (
            <Pressable
              onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); setSelectedScenario(item); }}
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
                onPress={() => addToMy(item)}
                style={[styles.addBtn, { backgroundColor: accentColor + "22", borderColor: accentColor + "55" }]}
              >
                <Feather name="plus" size={15} color={accentColor} />
              </Pressable>
            </Pressable>
          )}
        />
      )}

      {/* My tab */}
      {activeTab === "my" && (
        <FlatList
          data={myScenarios}
          keyExtractor={(i) => i.id}
          contentContainerStyle={{ padding: 14, paddingBottom: Platform.OS === "web" ? 34 + 84 : 100, gap: 10, flexGrow: 1 }}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <View style={styles.empty}>
              <View style={[styles.emptyIcon, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <Feather name="zap" size={32} color={colors.mutedForeground} />
              </View>
              <Text style={[styles.emptyTitle, { color: colors.foreground, fontFamily: "Inter_600SemiBold" }]}>Нет активных сценариев</Text>
              <Text style={[styles.emptyText, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>Добавьте из Premium, Работа или Учёба</Text>
              <Pressable onPress={() => setActiveTab("premium")} style={[styles.emptyBtn, { backgroundColor: colors.primary }]}>
                <Feather name="star" size={14} color="#000" />
                <Text style={[styles.emptyBtnText, { color: "#000", fontFamily: "Inter_700Bold" }]}>Открыть Premium</Text>
              </Pressable>
            </View>
          }
          renderItem={({ item }) => (
            <View style={[styles.myCard, { backgroundColor: colors.card, borderColor: item.enabled ? TAB_COLORS[item.tab] + "55" : colors.border }]}>
              <View style={styles.myCardTop}>
                <View style={[styles.myTabDot, { backgroundColor: TAB_COLORS[item.tab] }]} />
                <Text style={[styles.cardName, { color: colors.foreground, fontFamily: "Inter_600SemiBold", flex: 1 }]} numberOfLines={1}>{item.name}</Text>
                <TouchableOpacity onPress={() => toggle(item.id)} style={[styles.toggle, { backgroundColor: item.enabled ? TAB_COLORS[item.tab] + "33" : colors.secondary }]}>
                  <View style={[styles.toggleKnob, { backgroundColor: item.enabled ? TAB_COLORS[item.tab] : colors.mutedForeground, transform: [{ translateX: item.enabled ? 18 : 0 }] }]} />
                </TouchableOpacity>
              </View>
              <View style={styles.triggerRow}>
                <Feather name="zap" size={10} color={colors.mutedForeground} />
                <Text style={[styles.triggerText, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>{item.trigger}</Text>
              </View>
              <View style={styles.triggerRow}>
                <Feather name="arrow-right" size={10} color={colors.primary} />
                <Text style={[styles.triggerText, { color: colors.primary, fontFamily: "Inter_400Regular" }]}>{item.action}</Text>
              </View>
              <View style={styles.myCardFooter}>
                <Text style={[{ color: colors.mutedForeground, fontSize: 11, fontFamily: "Inter_400Regular" }]}>Запусков: {item.runs}</Text>
                <TouchableOpacity onPress={() => remove(item.id)}>
                  <Feather name="trash-2" size={15} color={colors.mutedForeground} />
                </TouchableOpacity>
              </View>
            </View>
          )}
        />
      )}

      {/* Detail Modal */}
      <Modal visible={!!selectedScenario} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalSheet, { backgroundColor: colors.card, borderColor: colors.border }]}>
            {selectedScenario && (
              <>
                <View style={styles.modalHandle} />
                <Text style={[styles.modalTitle, { color: colors.foreground, fontFamily: "Inter_700Bold" }]}>{selectedScenario.name}</Text>
                <View style={[styles.modalRow, { backgroundColor: colors.background, borderColor: colors.border }]}>
                  <Feather name="zap" size={14} color={accentColor} />
                  <View>
                    <Text style={[styles.modalRowLabel, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>Триггер</Text>
                    <Text style={[styles.modalRowVal, { color: colors.foreground, fontFamily: "Inter_500Medium" }]}>{selectedScenario.trigger}</Text>
                  </View>
                </View>
                <View style={[styles.modalRow, { backgroundColor: colors.background, borderColor: colors.border }]}>
                  <Feather name="arrow-right" size={14} color={colors.primary} />
                  <View>
                    <Text style={[styles.modalRowLabel, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>Действие</Text>
                    <Text style={[styles.modalRowVal, { color: colors.foreground, fontFamily: "Inter_500Medium" }]}>{selectedScenario.action}</Text>
                  </View>
                </View>
                <View style={styles.modalBtns}>
                  <Pressable onPress={() => setSelectedScenario(null)} style={[styles.cancelBtn, { borderColor: colors.border }]}>
                    <Text style={[{ color: colors.mutedForeground, fontFamily: "Inter_500Medium" }]}>Отмена</Text>
                  </Pressable>
                  <Pressable onPress={() => addToMy(selectedScenario)} style={[styles.confirmBtn, { backgroundColor: accentColor }]}>
                    <Feather name="plus" size={16} color="#000" />
                    <Text style={[{ color: "#000", fontFamily: "Inter_700Bold" }]}>Добавить</Text>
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
  subtitle: { fontSize: 13, marginBottom: 4 },
  catalogCard: { flexDirection: "row", alignItems: "center", borderRadius: 16, borderWidth: 1, padding: 14, gap: 12 },
  cardDot: { width: 8, height: 8, borderRadius: 4, flexShrink: 0 },
  cardName: { fontSize: 14 },
  triggerRow: { flexDirection: "row", alignItems: "center", gap: 5 },
  triggerText: { fontSize: 12, flex: 1 },
  addBtn: { width: 32, height: 32, borderRadius: 16, borderWidth: 1, justifyContent: "center", alignItems: "center" },
  empty: { flex: 1, justifyContent: "center", alignItems: "center", gap: 14, paddingTop: 80 },
  emptyIcon: { width: 70, height: 70, borderRadius: 35, borderWidth: 1, justifyContent: "center", alignItems: "center" },
  emptyTitle: { fontSize: 18 },
  emptyText: { fontSize: 14, color: "#6B7A99", textAlign: "center" },
  emptyBtn: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 20, paddingVertical: 12, borderRadius: 14 },
  emptyBtnText: { fontSize: 15 },
  myCard: { borderRadius: 16, borderWidth: 1, padding: 14, gap: 8 },
  myCardTop: { flexDirection: "row", alignItems: "center", gap: 8 },
  myTabDot: { width: 8, height: 8, borderRadius: 4 },
  toggle: { width: 44, height: 24, borderRadius: 12, padding: 2, justifyContent: "center" },
  toggleKnob: { width: 20, height: 20, borderRadius: 10 },
  myCardFooter: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  modalOverlay: { flex: 1, backgroundColor: "#00000088", justifyContent: "flex-end" },
  modalSheet: { borderTopLeftRadius: 24, borderTopRightRadius: 24, borderWidth: 1, padding: 20, gap: 14 },
  modalHandle: { width: 40, height: 4, borderRadius: 2, backgroundColor: "#ffffff33", alignSelf: "center", marginBottom: 4 },
  modalTitle: { fontSize: 18 },
  modalRow: { flexDirection: "row", alignItems: "flex-start", gap: 10, padding: 14, borderRadius: 14, borderWidth: 1 },
  modalRowLabel: { fontSize: 11 },
  modalRowVal: { fontSize: 14, marginTop: 2 },
  modalBtns: { flexDirection: "row", gap: 10 },
  cancelBtn: { flex: 1, borderWidth: 1, borderRadius: 14, padding: 14, alignItems: "center" },
  confirmBtn: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, borderRadius: 14, padding: 14 },
});
