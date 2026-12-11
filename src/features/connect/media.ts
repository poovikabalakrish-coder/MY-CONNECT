const branchImagesByKey: Record<string, string> = {
  b001: "/images/branches/bengaluru.jpg",
  bengaluru: "/images/branches/bengaluru.jpg",
  b002: "/images/branches/mumbai.jpg",
  mumbai: "/images/branches/mumbai.jpg",
  b003: "/images/branches/chennai.jpg",
  chennai: "/images/branches/chennai.jpg",
  b004: "/images/branches/hyderabad.jpg",
  hyderabad: "/images/branches/hyderabad.jpg",
  b005: "/images/branches/delhi.jpg",
  delhi: "/images/branches/delhi.jpg",
  b006: "/images/branches/pune.jpg",
  pune: "/images/branches/pune.jpg",
};

const fallbackBranchImages = [
  "/images/branches/bengaluru.jpg",
  "/images/branches/mumbai.jpg",
  "/images/branches/chennai.jpg",
  "/images/branches/hyderabad.jpg",
  "/images/branches/delhi.jpg",
  "/images/branches/pune.jpg",
] as const;

const employeeAvatarsByKey: Record<string, string> = {
  e001: "/images/avatars/e001.jpg",
  "alex morgan": "/images/avatars/e001.jpg",
  e002: "/images/avatars/e002.jpg",
  "priya sharma": "/images/avatars/e002.jpg",
  e003: "/images/avatars/e003.jpg",
  "rahul verma": "/images/avatars/e003.jpg",
  e004: "/images/avatars/e004.jpg",
  "ananya iyer": "/images/avatars/e004.jpg",
  e005: "/images/avatars/e005.jpg",
  "sneha patel": "/images/avatars/e005.jpg",
  e006: "/images/avatars/e006.jpg",
  "arjun reddy": "/images/avatars/e006.jpg",
  e007: "/images/avatars/e007.jpg",
  "meera nair": "/images/avatars/e007.jpg",
  e008: "/images/avatars/e008.jpg",
  "karthik raj": "/images/avatars/e008.jpg",
};

const callerAvatarsByKey: Record<string, string> = {
  "ld-1024": "/images/avatars/caller-1.jpg",
  "aarav mehta": "/images/avatars/caller-1.jpg",
  "ld-1025": "/images/avatars/caller-2.jpg",
  "diya sharma": "/images/avatars/caller-2.jpg",
  "ld-1026": "/images/avatars/caller-3.jpg",
  "rohan kapoor": "/images/avatars/caller-3.jpg",
  "ld-1027": "/images/avatars/caller-4.jpg",
  "ishita rao": "/images/avatars/caller-4.jpg",
  "ld-1028": "/images/avatars/caller-1.jpg",
  "aditya singh": "/images/avatars/caller-1.jpg",
  "ld-1029": "/images/avatars/caller-2.jpg",
  "kavya nair": "/images/avatars/caller-2.jpg",
  "ld-1030": "/images/avatars/caller-3.jpg",
  "vihaan patel": "/images/avatars/caller-3.jpg",
  "ld-1031": "/images/avatars/caller-4.jpg",
  "sanya gupta": "/images/avatars/caller-4.jpg",
};

function hashText(value: string): number {
  let hash = 0;
  for (let i = 0; i < value.length; i++) {
    hash = (hash * 31 + value.charCodeAt(i)) >>> 0;
  }
  return hash;
}

/** Resolve a unique corporate office photograph for any branch without modifying record schemas. */
export function getBranchImage(branch: { id?: string; name?: string; imageUrl?: string }): string {
  if (branch.imageUrl) return branch.imageUrl;
  const idKey = branch.id?.trim().toLowerCase() ?? "";
  if (idKey && branchImagesByKey[idKey]) return branchImagesByKey[idKey];
  const nameKey = branch.name?.trim().toLowerCase() ?? "";
  if (nameKey && branchImagesByKey[nameKey]) return branchImagesByKey[nameKey];
  const seed = `${idKey}:${nameKey}`;
  return fallbackBranchImages[hashText(seed) % fallbackBranchImages.length] ?? fallbackBranchImages[0];
}

/** Resolve a profile portrait for a known employee; returns undefined for initials fallback. */
export function getEmployeeAvatar(person: {
  id?: string;
  name?: string;
  avatarUrl?: string;
}): string | undefined {
  if (person.avatarUrl) return person.avatarUrl;
  const idKey = person.id?.trim().toLowerCase() ?? "";
  if (idKey && employeeAvatarsByKey[idKey]) return employeeAvatarsByKey[idKey];
  const nameKey = person.name?.trim().toLowerCase() ?? "";
  if (nameKey && employeeAvatarsByKey[nameKey]) return employeeAvatarsByKey[nameKey];
  return undefined;
}

/** Resolve a portrait for known leads/callers; returns undefined so unmapped or manual callers use initials. */
export function getCallerAvatar(caller: {
  id?: string;
  name?: string;
  avatarUrl?: string;
}): string | undefined {
  if (caller.avatarUrl) return caller.avatarUrl;
  const idKey = caller.id?.trim().toLowerCase() ?? "";
  if (idKey && callerAvatarsByKey[idKey]) return callerAvatarsByKey[idKey];
  const nameKey = caller.name?.trim().toLowerCase() ?? "";
  if (nameKey && callerAvatarsByKey[nameKey]) return callerAvatarsByKey[nameKey];
  return undefined;
}
