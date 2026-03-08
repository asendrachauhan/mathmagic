export interface Child {
  _id: string;
  name: string;
  age: number;
  grade: string;
  avatar?: string | null;
  points: number;
  level: string;
  badges: string[];
  streak: number;
  lastSessionDate?: string | null;
}

export const AVATAR_OPTIONS = ['🦁', '🐯', '🐻', '🦊', '🐼', '🐨', '🐸', '🦄', '🐲', '🤖'] as const;
export const GRADES = ['1', '2', '3', '4', '5'] as const;
