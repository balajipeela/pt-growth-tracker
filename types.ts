export interface DataPoint {
  id: string;
  date: string; // YYYY-MM-DD
  corrects: number;
  errors: number;
  duration: number; // in seconds
}

export interface PhaseChangeLine {
  id: string;
  date: string; // YYYY-MM-DD
  label: string;
}

export interface Pinpoint {
  id: string;
  name: string;
  items: string[];
  data: DataPoint[];
  phaseChangeLines: PhaseChangeLine[];
}

export interface Learner {
  id: string;
  name: string;
  pinpoints: Pinpoint[];
}
