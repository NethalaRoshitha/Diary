
export interface Memory {
  id?: string;
  date: string; // YYYY-MM-DD
  caption: string;
  imageData: string; // Base64 data
  ownerId: string;
}

export type Memories = Record<string, Memory>;
