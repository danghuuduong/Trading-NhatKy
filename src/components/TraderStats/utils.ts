import type { JournalEntry } from "../TradingJournal/types";
import type {
  DayCellStat,
  EquityPoint,
  HourlyStat,
  MethodStat,
  MonthSummaryStat,
  SegmentStat,
  TraderStatsData,
  WeekdaySessionStat,
  WeekdayStat,
} from "./types";

const VN_TZ = "Asia/Ho_Chi_Minh";

export interface VNDateParts {
  year: number;
  month: number; // 0-11
  day: number;
  hour: number;
  minute: number;
  second: number;
  timestamp: number;
}

/**
 * Parse ngày/giờ vào lệnh và ép về múi giờ Asia/Ho_Chi_Minh.
 * Hỗ trợ chuỗi ISO (UTC/offset) lẫn chuỗi vi-VN ("HH:mm:ss dd/mm/yyyy" hoặc "dd/mm/yyyy HH:mm:ss").
 */
export function parseDateVN(dateStr?: string | null): VNDateParts | null {
  if (!dateStr) return null;
  const raw = dateStr.trim();

  // 1. Kiểm tra định dạng vi-VN: có dd/mm/yyyy
  const dateMatch = raw.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  if (dateMatch && !raw.includes("T") && !raw.endsWith("Z")) {
    const day = parseInt(dateMatch[1], 10);
    const month = parseInt(dateMatch[2], 10) - 1;
    const year = parseInt(dateMatch[3], 10);
    const timeMatch = raw.match(/(\d{1,2}):(\d{2})(?::(\d{2}))?/);
    const hour = timeMatch ? parseInt(timeMatch[1], 10) : 0;
    const minute = timeMatch ? parseInt(timeMatch[2], 10) : 0;
    const second = timeMatch && timeMatch[3] ? parseInt(timeMatch[3], 10) : 0;
    const ts = Date.UTC(year, month, day, hour - 7, minute, second);
    return { year, month, day, hour, minute, second, timestamp: ts };
  }

  // 2. ISO hoặc Date parseable -> ép sang Asia/Ho_Chi_Minh
  const d = new Date(raw);
  if (isNaN(d.getTime())) return null;

  const fmt = new Intl.DateTimeFormat("en-GB", {
    timeZone: VN_TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });

  const parts = fmt.formatToParts(d);
  const get = (type: string) =>
    parseInt(parts.find((p) => p.type === type)?.value || "0", 10);

  const hour = get("hour") === 24 ? 0 : get("hour");
  return {
    year: get("year"),
    month: get("month") - 1,
    day: get("day"),
    hour,
    minute: get("minute"),
    second: get("second"),
    timestamp: d.getTime(),
  };
}

export function getCurrentVNYearMonth(): { year: number; month: number } {
  const nowParts = parseDateVN(new Date().toISOString());
  if (nowParts) return { year: nowParts.year, month: nowParts.month };
  const now = new Date();
  return { year: now.getFullYear(), month: now.getMonth() };
}

export function formatMoney(val: number, withSign = true): string {
  const abs = Math.abs(val);
  const formatted = Number.isInteger(abs)
    ? abs.toLocaleString("en-US")
    : abs.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  if (val > 0) return withSign ? `+$${formatted}` : `$${formatted}`;
  if (val < 0) return `-$${formatted}`;
  return `$${formatted}`;
}

function getOutcome(j: JournalEntry): "WIN" | "LOSE" | "DRAW" | null {
  const p = j.profit !== null && j.profit !== undefined ? Number(j.profit) : null;
  if (j.result === "WIN") return "WIN";
  if (j.result === "LOSE") return "LOSE";
  if (j.result === "DRAW") return "DRAW";
  if (p !== null && !isNaN(p) && p !== 0) return p > 0 ? "WIN" : "LOSE";
  return null;
}

function calcEntryRR(j: JournalEntry): number | null {
  const entry = Number(j.entry);
  const sl = Number(j.sl);
  const tp = Number(j.tp);
  if (!entry || !sl || !tp || isNaN(entry) || isNaN(tp) || isNaN(sl)) return null;
  const risk = Math.abs(entry - sl);
  const reward = Math.abs(tp - entry);
  if (risk <= 0 || reward <= 0) return null;
  return reward / risk;
}

