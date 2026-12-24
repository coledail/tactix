export type Review = { labels: Record<string, string>; source: string };
export const reviews = new WeakMap<object, Review>();
