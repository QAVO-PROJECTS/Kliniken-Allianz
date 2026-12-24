/**
 * URL segment for a clinic, sanatorium, hotel, tour or article. The API opens these by id
 * or by the slug of any language (Kliniken-API.md §3 "Status, sıra, slug").
 *
 * URLs use the English slug in every language, so only the /az|ru|en|ar prefix changes.
 * Fallbacks: the Azerbaijani slug, then the id (records saved before slugs existed, and
 * the old backend, which has no slug fields).
 */
export const recordSlug = (record) => record?.slugEng || record?.slug || record?.id;

/** Public page of a sanatorium: /sanatoriums/{slug} (prefix it with /{lang}). */
export const sanatoriumPath = (record) => `/sanatoriums/${recordSlug(record)}`;
