// ANALYTICS CONFIG POINT
// Replace with your real Google Analytics / Search Console IDs when ready.
// If empty, no tracking script is loaded and the site does NOT break.
// Example: export const GA_ID = "G-XXXXXXXXXX";
export const GA_ID = "G-QZLD9F4XSE";
export const GSC_VERIFICATION = ""; // ← insert Search Console verification token here

// Simple internal affiliate click tracking structure (ready for GA or other provider)
// Tracks: bookId, bookTitle, click event — no private user info.
export function trackAffiliateClick(bookId: string, bookTitle: string) {
  const payload = { event: "book_affiliate_click", bookId, bookTitle, timestamp: new Date().toISOString() };
  if (typeof console !== "undefined") console.debug("[book_affiliate_click]", payload);
  // Aucun événement n'est mis en file avant le consentement analytics explicite.
  // Le wrapper gtag de Layout filtre aussi les appels des composants historiques.
  // @ts-ignore
  if (typeof window !== "undefined" && (window as any).__mhAnalyticsGranted === true && typeof (window as any).gtag === "function") {
    // @ts-ignore
    (window as any).gtag("event", "book_affiliate_click", { book_id: bookId, book_title: bookTitle });
  }
}
if (typeof window !== "undefined") {
  // @ts-ignore
  (window as any).trackAffiliateClick = trackAffiliateClick;
}
