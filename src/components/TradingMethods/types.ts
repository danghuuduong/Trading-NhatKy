export interface Method {
  conditionIds: any;
  linkedSubConditions: any;
  id: string;
  name: string;
  steps: string[];        // Step texts: ["Check D1 trend", "Identify H4 key levels", ...]
  createdAt: string;
}
