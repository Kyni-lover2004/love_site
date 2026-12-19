const start = Date.UTC(2026, 10, 11);

export function daysTogether(date: Date) {
  // Compare calendar dates, independently of local daylight saving offsets.
  const day = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
  return Math.max(0, (day - start) / 86_400_000);
}

export function dayWord(days: number) {
  const form = new Intl.PluralRules("ru").select(days);
  return form === "one" ? "день" : form === "few" ? "дня" : "дней";
}
