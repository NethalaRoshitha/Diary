
export interface Memory {
  date: string; // YYYY-MM-DD
  caption: string;
  image: string; // Base64 data
}

export type Memories = Record<string, Memory>;
