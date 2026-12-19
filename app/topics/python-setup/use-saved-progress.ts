"use client";

import { useEffect, useState } from "react";
import { createProgressQueue, type SaveStatus } from "@/lib/learning/progress-queue";

export function useSavedProgress(accountId: string) {
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("saved");
  const [queue] = useState(() => createProgressQueue(async (change) => {
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 15000);
    try {
      const response = await fetch("/api/learning/progress", {
        method: "POST", headers: { "Content-Type": "application/json", "X-Learning-Account": accountId },
        credentials: "same-origin", body: JSON.stringify(change), signal: controller.signal,
      });
      if (!response.ok) throw new Error("Progress could not be saved");
    } finally { window.clearTimeout(timeout); }
  }, setSaveStatus));

  useEffect(() => {
    const retry = () => { void queue.retry(); };
    window.addEventListener("online", retry);
    return () => window.removeEventListener("online", retry);
  }, [queue]);

  useEffect(() => {
    if (saveStatus === "saved") return;
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ""; };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [saveStatus]);

  return { saveStatus, saveChange: queue.enqueue, retrySave: queue.retry };
}
