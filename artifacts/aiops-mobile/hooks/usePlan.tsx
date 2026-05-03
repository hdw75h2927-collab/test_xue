import AsyncStorage from "@react-native-async-storage/async-storage";
import { useCallback, useEffect, useState } from "react";

export type PlanId = "free" | "premium" | "business";

export const PLAN_LIMITS = {
  free: {
    aiRequestsPerDay: 20,
    maxScenarios: 5,
    hasPremiumTab: false,
    hasFolders: false,
    hasAiScenarioEdit: false,
    hasCommunity: false,
  },
  premium: {
    aiRequestsPerDay: Infinity,
    maxScenarios: Infinity,
    hasPremiumTab: true,
    hasFolders: true,
    hasAiScenarioEdit: true,
    hasCommunity: true,
  },
  business: {
    aiRequestsPerDay: Infinity,
    maxScenarios: Infinity,
    hasPremiumTab: true,
    hasFolders: true,
    hasAiScenarioEdit: true,
    hasCommunity: true,
  },
};

interface DailyUsage {
  date: string;
  count: number;
}

export function usePlan() {
  const [plan, setPlan] = useState<PlanId>("free");
  const [aiUsageToday, setAiUsageToday] = useState(0);

  useEffect(() => {
    AsyncStorage.getItem("aiops_prefs").then((d) => {
      if (d) {
        const p = JSON.parse(d);
        if (p.plan) setPlan(p.plan as PlanId);
      }
    });
    AsyncStorage.getItem("aiops_daily_usage").then((d) => {
      if (d) {
        const usage: DailyUsage = JSON.parse(d);
        const today = new Date().toISOString().split("T")[0];
        if (usage.date === today) setAiUsageToday(usage.count);
        else setAiUsageToday(0);
      }
    });
  }, []);

  const limits = PLAN_LIMITS[plan];
  const canSendAI =
    limits.aiRequestsPerDay === Infinity || aiUsageToday < limits.aiRequestsPerDay;
  const remainingToday =
    limits.aiRequestsPerDay === Infinity
      ? Infinity
      : Math.max(0, limits.aiRequestsPerDay - aiUsageToday);

  const recordAIRequest = useCallback(async () => {
    const today = new Date().toISOString().split("T")[0];
    const newCount = aiUsageToday + 1;
    setAiUsageToday(newCount);
    await AsyncStorage.setItem(
      "aiops_daily_usage",
      JSON.stringify({ date: today, count: newCount })
    );
  }, [aiUsageToday]);

  return { plan, limits, canSendAI, aiUsageToday, remainingToday, recordAIRequest };
}
