import {
  Chore,
  ChoreArea,
  ChoreStatus,
  DayOfWeek,
  DishEntry,
  HouseRule,
  RepairStatus,
  SupplyItem,
} from "./types";

export const DISH_REMINDER_THRESHOLD_MS = 2 * 60 * 60 * 1000;
export const WEEKLY_CHORE_INTERVAL_MS = 7 * 24 * 60 * 60 * 1000;
export const DISHWASHER_CHORE_TITLE = "Run Dishwasher";
export const SUNDAY_GARBAGE_CHORE_TITLE = "Take Out Garbage (Sundays)";

export const DAY_NAMES = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
] as const;

/** Returns true when an uncleaned dish entry has passed the 2-hour daytime reminder threshold. */
export function isDishReminderActive(dish: DishEntry, nowMs: number): boolean {
  if (dish.clearedAt !== null) return false;
  const createdMs = Date.parse(dish.createdAt);
  if (Number.isNaN(createdMs)) return false;
  return nowMs - createdMs >= DISH_REMINDER_THRESHOLD_MS;
}

/** Formats elapsed time since an ISO timestamp into a compact mobile label (e.g., "3h 20m"). */
export function formatElapsed(createdAtIso: string, nowMs: number): string {
  const createdMs = Date.parse(createdAtIso);
  if (Number.isNaN(createdMs)) return "Just now";
  const diffMinutes = Math.max(0, Math.floor((nowMs - createdMs) / 60000));
  if (diffMinutes < 1) return "Just now";
  if (diffMinutes < 60) return `${diffMinutes}m ago`;
  const hours = Math.floor(diffMinutes / 60);
  const mins = diffMinutes % 60;
  return mins === 0 ? `${hours}h ago` : `${hours}h ${mins}m ago`;
}

/** Returns true the night before garbage pickup day (or when the demo preview toggle is active). */
export function isGarbageNight(
  garbageDay: DayOfWeek,
  nowMs: number,
  forceGarbageEve = false
): boolean {
  if (forceGarbageEve) return true;
  const tomorrow = ((new Date(nowMs).getDay() + 1) % 7) as DayOfWeek;
  return tomorrow === garbageDay;
}

const CHORE_ORDER: ChoreStatus[] = ["open", "in_progress", "completed"];

/** Cycles chore status cleanly: open -> in_progress -> completed -> open. */
export function cycleChoreStatus(current: ChoreStatus): ChoreStatus {
  const index = CHORE_ORDER.indexOf(current);
  return CHORE_ORDER[(index + 1) % CHORE_ORDER.length];
}

const REPAIR_ORDER: RepairStatus[] = ["reported", "fixed"];

/** Cycles repair status: reported -> fixed -> reported. */
export function cycleRepairStatus(current: RepairStatus): RepairStatus {
  const index = REPAIR_ORDER.indexOf(current);
  return REPAIR_ORDER[(index + 1) % REPAIR_ORDER.length];
}

/** Formats an ISO timestamp into a concise date and time (e.g., "Nov 24, 11:42 AM"). */
export function formatDateTime(iso: string): string {
  const ms = Date.parse(iso);
  if (Number.isNaN(ms)) return "Unknown time";
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(ms));
}

/**
 * Advances weekly rotating chores to the next housemate in memberLabels
 * and resets repeating tasks to "open" for the new week.
 */
export function advanceWeeklyRotation(
  chores: Chore[],
  memberLabels: string[]
): Chore[] {
  if (memberLabels.length === 0) return chores;
  return chores.map((chore) => {
    if (!chore.isWeeklyRotation) return chore;
    const nextIndex = (chore.rotationIndex + 1) % memberLabels.length;
    return {
      ...chore,
      rotationIndex: nextIndex,
      assignedToLabel: memberLabels[nextIndex],
      status: "open",
      completedAt: null,
    };
  });
}

/** Returns the label of the next housemate in rotation after the chore's current assignee. */
export function getNextAssigneeLabel(
  chore: Chore,
  memberLabels: string[]
): string {
  if (memberLabels.length === 0) return chore.assignedToLabel;
  const nextIndex = (chore.rotationIndex + 1) % memberLabels.length;
  return memberLabels[nextIndex];
}

