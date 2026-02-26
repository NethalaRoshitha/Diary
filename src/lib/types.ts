
export interface Memory {
  id?: string;
  date: string; // YYYY-MM-DD
  caption: string;
  imageData: string; // Base64 data
  ownerId: string;
  mood?: string; // Daily mood emoji
}

export type Memories = Record<string, Memory>;