function getHourInTz(ts: number, tz: string): number {
  const h = parseInt(
    new Intl.DateTimeFormat("en-GB", {
      timeZone: tz,
      hour: "2-digit",
      hour12: false,
    }).format(new Date(ts)),
    10
  );
  return h === 24 ? 0 : h;
}

// Á: 06:00 VN → London mở cửa (08:00 giờ London)
// Âu: London mở → New York mở (08:00 giờ New York)
// Mỹ: New York mở → 06:00 VN hôm sau
// Tự đổi theo DST của London và New York

export function getSessionKey(d: VNDateParts): "ASIA" | "EUROPE" | "US" {
  if (d.hour < 6) return "US";
  const london = getHourInTz(d.timestamp, "Europe/London");
  if (london >= 23 || london < 8) return "ASIA";
  const ny = getHourInTz(d.timestamp, "America/New_York");
  if (ny < 8) return "EUROPE";
  return "US";
}

const SESSION_TOOLTIPS: Record<"ASIA" | "EUROPE" | "US", string> = {
  ASIA: "Á: 06:00 đến lúc London mở cửa (giờ VN).",
  EUROPE: "Âu: London mở (15:00 mùa đông, 14:00 mùa hè) đến lúc New York mở.",
  US: "Mỹ: New York mở (20:00 mùa đông, 19:00 mùa hè) đến 06:00 sáng hôm sau.",
};

