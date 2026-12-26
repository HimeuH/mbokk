/** The register stores full dates, but families know the year. */
export const toYear = (date: string | null) => date?.slice(0, 4) ?? "";

/** Empty is fine: an unknown year stays unknown. */
export const isYear = (typed: string) =>
  typed === "" || (/^\d{4}$/.test(typed) && Number(typed) >= 600 && Number(typed) <= new Date().getFullYear());

/** Keeps the day and month already recorded when the year didn't change. */
export const toDate = (year: string, before: string | null) =>
  !year ? null : year === toYear(before) ? before : `${year}-01-01`;
