export type UserId = "egor" | "kira";

export type NoteColor = "blush" | "lavender" | "vellum" | "mauve";

export type NoteTag = "Важное" | "Событие" | "Напоминание" | "Мелочь";

export type PlanHorizon = "soon" | "month" | "travel" | "someday";

export type PlanStatus = "idea" | "planned" | "done";

export interface AppTabItem {
  tab: "today" | "board" | "plans" | "us";
}

export type AppTab = AppTabItem["tab"];

export interface PartnerMessage {
  text: string;
  source: "manual" | "preset" | "template";
  presetIndex?: number;
  updatedAt: string;
  openedAt?: string;
  heart?: boolean;
  kissed?: boolean;
}

export interface DailyEntry {
  date: string; // YYYY-MM-DD
  fromEgor?: PartnerMessage;
  fromKira?: PartnerMessage;
}

export interface DailySettings {
  autoFrom100ForKira: boolean;
}

export interface CoverPolaroid {
  id: string;
  dataUrl: string;
  caption: string;
  author: UserId;
  tilt: number;
  createdAt: string;
}

export interface BoardNote {
  id: string;
  title: string;
  content: string;
  author: UserId;
  color: NoteColor;
  tag: NoteTag;
  eventDate?: string;
  photoDataUrl?: string;
  pinned: boolean;
  tilt: number;
  createdAt: string;
  updatedAt: string;
}

export interface PlanChecklistItem {
  id: string;
  text: string;
  done: boolean;
}

export interface PlanItem {
  id: string;
  title: string;
  details: string;
  horizon: PlanHorizon;
  targetLabel?: string;
  status: PlanStatus;
  author: UserId;
  checklist: PlanChecklistItem[];
  createdAt: string;
  updatedAt: string;
}

export interface PartnerNotification {
  id: string;
  recipient: UserId;
  actor: UserId;
  kind:
    | "note_added"
    | "plan_added"
    | "plan_done"
    | "love_message"
    | "heart"
    | "kiss"
    | "miss_you"
    | "photo_added"
    | "opened";
  title: string;
  preview: string;
  targetTab: AppTab;
  read: boolean;
  createdAt: string;
}

export interface StoreState {
  passwords: Partial<Record<UserId, string>>;
  dailySettings: DailySettings;
  dailyEntries: Record<string, DailyEntry>;
  coverPolaroids: CoverPolaroid[];
  boardNotes: BoardNote[];
  plans: PlanItem[];
  notifications: PartnerNotification[];
}

export type StorageBackend = "supabase" | "upstash" | "local-file" | "ephemeral-tmp";
