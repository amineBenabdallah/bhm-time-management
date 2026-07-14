export type ParsedTimeClockRow = {
  matricule: string | null;
  fullName: string | null;
  workDate: Date | null;
  checkIn: string | null;
  checkOut: string | null;
  workedMinutes: number | null;
  errors: string[];
  rawData: Record<string, string>;
};

export type TimeClockImportSummary = {
  total: number;
  valid: number;
  invalid: number;
  matchedEmployees: number;
  unmatchedEmployees: number;
};
