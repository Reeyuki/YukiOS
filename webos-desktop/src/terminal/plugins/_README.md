# Terminal lifecycle plugins

Drop a file at `src/terminal/plugins/<name>.js` (files starting with `_` are ignored) and export one plugin object, or an array of them:

```js
export default {
  id: "history-file",
  init(terminal) {
    // runs once at the end of TerminalApp setup
  },
  onCommand(line, terminal) {
    // runs before each command line is executed
  },
  onExit(terminal) {
    // runs when the terminal exits
  },
};
```

Contract
- `init(terminal)` is called once at the end of TerminalApp setup.
- `onCommand?(line, terminal)` is called before a command line executes.
- `onExit?(terminal)` is called when the terminal exits.
- `id` must be unique across plugins.
