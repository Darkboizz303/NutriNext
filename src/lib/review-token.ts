const KEY = "nw.reviewToken.v1";
export function getReviewToken(): string {
  if (typeof window === "undefined") return "";
  let t = localStorage.getItem(KEY);
  if (!t || t.length < 16) {
    t = crypto.randomUUID() + crypto.randomUUID();
    localStorage.setItem(KEY, t);
  }
  return t;
}
