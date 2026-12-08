// The engine commits a single serialized snapshot synchronously before acknowledging actions.
export class DatabaseSync {
  constructor(key) {
    this.key = key;
  }
  exec() {}
  prepare(query) {
    if (query.startsWith("SELECT")) {
      return {
        get: () => {
          const body = localStorage.getItem(this.key);
          return body === null ? undefined : { body };
        },
      };
    }
    return { run: (body) => localStorage.setItem(this.key, body) };
  }
  close() {}
}
