// What coins can be used for. The backend (apps/academy/coins.py) decides: while `deal` is null,
// every 1,000 coins still gives an automatic 10% store coupon.
export interface CoinDeal { cost: number; off_twd: number; min_twd: number }

export function coinRule(deal: CoinDeal | null | undefined, zh: boolean): string {
  if (!deal) {
    return zh ? "每累積 1,000 金幣，家長可獲得 Artecks 商店 9 折優惠券" : "Every 1,000 coins earns your family a 10% Artecks Store coupon";
  }
  const [cost, off, min] = [deal.cost, deal.off_twd, deal.min_twd].map((n) => n.toLocaleString("en-US"));
  return zh
    ? `${cost} 金幣可折 NT$${off}（Artecks 商店訂單滿 NT$${min}）`
    : `Use ${cost} coins for NT$${off} off at the Artecks Store (orders of NT$${min} or more)`;
}
