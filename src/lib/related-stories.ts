/**
 * Le due storie di "Continue Exploring".
 *
 * Prima erano sempre le due più recenti, e le storie vecchie restavano senza
 * link. Qui ogni storia manda alle due che la seguono nell'elenco della sua
 * categoria, e l'ultima ricomincia dalla prima: così ognuna ne riceve due.
 */
export interface StoryRef {
  slug?: { current?: string } | null
  category?: string | null
}

export function nextStories<T extends StoryRef>(stories: T[], slug: string, count = 2): T[] {
  const here = stories.findIndex((s) => s.slug?.current === slug)
  if (here === -1) return []
  const after = [...stories.slice(here + 1), ...stories.slice(0, here)]
  const sameCategory = after.filter((s) => s.category === stories[here].category)
  // Se la categoria non basta, si completa con le altre.
  const others = after.filter((s) => s.category !== stories[here].category)
  return [...sameCategory, ...others].slice(0, count)
}
