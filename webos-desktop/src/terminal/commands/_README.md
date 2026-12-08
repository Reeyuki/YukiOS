# Terminal command plugins

Drop a file at `src/terminal/commands/<name>.js` (files starting with `_` are ignored) and export one command object, or an array of them:

```js
export default {
  name: "hello",
  names: ["hello", "hi"],
  description: "Say hello",
  usage: "hello [name]",
  override: false,
  async run(args, ctx) {
    ctx.print(`hello ${args.join(" ") || "world"}`);
    return { exitCode: 0 };
  },
};
```

Contract
- `run(args, ctx)` may be `async`; return `{ exitCode?, output? }` or nothing (treated as exitCode 0).
- `ctx` exposes `print`, `printError`, `printInline`, `env`, `fs`, `pathToAbs`, `resolvePath`, `getPath`, `setPath`, `hasCommand`, `executeCommand`, `signal`, `formatSize`, `rawMode`, `altScreen`.
- Plugins load after builtins; without `override: true` a plugin cannot replace a command that already exists.
- `CommandRegistry` API (`register`, `has`, `get`, `getNames`, `execute`) is unchanged.
