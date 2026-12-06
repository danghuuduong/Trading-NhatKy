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
}
