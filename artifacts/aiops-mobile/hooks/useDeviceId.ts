import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect, useState } from "react";

const KEY = "aiops_device_id";

function generateId(): string {
  return "dev_" + Math.random().toString(36).slice(2) + Date.now().toString(36);
}

export function useDeviceId(): string | null {
  const [deviceId, setDeviceId] = useState<string | null>(null);

  useEffect(() => {
    AsyncStorage.getItem(KEY).then((existing) => {
      if (existing) {
        setDeviceId(existing);
      } else {
        const newId = generateId();
        AsyncStorage.setItem(KEY, newId);
        setDeviceId(newId);
      }
    });
  }, []);

  return deviceId;
}
