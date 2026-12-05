// The coloured initials circle used in the admin tables.

const AVATAR_COLORS = ["#6366f1", "#8b5cf6", "#ec4899", "#f59e0b", "#10b981", "#3b82f6", "#06b6d4", "#f97316", "#14b8a6", "#a855f7"];

/** A stable colour for an id, so a person keeps the same colour everywhere. */
export function avatarColor(id: string): string {
  let hash = 0;
  for (const char of id) hash = (hash * 31 + char.charCodeAt(0)) | 0;
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}

/** "Jane Smith" → "JS"; "?" when there is no name. */
export function initials(firstName: string, lastName: string): string {
  return [firstName, lastName].map((part) => part.trim().charAt(0)).join("").toUpperCase() || "?";
}

/** "Jane Smith", or a placeholder when the profile has no name. */
export function displayName(firstName: string, lastName: string): string {
  return `${firstName} ${lastName}`.trim() || "(no name)";
}
