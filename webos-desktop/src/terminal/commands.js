import { loadCommandPlugins } from "./commandPlugins.js";

export class CommandRegistry {
  constructor() {
    this.commands = new Map();
    this.registerBuiltins();
    this.loadPlugins();
  }

  register(name, handler) {
    this.commands.set(name, handler);
  }

  has(name) {
    return this.commands.has(name);
  }

  get(name) {
    return this.commands.get(name);
  }

  getNames() {
    return Array.from(this.commands.keys()).sort();
  }

  async execute(name, args, context) {
    const handler = this.commands.get(name);
    if (!handler) return { exitCode: 127 };
    try {
      const result = await (
        typeof handler.run === "function"
          ? handler.run(args, context)
          : handler(args, context)
      );
      return { exitCode: result?.exitCode ?? 0, output: result?.output };
    } catch (err) {
      if (context.printError) context.printError(`${name}: ${err.message}`);
      return { exitCode: 1 };
    }
  }

  registerBuiltins() {
    // Builtins (lolcat, locate) now live as plugins in
    // src/terminal/commands/*.js and are loaded by loadPlugins().
    // Kept as an API seam for external callers.
  }

  loadPlugins() {
    for (const plugin of loadCommandPlugins()) {
      const names = plugin.names;
      for (const name of names) {
        if (this.commands.has(name) && !plugin.override) continue;
        this.register(name, plugin);
      }
    }
  }
}
