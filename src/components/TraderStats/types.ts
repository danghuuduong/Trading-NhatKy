export interface EquityPoint {
  index: number;
  cumulative: number;
  profit: number;
  label: string;
}

export interface MethodStat {
  key: string;
  name: string;
  total: number;
  wins: number;
  losses: number;
  draws: number;
  winRate: number;
  netProfit: number;
  avgRR: number | null;
  isBest: boolean;
}

export interface SegmentStat {
  key: string;
  label: string;
  tooltip?: string;
  total: number;
  wins: number;
  losses: number;
  draws: number;
  winRate: number;
  netProfit: number;
}

export interface DayCellStat {
  day: number;
  trades: number;
  profit: number;
}

export interface MonthSummaryStat {
  year: number;
  month: number; // 0-11
  key: string; // "YYYY-MM"
  label: string; // "Tháng n"
  fullLabel: string; // "Tháng n/yyyy"
  netProfit: number;
  trades: number;
  barRatio: number; // 0 - 100
  daysInMonth: number;
  firstDayIndex: number; // 0 (Mon) - 6 (Sun)
  daysMap: Record<number, DayCellStat>;
}

export interface HourlyStat {
  hour: number; // 7..23, 0
  label: string; // "7h".."23h", "00:00"
  total: number;
  wins: number;
  losses: number;
  draws: number;
  winRate: number;
}

export interface WeekdaySessionStat {
  key: "ASIA" | "EUROPE" | "US";
  label: string;
  wins: number;
  losses: number;
  draws: number;
  total: number;
  winRate: number;
}

export interface WeekdayStat {
  dayIndex: number; // 1 (Thứ 2) .. 5 (Thứ 6)
  label: string; // "Thứ 2" .. "Thứ 6"
  total: number;
  wins: number;
  losses: number;
  draws: number;
  winRate: number;
  sessions: WeekdaySessionStat[];
}

export interface TraderStatsData {
  totalTrades: number;
  winsCount: number;
  lossesCount: number;
  drawsCount: number;
  netProfit: number;
  winRate: number;
  profitFactor: number | null;
  expectancy: number;
  maxDrawdown: number;
  equityCurve: EquityPoint[];
  methodStats: MethodStat[];
  directionStats: SegmentStat[];
  sessionStats: SegmentStat[];
  maxWinStreak: number;
  maxLossStreak: number;
  avgWin: number;
  avgLoss: number;
  monthlyStats: MonthSummaryStat[];
  hourlyStats: HourlyStat[];
  weekdayStats: WeekdayStat[];
  symbolStats: MethodStat[];
}
