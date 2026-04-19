declare module "node:sqlite" {
  export type StatementSync = {
    run: (...values: unknown[]) => {
      changes: number;
      lastInsertRowid: bigint | number;
    };
    get: (...values: unknown[]) => unknown;
    all: (...values: unknown[]) => unknown[];
  };

  export class DatabaseSync {
    constructor(filename: string);
    exec(sql: string): void;
    prepare(sql: string): StatementSync;
  }
}

