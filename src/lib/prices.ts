// Standard 1-on-1 price shown on the site. It goes up for lessons from Jan 1 2027 (Taipei);
// the backend charges by lesson date (apps/academy/prices.py), so keep the two in step.
import { useEffect, useState } from "react";

const CHANGES_AT = Date.parse("2027-01-01T00:00:00+08:00");

export function oneOnOnePrice(now = Date.now()): number {
  return now >= CHANGES_AT ? 1500 : 1200;
}

/** "1,200" now, "1,500" from Jan 1. Set after load, because pages are built ahead of time. */
export function useOneOnOnePrice(): string {
  const [price, setPrice] = useState(1200);
  useEffect(() => setPrice(oneOnOnePrice()), []);
  return price.toLocaleString("en-US");
}