/** Returns true when an ISO timestamp falls on the same local calendar day as nowMs. */
export function isSameCalendarDay(
  isoTimestamp: string | null,
  nowMs: number = Date.now()
): boolean {
  if (!isoTimestamp) return false;
  const parsed = new Date(isoTimestamp);
  if (Number.isNaN(parsed.getTime())) return false;
  const now = new Date(nowMs);
  return (
    parsed.getFullYear() === now.getFullYear() &&
    parsed.getMonth() === now.getMonth() &&
    parsed.getDate() === now.getDate()
  );
}

/** Resets checked daily rules back to Pending when their lastCheckedAt is from an earlier calendar day. */
export function resetStaleDailyRules(
  rules: HouseRule[],
  nowMs: number = Date.now()
): { rules: HouseRule[]; resetIds: string[] } {
  const resetIds: string[] = [];
  const nextRules = rules.map((rule) => {
    if (rule.checked && !isSameCalendarDay(rule.lastCheckedAt, nowMs)) {
      resetIds.push(rule.id);
      return {
        ...rule,
        checked: false,
      };
    }
    return rule;
  });
  return { rules: nextRules, resetIds };
}

export const DEFAULT_DAILY_CHECKS: {
  title: string;
  subtitle: string;
}[] = [
  {
    title: "Light check",
    subtitle: "Turn off common area & hallway lights at night",
  },
  {
    title: "Door check",
    subtitle: "Lock front, back & basement doors",
  },
  {
    title: "Clean up any leftover trash",
    subtitle: "Toss wrappers, cups & stray trash in common areas",
  },
  {
    title: "Rinse any dishes in sink",
    subtitle: "Rinse plates, pans & utensils before leaving them",
  },
];

export interface WeeklyChoreTemplate {
  title: string;
  area: ChoreArea;
  categoryLabel: string;
  rotationIndex: number;
  checklist: string[];
}

const BATHROOM_CHECKLIST = [
  "Bathroom scrub & vanity (sinks, faucets, counters & mirrors)",
  "Scrub toilet, shower/tub & wipe floor",
  "Empty bathroom trash can & restock supplies",
];

export const WEEKLY_HOUSE_CHORES: WeeklyChoreTemplate[] = [
  {
    title: "Wipe Down Kitchen",
    area: "kitchen",
    categoryLabel: "Kitchen",
    rotationIndex: 0,
    checklist: [
      "Wipe counters, stove top & backsplash",
      "Clean microwave & kitchen sink basin",
      "Wipe dining table & cabinet handles",
    ],
  },
  {
    title: "Clean Main Floor Bathroom",
    area: "bathroom",
    categoryLabel: "Bathrooms",
    rotationIndex: 2,
    checklist: BATHROOM_CHECKLIST,
  },
  {
    title: "Clean Basement Bathroom",
    area: "bathroom",
    categoryLabel: "Bathrooms",
    rotationIndex: 1,
    checklist: BATHROOM_CHECKLIST,
  },
  {
    title: "Clean Floors",
    area: "living",
    categoryLabel: "Floors",
    rotationIndex: 3,
    checklist: [
      "Sweep hard floors (kitchen, dining & hallways)",
      "Mop kitchen & bathroom floors",
      "Vacuum carpets, rugs & stairs",
    ],
  },
  {
    title: "Wipe Down Surfaces",
    area: "living",
    categoryLabel: "Living Spaces",
    rotationIndex: 0,
    checklist: [
      "Wipe down dining room table & chairs",
      "Wipe coffee tables & side tables in living spaces",
      "Clear clutter & coasters off surfaces",
    ],
  },
  {
    title: SUNDAY_GARBAGE_CHORE_TITLE,
    area: "trash",
    categoryLabel: "Trash & Recycling",
    rotationIndex: 2,
    checklist: [
      "Empty kitchen, bathroom & living space trash bins",
      "Tie full bags & put in fresh liners",
      "Roll bins to curb Sunday night for Monday morning pickup",
    ],
  },
];

const DISHWASHER_CHECKLIST = [
  "Load rinsed dishes & add dishwasher pod",
  "Start cycle so housemates know it is running",
  "Unload clean dishes once the done reminder arrives",
];

const AREA_FALLBACK_CHECKLISTS: Record<ChoreArea, string[]> = {
  kitchen: [
    "Clear & wipe counters and stove",
    "Rinse sink & empty food scraps",
  ],
  bathroom: [
    "Scrub toilet, sink & mirror",
    "Wipe shower/tub & empty trash",
  ],
  living: [
    "Clear floor clutter & cushions",
    "Sweep or vacuum high-traffic paths",
  ],
  exterior: [
    "Sweep porch steps & walkway",
    "Clear leaves, cobwebs & debris",
  ],
  trash: [
    "Tie full bags & replace liners",
    "Roll bins to curb before pickup",
  ],
};

