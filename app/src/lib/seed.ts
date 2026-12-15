import { DISHWASHER_CHORE_TITLE, SUNDAY_GARBAGE_CHORE_TITLE } from "./logic";
import { HouseFlowState } from "./types";
import { DEFAULT_WEATHER_LOCATION } from "./weather";

/** Generates a valid RFC 4122 v4 UUID for Postgres uuid primary keys. */
export function generateUuid(): string {
  if (
    typeof globalThis.crypto !== "undefined" &&
    typeof globalThis.crypto.randomUUID === "function"
  ) {
    return globalThis.crypto.randomUUID();
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (char) => {
    const rand = Math.floor(Math.random() * 16);
    const value = char === "x" ? rand : (rand & 0x3) | 0x8;
    return value.toString(16);
  });
}

/** Generates a short household invite code (e.g., HF-7K2M) to avoid unique-key collisions across users. */
export function generateInviteCode(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let suffix = "";
  for (let i = 0; i < 4; i += 1) {
    suffix += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return `HF-${suffix}`;
}

/** Builds realistic initial sample data with valid UUIDs for seeding a new user's Supabase household. */
export function createSeedState(
  nowMs = Date.now(),
  inviteCode = generateInviteCode()
): HouseFlowState {
  const householdId = generateUuid();
  const memberLabels = [
    "Alex (You)",
    "Housemate B",
    "Housemate C",
    "Housemate D",
  ];

  const minutesAgo = (mins: number) =>
    new Date(nowMs - mins * 60 * 1000).toISOString();

  return {
    household: {
      id: householdId,
      name: DEFAULT_WEATHER_LOCATION.address,
      inviteCode,
      garbageDay: 1, // Monday morning pickup -> Sunday night reminder
      memberLabels,
    },
    dishes: [
      {
        id: generateUuid(),
        householdId,
        loggedByLabel: "Housemate B",
        description: "Cast-iron skillet & 2 pasta bowls",
        createdAt: minutesAgo(200),
        clearedAt: null,
      },
      {
        id: generateUuid(),
        householdId,
        loggedByLabel: "Alex (You)",
        description: "Coffee French press & mug",
        createdAt: minutesAgo(25),
        clearedAt: null,
      },
    ],
    chores: [
      {
        id: generateUuid(),
        householdId,
        title: "Wipe Down Kitchen",
        area: "kitchen",
        status: "in_progress",
        assignedToLabel: memberLabels[0],
        isWeeklyRotation: true,
        rotationIndex: 0,
        completedAt: null,
      },
      {
        id: generateUuid(),
        householdId,
        title: "Clean Main Floor Bathroom",
        area: "bathroom",
        status: "completed",
        assignedToLabel: memberLabels[2],
        isWeeklyRotation: true,
        rotationIndex: 2,
        completedAt: minutesAgo(180),
      },
      {
        id: generateUuid(),
        householdId,
        title: "Clean Basement Bathroom",
        area: "bathroom",
        status: "open",
        assignedToLabel: memberLabels[1],
        isWeeklyRotation: true,
        rotationIndex: 1,
        completedAt: minutesAgo(6 * 24 * 60),
      },
      {
        id: generateUuid(),
        householdId,
        title: "Clean Floors",
        area: "living",
        status: "open",
        assignedToLabel: memberLabels[3],
        isWeeklyRotation: true,
        rotationIndex: 3,
        completedAt: minutesAgo(6 * 24 * 60),
      },
      {
        id: generateUuid(),
        householdId,
        title: "Wipe Down Surfaces",
        area: "living",
        status: "open",
        assignedToLabel: memberLabels[0],
        isWeeklyRotation: true,
        rotationIndex: 0,
        completedAt: null,
      },
      {
        id: generateUuid(),
        householdId,
        title: SUNDAY_GARBAGE_CHORE_TITLE,
        area: "trash",
        status: "open",
        assignedToLabel: memberLabels[2],
        isWeeklyRotation: true,
        rotationIndex: 2,
        completedAt: null,
      },
      {
        id: generateUuid(),
        householdId,
        title: DISHWASHER_CHORE_TITLE,
        area: "kitchen",
        status: "open",
        assignedToLabel: memberLabels[0],
        isWeeklyRotation: false,
        rotationIndex: 0,
        completedAt: null,
      },
    ],
    supplies: [
      {
        id: generateUuid(),
        householdId,
        name: "Paper Towels",
        status: "stocked",
        note: "[Kitchen] 3 rolls in pantry",
        updatedByLabel: "Housemate C",
        updatedAt: minutesAgo(420),
      },
      {
        id: generateUuid(),
        householdId,
        name: "Hand Soap",
        status: "stocked",
        note: "[Kitchen] Pump by kitchen sink",
        updatedByLabel: "Alex (You)",
        updatedAt: minutesAgo(360),
      },
      {
        id: generateUuid(),
        householdId,
        name: "Dish Soap",
        status: "stocked",
        note: "[Kitchen] Full bottle under sink",
        updatedByLabel: "Alex (You)",
        updatedAt: minutesAgo(600),
      },
      {
        id: generateUuid(),
        householdId,
        name: "Dishwasher Pods",
        status: "low",
        note: "[Kitchen] About 5 pods left",
        updatedByLabel: "Housemate B",
        updatedAt: minutesAgo(180),
      },
      {
        id: generateUuid(),
        householdId,
        name: "Trash Bags",
        status: "out",
        note: "[Kitchen] 13-gal kitchen bags",
        updatedByLabel: "Housemate B",
        updatedAt: minutesAgo(240),
      },
      {
        id: generateUuid(),
        householdId,
        name: "Toilet Paper",
        status: "low",
        note: "[Main Floor Bathroom] 2 rolls left",
        updatedByLabel: "Housemate D",
        updatedAt: minutesAgo(90),
      },
      {
        id: generateUuid(),
        householdId,
        name: "Hand Soap",
        status: "stocked",
        note: "[Main Floor Bathroom] Pump on vanity",
        updatedByLabel: "Alex (You)",
        updatedAt: minutesAgo(510),
      },
      {
        id: generateUuid(),
        householdId,
        name: "Toilet Paper",
        status: "stocked",
        note: "[Basement Bathroom] 4 rolls in cabinet",
        updatedByLabel: "Housemate C",
        updatedAt: minutesAgo(300),
      },
      {
        id: generateUuid(),
        householdId,
        name: "Hand Soap",
        status: "low",
        note: "[Basement Bathroom] Refill bottle soon",
        updatedByLabel: "Housemate D",
        updatedAt: minutesAgo(120),
      },
      {
        id: generateUuid(),
        householdId,
        name: "Swiffer Pads",
        status: "low",
        note: "[Cleaning Supplies] 4 dry pads left",
        updatedByLabel: "Alex (You)",
        updatedAt: minutesAgo(210),
      },
      {
        id: generateUuid(),
        householdId,
        name: "Clorox Wipes",
        status: "stocked",
        note: "[Cleaning Supplies] Under kitchen sink",
        updatedByLabel: "Housemate B",
        updatedAt: minutesAgo(480),
      },
      {
        id: generateUuid(),
        householdId,
        name: "Windex",
        status: "stocked",
        note: "[Cleaning Supplies] Glass & mirrors",
        updatedByLabel: "Housemate C",
        updatedAt: minutesAgo(540),
      },
      {
        id: generateUuid(),
        householdId,
        name: "All-Purpose Cleaner",
        status: "stocked",
        note: "[Cleaning Supplies] Counters & surfaces",
        updatedByLabel: "Alex (You)",
        updatedAt: minutesAgo(620),
      },
      {
        id: generateUuid(),
        householdId,
        name: "Bathroom Cleaner",
        status: "low",
        note: "[Cleaning Supplies] Showers, tubs & toilets",
        updatedByLabel: "Housemate D",
        updatedAt: minutesAgo(150),
      },
      {
        id: generateUuid(),
        householdId,
        name: "Sponges",
        status: "stocked",
        note: "[Cleaning Supplies] 2-pack under sink",
        updatedByLabel: "Housemate B",
        updatedAt: minutesAgo(400),
      },
    ],
    repairs: [
      {
        id: generateUuid(),
        householdId,
        title: "Kitchen sink P-trap leak",
        location: "Kitchen",
        status: "reported",
        loggedByLabel: "Housemate C",
        createdAt: minutesAgo(2880),
        reportedAt: minutesAgo(2880),
        fixedAt: null,
      },
      {
        id: generateUuid(),
        householdId,
        title: "Porch floodlight bulb out",
        location: "Front Porch",
        status: "reported",
        loggedByLabel: "Housemate B",
        createdAt: minutesAgo(300),
        reportedAt: minutesAgo(300),
        fixedAt: null,
      },
      {
        id: generateUuid(),
        householdId,
        title: "Back door screen latch loose",
        location: "Back Porch",
        status: "fixed",
        loggedByLabel: "Alex (You)",
        createdAt: minutesAgo(7200),
        reportedAt: minutesAgo(7200),
        fixedAt: minutesAgo(4320),
      },
    ],
    rules: [
      {
        id: generateUuid(),
        householdId,
        title: "Light check",
        subtitle: "Turn off common area & hallway lights at night",
        checked: true,
        lastCheckedAt: minutesAgo(45),
      },
      {
        id: generateUuid(),
        householdId,
        title: "Door check",
        subtitle: "Lock front, back & basement doors",
        checked: true,
        lastCheckedAt: minutesAgo(30),
      },
      {
        id: generateUuid(),
        householdId,
        title: "Clean up any leftover trash",
        subtitle: "Toss wrappers, cups & stray trash in common areas",
        checked: false,
        lastCheckedAt: null,
      },
      {
        id: generateUuid(),
        householdId,
        title: "Rinse any dishes in sink",
        subtitle: "Rinse plates, pans & utensils before leaving them",
        checked: false,
        lastCheckedAt: null,
      },
    ],
    preferences: {
      theme: "light",
      activeTab: "today",
      activeMemberLabel: "Alex (You)",
      simulatedHoursOffset: 0,
      forceGarbageEve: false,
    },
    weekNumber: 1,
    trashCompletedBy: null,
  };
}
