import { getEntry } from "astro:content";

export async function getProfile() {
  const entry = await getEntry("profiles", "main");
  if (!entry)
    throw new Error("Expected a main profile in src/data/profile.json");
  return entry.data;
}
