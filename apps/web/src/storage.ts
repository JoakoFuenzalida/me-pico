/** Asks the browser not to clear this phone's data when it runs short of space. */
export async function keepStorage(): Promise<void> {
  // Browsers only offer it over https, and the oldest ones never do.
  if (!("storage" in navigator)) return;
  if (await navigator.storage.persisted()) return;
  await navigator.storage.persist();
}