export function computeTraderStats(journals: JournalEntry[]): TraderStatsData {
  const resolved = journals
    .map((j) => ({
      entry: j,
      outcome: getOutcome(j),
      vnDate: parseDateVN(j.createdAt),
      profit: Number(j.profit) || 0,
      rr: calcEntryRR(j),
    }))
    .filter((item) => item.outcome !== null);

  // Sắp xếp tăng dần theo thời gian vào lệnh để tính chuỗi & đường vốn
  const chronological = [...resolved].sort(
    (a, b) => (a.vnDate?.timestamp ?? 0) - (b.vnDate?.timestamp ?? 0)
  );

  let winsCount = 0;
  let lossesCount = 0;
  let drawsCount = 0;
  let grossWin = 0;
  let grossLoss = 0;
  let netProfit = 0;

  let curWinStreak = 0;
  let curLossStreak = 0;
  let maxWinStreak = 0;
  let maxLossStreak = 0;

  let cumulative = 0;
  let peak = 0;
  let maxDrawdown = 0;

  const equityCurve: EquityPoint[] = [];

  chronological.forEach((item, idx) => {
    const p = item.profit;
    netProfit += p;
    cumulative += p;

    if (cumulative > peak) peak = cumulative;
    const dd = peak - cumulative;
    if (dd > maxDrawdown) maxDrawdown = dd;

    equityCurve.push({
      index: idx + 1,
      cumulative,
      profit: p,
      label: item.entry.symbol ? `${item.entry.symbol} (#${idx + 1})` : `#${idx + 1}`,
    });

    if (item.outcome === "WIN") {
      winsCount++;
      grossWin += p > 0 ? p : 0;
      curWinStreak++;
      curLossStreak = 0;
      if (curWinStreak > maxWinStreak) maxWinStreak = curWinStreak;
    } else if (item.outcome === "LOSE") {
      lossesCount++;
      grossLoss += p < 0 ? Math.abs(p) : 0;
      curLossStreak++;
      curWinStreak = 0;
      if (curLossStreak > maxLossStreak) maxLossStreak = curLossStreak;
    } else {
      drawsCount++;
      curWinStreak = 0;
      curLossStreak = 0;
    }
  });

  const totalTrades = resolved.length;
  const winRate = totalTrades > 0 ? Math.round((winsCount / totalTrades) * 100) : 0;
  const profitFactor =
    grossLoss > 0 ? Number((grossWin / grossLoss).toFixed(2)) : grossWin > 0 ? 99.99 : null;
  const expectancy = totalTrades > 0 ? netProfit / totalTrades : 0;
  const avgWin = winsCount > 0 ? grossWin / winsCount : 0;
  const avgLoss = lossesCount > 0 ? grossLoss / lossesCount : 0;

  // 2. Theo phương pháp
  const methodMap = new Map<
    string,
    {
      name: string;
      total: number;
      wins: number;
      losses: number;
      draws: number;
      netProfit: number;
      rrSum: number;
      rrCount: number;
    }
  >();

  for (const item of resolved) {
    const mKey = item.entry.methodId || "__NONE__";
    const mName = item.entry.methodName || "Chưa gắn phương pháp";
    if (!methodMap.has(mKey)) {
      methodMap.set(mKey, {
        name: mName,
        total: 0,
        wins: 0,
        losses: 0,
        draws: 0,
        netProfit: 0,
        rrSum: 0,
        rrCount: 0,
      });
    }
    const m = methodMap.get(mKey)!;
    m.total++;
    m.netProfit += item.profit;
    if (item.outcome === "WIN") m.wins++;
    else if (item.outcome === "LOSE") m.losses++;
    else m.draws++;
    if (item.rr !== null) {
      m.rrSum += item.rr;
      m.rrCount++;
    }
  }

  const rawMethods: MethodStat[] = Array.from(methodMap.entries())
    .map(([key, m]) => ({
      key,
      name: m.name,
      total: m.total,
      wins: m.wins,
      losses: m.losses,
      draws: m.draws,
      winRate: m.total > 0 ? Math.round((m.wins / m.total) * 100) : 0,
      netProfit: m.netProfit,
      avgRR: m.rrCount > 0 ? Number((m.rrSum / m.rrCount).toFixed(2)) : null,
      isBest: false,
    }))
    .sort((a, b) => b.netProfit - a.netProfit);

  if (rawMethods.length > 0 && rawMethods[0].netProfit > 0) {
    rawMethods[0].isBest = true;
  }

  // 3. Theo hướng (Buy / Sell) và Phiên (Á / Âu / Mỹ)
  const buildSegment = (
    key: string,
    label: string,
    items: typeof resolved,
    tooltip?: string
  ): SegmentStat => {
    let wins = 0;
    let losses = 0;
    let draws = 0;
    let segProfit = 0;
    for (const it of items) {
      segProfit += it.profit;
      if (it.outcome === "WIN") wins++;
      else if (it.outcome === "LOSE") losses++;
      else draws++;
    }
    const total = items.length;
    return {
      key,
      label,
      tooltip,
      total,
      wins,
      losses,
      draws,
      winRate: total > 0 ? Math.round((wins / total) * 100) : 0,
      netProfit: segProfit,
    };
  };

  const directionStats: SegmentStat[] = [
    buildSegment("BUY", "Buy", resolved.filter((i) => i.entry.direction === "BUY")),
    buildSegment("SELL", "Sell", resolved.filter((i) => i.entry.direction === "SELL")),
  ];

  const sessionStats: SegmentStat[] = [
    buildSegment(
      "ASIA",
      "Phiên Á",
      resolved.filter((i) => i.vnDate && getSessionKey(i.vnDate) === "ASIA"),
      SESSION_TOOLTIPS.ASIA
    ),
    buildSegment(
      "EUROPE",
      "Phiên Âu",
      resolved.filter((i) => i.vnDate && getSessionKey(i.vnDate) === "EUROPE"),
      SESSION_TOOLTIPS.EUROPE
    ),
    buildSegment(
      "US",
      "Phiên Mỹ",
      resolved.filter((i) => i.vnDate && getSessionKey(i.vnDate) === "US"),
      SESSION_TOOLTIPS.US
    ),
  ];

  // 5. Dải 6 tháng gần nhất (theo giờ Asia/Ho_Chi_Minh)
  const { year: curYear, month: curMonth } = getCurrentVNYearMonth();
  const monthBuckets: { year: number; month: number }[] = [];
  for (let offset = 5; offset >= 0; offset--) {
    const d = new Date(curYear, curMonth - offset, 1);
    monthBuckets.push({ year: d.getFullYear(), month: d.getMonth() });
  }

  const rawMonths = monthBuckets.map(({ year, month }) => {
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const firstDayIndex = (new Date(year, month, 1).getDay() + 6) % 7; // Mon = 0
    const daysMap: Record<number, DayCellStat> = {};
    let mProfit = 0;
    let mTrades = 0;

    for (const item of resolved) {
      if (item.vnDate && item.vnDate.year === year && item.vnDate.month === month) {
        const day = item.vnDate.day;
        if (!daysMap[day]) daysMap[day] = { day, trades: 0, profit: 0 };
        daysMap[day].trades++;
        daysMap[day].profit += item.profit;
        mProfit += item.profit;
        mTrades++;
      }
    }

    return {
      year,
      month,
      key: `${year}-${String(month + 1).padStart(2, "0")}`,
      label: `Tháng ${month + 1}`,
      fullLabel: `Tháng ${month + 1}/${year}`,
      netProfit: mProfit,
      trades: mTrades,
      daysInMonth,
      firstDayIndex,
      daysMap,
    };
  });

  const maxAbsMonth = Math.max(
    ...rawMonths.map((m) => Math.abs(m.netProfit)),
    1
  );

  const monthlyStats: MonthSummaryStat[] = rawMonths.map((m) => ({
    ...m,
    barRatio: m.trades > 0 ? Math.max(8, Math.round((Math.abs(m.netProfit) / maxAbsMonth) * 100)) : 0,
  }));

  // 6. Theo khung giờ từ 7h -> 00:00 (giờ VN)
  const TARGET_HOURS = [7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 0];
  const hourBuckets = new Map<number, { wins: number; losses: number; draws: number; total: number }>();
  for (const h of TARGET_HOURS) {
    hourBuckets.set(h, { wins: 0, losses: 0, draws: 0, total: 0 });
  }
  for (const item of resolved) {
    if (!item.vnDate) continue;
    const bucket = hourBuckets.get(item.vnDate.hour);
    if (!bucket) continue;
    bucket.total++;
    if (item.outcome === "WIN") bucket.wins++;
    else if (item.outcome === "LOSE") bucket.losses++;
    else bucket.draws++;
  }
  const hourlyStats: HourlyStat[] = TARGET_HOURS.map((hour) => {
    const b = hourBuckets.get(hour)!;
    return {
      hour,
      label: hour === 0 ? "00:00" : `${hour}h`,
      total: b.total,
      wins: b.wins,
      losses: b.losses,
      draws: b.draws,
      winRate: b.total > 0 ? Math.round((b.wins / b.total) * 100) : 0,
    };
  });

  // 7. Theo thứ (Thứ 2 -> Thứ 6) kèm chi tiết Phiên Á / Âu / Mỹ
  const WEEKDAY_DEFS = [
    { dayIndex: 1, label: "Thứ 2" },
    { dayIndex: 2, label: "Thứ 3" },
    { dayIndex: 3, label: "Thứ 4" },
    { dayIndex: 4, label: "Thứ 5" },
    { dayIndex: 5, label: "Thứ 6" },
  ];
  const SESSION_DEFS: { key: "ASIA" | "EUROPE" | "US"; label: string }[] = [
    { key: "ASIA", label: "Phiên Á" },
    { key: "EUROPE", label: "Phiên Âu" },
    { key: "US", label: "Phiên Mỹ" },
  ];

  const weekdayBuckets = new Map<
    number,
    {
      wins: number;
      losses: number;
      draws: number;
      total: number;
      sessions: Record<"ASIA" | "EUROPE" | "US", { wins: number; losses: number; draws: number; total: number }>;
    }
  >();

  for (const w of WEEKDAY_DEFS) {
    weekdayBuckets.set(w.dayIndex, {
      wins: 0,
      losses: 0,
      draws: 0,
      total: 0,
      sessions: {
        ASIA: { wins: 0, losses: 0, draws: 0, total: 0 },
        EUROPE: { wins: 0, losses: 0, draws: 0, total: 0 },
        US: { wins: 0, losses: 0, draws: 0, total: 0 },
      },
    });
  }

  for (const item of resolved) {
    if (!item.vnDate) continue;
    const dayOfWeek = new Date(
      Date.UTC(item.vnDate.year, item.vnDate.month, item.vnDate.day)
    ).getUTCDay();
    const dayBucket = weekdayBuckets.get(dayOfWeek);
    if (!dayBucket) continue;

    dayBucket.total++;
    const sessionKey = getSessionKey(item.vnDate);
    const sBucket = dayBucket.sessions[sessionKey];
    sBucket.total++;

    if (item.outcome === "WIN") {
      dayBucket.wins++;
      sBucket.wins++;
    } else if (item.outcome === "LOSE") {
      dayBucket.losses++;
      sBucket.losses++;
    } else {
      dayBucket.draws++;
      sBucket.draws++;
    }
  }

  const weekdayStats: WeekdayStat[] = WEEKDAY_DEFS.map(({ dayIndex, label }) => {
    const d = weekdayBuckets.get(dayIndex)!;
    const sessions: WeekdaySessionStat[] = SESSION_DEFS.map(({ key, label: sLabel }) => {
      const s = d.sessions[key];
      return {
        key,
        label: sLabel,
        wins: s.wins,
        losses: s.losses,
        draws: s.draws,
        total: s.total,
        winRate: s.total > 0 ? Math.round((s.wins / s.total) * 100) : 0,
      };
    });
    return {
      dayIndex,
      label,
      total: d.total,
      wins: d.wins,
      losses: d.losses,
      draws: d.draws,
      winRate: d.total > 0 ? Math.round((d.wins / d.total) * 100) : 0,
      sessions,
    };
  });

  // 8. Theo sản phẩm / cặp tiền (Vàng, BTC, ...)
  const symbolMap = new Map<
    string,
    {
      name: string;
      total: number;
      wins: number;
      losses: number;
      draws: number;
      netProfit: number;
      rrSum: number;
      rrCount: number;
    }
  >();

  for (const item of resolved) {
    const rawSymbol = (item.entry.symbol || "").trim();
    const sKey = rawSymbol ? rawSymbol.toUpperCase() : "__NONE__";
    const sName = rawSymbol ? rawSymbol.toUpperCase() : "Chưa gắn cặp";
    if (!symbolMap.has(sKey)) {
      symbolMap.set(sKey, {
        name: sName,
        total: 0,
        wins: 0,
        losses: 0,
        draws: 0,
        netProfit: 0,
        rrSum: 0,
        rrCount: 0,
      });
    }
    const s = symbolMap.get(sKey)!;
    s.total++;
    s.netProfit += item.profit;
    if (item.outcome === "WIN") s.wins++;
    else if (item.outcome === "LOSE") s.losses++;
    else s.draws++;
    if (item.rr !== null) {
      s.rrSum += item.rr;
      s.rrCount++;
    }
  }

  const symbolStats: MethodStat[] = Array.from(symbolMap.entries())
    .map(([key, s]) => ({
      key,
      name: s.name,
      total: s.total,
      wins: s.wins,
      losses: s.losses,
      draws: s.draws,
      winRate: s.total > 0 ? Math.round((s.wins / s.total) * 100) : 0,
      netProfit: s.netProfit,
      avgRR: s.rrCount > 0 ? Number((s.rrSum / s.rrCount).toFixed(2)) : null,
      isBest: false,
    }))
    .sort((a, b) => b.netProfit - a.netProfit);

  if (symbolStats.length > 0 && symbolStats[0].netProfit > 0) {
    symbolStats[0].isBest = true;
  }

  return {
    totalTrades,
    winsCount,
    lossesCount,
    drawsCount,
    netProfit,
    winRate,
    profitFactor,
    expectancy,
    maxDrawdown,
    equityCurve,
    methodStats: rawMethods,
    directionStats,
    sessionStats,
    maxWinStreak,
    maxLossStreak,
    avgWin,
    avgLoss,
    monthlyStats,
    hourlyStats,
    weekdayStats,
    symbolStats,
  };
}