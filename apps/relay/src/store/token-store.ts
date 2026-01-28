export class TokenStore {
  private tokens: Set<string> = new Set();

  constructor(initialTokens?: string[]) {
    if (initialTokens) {
      initialTokens.forEach(t => this.tokens.add(t));
    }
  }

  add(token: string): void {
    this.tokens.add(token);
  }

  remove(token: string): boolean {
    return this.tokens.delete(token);
  }

  has(token: string): boolean {
    return this.tokens.has(token);
  }

  list(): string[] {
    return Array.from(this.tokens);
  }

  size(): number {
    return this.tokens.size;
  }
}