/** Returns the short reminder checklist for a chore based on its title or area. */
export function getChoreChecklist(
  chore: Pick<Chore, "title" | "area">
): string[] {
  const lowerTitle = chore.title.trim().toLowerCase();
  if (lowerTitle === DISHWASHER_CHORE_TITLE.toLowerCase()) {
    return DISHWASHER_CHECKLIST;
  }
  const exact = WEEKLY_HOUSE_CHORES.find(
    (item) => item.title.toLowerCase() === lowerTitle
  );
  if (exact) return exact.checklist;
  return AREA_FALLBACK_CHECKLISTS[chore.area] ?? [];
}

function formatCountdownDuration(diffMs: number): string {
  const absMins = Math.max(0, Math.floor(Math.abs(diffMs) / 60000));
  const days = Math.floor(absMins / (60 * 24));
  const hours = Math.floor((absMins % (60 * 24)) / 60);
  const mins = absMins % 60;
  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h ${mins}m`;
  return `${mins}m`;
}

function formatShortDate(ms: number): string {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
  }).format(new Date(ms));
}

export interface ChoreScheduleInfo {
  lastCleanedLabel: string;
  nextDueLabel: string;
  isOverdue: boolean;
}

/** Computes last-cleaned label and 7-day countdown until next scheduled cleaning. */
export function getChoreScheduleInfo(
  completedAt: string | null,
  nowMs: number = Date.now()
): ChoreScheduleInfo {
  if (!completedAt) {
    return {
      lastCleanedLabel: "Not logged yet",
      nextDueLabel: "Due this week",
      isOverdue: false,
    };
  }

  const completedMs = Date.parse(completedAt);
  if (Number.isNaN(completedMs)) {
    return {
      lastCleanedLabel: "Not logged yet",
      nextDueLabel: "Due this week",
      isOverdue: false,
    };
  }

  const elapsedMs = Math.max(0, nowMs - completedMs);
  const lastCleanedText =
    elapsedMs >= 24 * 60 * 60 * 1000
      ? `${Math.floor(elapsedMs / (24 * 60 * 60 * 1000))}d ago`
      : formatElapsed(completedAt, nowMs);

  const nextDueMs = completedMs + WEEKLY_CHORE_INTERVAL_MS;
  const remainingMs = nextDueMs - nowMs;
  const targetDate = formatShortDate(nextDueMs);

  if (remainingMs <= 0) {
    return {
      lastCleanedLabel: `${lastCleanedText} (${formatShortDate(completedMs)})`,
      nextDueLabel: `Overdue by ${formatCountdownDuration(remainingMs)} (was ${targetDate})`,
      isOverdue: true,
    };
  }

  return {
    lastCleanedLabel: `${lastCleanedText} (${formatShortDate(completedMs)})`,
    nextDueLabel: `Next in ${formatCountdownDuration(remainingMs)} (${targetDate})`,
    isOverdue: false,
  };
}

/** Computes last-taken-out status and countdown to Sunday night (or the night before garbageDay). */
export function getGarbageChoreScheduleInfo(
  completedAt: string | null,
  garbageDay: DayOfWeek = 1,
  nowMs: number = Date.now()
): ChoreScheduleInfo {
  const base = getChoreScheduleInfo(completedAt, nowMs);
  const nightBeforeDay = ((garbageDay + 6) % 7) as DayOfWeek;
  const nightBeforeName = DAY_NAMES[nightBeforeDay];
  const pickupDayName = DAY_NAMES[garbageDay];
  const currentDay = new Date(nowMs).getDay();
  const daysUntil = (nightBeforeDay - currentDay + 7) % 7;

  if (daysUntil === 0) {
    return {
      lastCleanedLabel: base.lastCleanedLabel,
      nextDueLabel: `Tonight (${nightBeforeName}) — bins out for ${pickupDayName} morning`,
      isOverdue: !completedAt,
    };
  }

  return {
    lastCleanedLabel: base.lastCleanedLabel,
    nextDueLabel: `Reminder ${nightBeforeName} in ${daysUntil}d (for ${pickupDayName} morning)`,
    isOverdue: false,
  };
}

export type SupplyRoom = "kitchen" | "bathroom_1" | "bathroom_2" | "cleaning";

export const SUPPLY_ROOMS: { key: SupplyRoom; label: string }[] = [
  { key: "kitchen", label: "Kitchen" },
  { key: "bathroom_1", label: "Main Floor Bathroom" },
  { key: "bathroom_2", label: "Basement Bathroom" },
  { key: "cleaning", label: "Cleaning Supplies" },
];

export const DEFAULT_ROOM_SUPPLIES: Record<
  SupplyRoom,
  { name: string; defaultNote: string }[]
> = {
  kitchen: [
    { name: "Paper Towels", defaultNote: "Kitchen pantry" },
    { name: "Hand Soap", defaultNote: "Kitchen sink" },
    { name: "Dish Soap", defaultNote: "Under kitchen sink" },
    { name: "Dishwasher Pods", defaultNote: "Under kitchen sink" },
    { name: "Trash Bags", defaultNote: "13-gal kitchen bags" },
  ],
  bathroom_1: [
    { name: "Toilet Paper", defaultNote: "Under vanity" },
    { name: "Hand Soap", defaultNote: "Main floor sink" },
  ],
  bathroom_2: [
    { name: "Toilet Paper", defaultNote: "Cabinet shelf" },
    { name: "Hand Soap", defaultNote: "Basement sink" },
  ],
  cleaning: [
    { name: "Swiffer Pads", defaultNote: "Hall closet" },
    { name: "Clorox Wipes", defaultNote: "Under kitchen sink" },
    { name: "Windex", defaultNote: "Glass & mirrors" },
    { name: "All-Purpose Cleaner", defaultNote: "Counters & surfaces" },
    { name: "Bathroom Cleaner", defaultNote: "Showers, tubs & toilets" },
    { name: "Sponges", defaultNote: "Kitchen sink" },
  ],
};

const ROOM_TAG_TO_KEY: Record<string, SupplyRoom> = {
  kitchen: "kitchen",
  "bathroom 1": "bathroom_1",
  "main floor bathroom": "bathroom_1",
  "bathroom 2": "bathroom_2",
  "basement bathroom": "bathroom_2",
  cleaning: "cleaning",
  "cleaning supplies": "cleaning",
};

const ROOM_KEY_TO_TAG: Record<SupplyRoom, string> = {
  kitchen: "[Kitchen]",
  bathroom_1: "[Main Floor Bathroom]",
  bathroom_2: "[Basement Bathroom]",
  cleaning: "[Cleaning Supplies]",
};

const ROOM_TAG_REGEX =
  /^\[(kitchen|bathroom\s*1|main\s+floor\s+bathroom|bathroom\s*2|basement\s+bathroom|cleaning(?:\s+supplies)?)\]\s*(.*)$/i;

/** Encodes a supply room prefix into the note string so it persists without DB schema changes. */
export function formatSupplyNoteWithRoom(room: SupplyRoom, note: string): string {
  const match = note.match(ROOM_TAG_REGEX);
  const cleaned = (match ? match[2] : note).trim();
  const tag = ROOM_KEY_TO_TAG[room];
  return cleaned ? `${tag} ${cleaned}` : tag;
}

/** Extracts the room and display note from a SupplyItem, inferring room for legacy untagged rows. */
export function parseSupplyRoomAndNote(
  item: Pick<SupplyItem, "name" | "note">
): { room: SupplyRoom; cleanNote: string } {
  const rawNote = item.note ?? "";
  const match = rawNote.match(ROOM_TAG_REGEX);
  if (match) {
    const tagKey = match[1].toLowerCase().replace(/\s+/g, " ");
    return {
      room: ROOM_TAG_TO_KEY[tagKey] ?? "kitchen",
      cleanNote: match[2].trim(),
    };
  }

  const lowerName = item.name.toLowerCase();
  if (
    lowerName.includes("swiffer") ||
    lowerName.includes("clorox") ||
    lowerName.includes("windex") ||
    lowerName.includes("cleaner") ||
    lowerName.includes("bleach") ||
    lowerName.includes("sponge")
  ) {
    return { room: "cleaning", cleanNote: rawNote.trim() };
  }
  if (lowerName.includes("bathroom 2") || lowerName.includes("basement")) {
    return { room: "bathroom_2", cleanNote: rawNote.trim() };
  }
  if (lowerName.includes("toilet paper") || lowerName.includes("bathroom")) {
    return { room: "bathroom_1", cleanNote: rawNote.trim() };
  }
  return { room: "kitchen", cleanNote: rawNote.trim() };
}
