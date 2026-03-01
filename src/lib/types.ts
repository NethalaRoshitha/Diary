
export interface Memory {
  id?: string;
  date: string; // YYYY-MM-DD
  caption: string;
  imageData: string; // Base64 data
  ownerId: string;
  mood?: string; // Daily mood emoji
  reflection?: string; // Daily diary entry
}

export type Memories = Record<string, Memory>;
