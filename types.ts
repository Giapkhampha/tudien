
export interface DictionaryExample {
  original: string;
  translated: string;
}

export interface DictionaryEntry {
  word: string;
  pronunciation: string;
  vietnameseMeaning: string;
  explanation: string;
  examples: DictionaryExample[];
  imageUrl?: string;
}
