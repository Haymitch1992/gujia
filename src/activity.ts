export type ActivityAction = "add" | "remove" | "reset";

export interface ActivityEvent {
  id: string;
  at: string;
  action: ActivityAction;
  targetId?: string;
  targetName?: string;
  detail?: string;
  ip?: string;
}

const STORAGE_KEY = "ev-market-cap-activity-v1";
const MAX_LOCAL = 200;

function uid(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function loadActivity(): ActivityEvent[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (e): e is ActivityEvent =>
        !!e &&
        typeof e === "object" &&
        typeof (e as ActivityEvent).id === "string" &&
        typeof (e as ActivityEvent).at === "string" &&
        typeof (e as ActivityEvent).action === "string",
    );
  } catch {
    return [];
  }
}

function saveActivity(events: ActivityEvent[]): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(events.slice(0, MAX_LOCAL)));
}

/** 写入本地历史，并异步上报服务端（失败忽略） */
export function recordActivity(
  action: ActivityAction,
  meta: { targetId?: string; targetName?: string; detail?: string } = {},
): ActivityEvent {
  const event: ActivityEvent = {
    id: uid(),
    at: new Date().toISOString(),
    action,
    targetId: meta.targetId,
    targetName: meta.targetName,
    detail: meta.detail,
  };

  const prev = loadActivity();
  saveActivity([event, ...prev]);

  void fetch("/api/activity", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(event),
  }).catch(() => {
    // 本地已记，服务端失败不打扰用户
  });

  return event;
}

export function actionLabel(action: ActivityAction): string {
  switch (action) {
    case "add":
      return "添加";
    case "remove":
      return "删除";
    case "reset":
      return "恢复默认";
    default:
      return action;
  }
}
