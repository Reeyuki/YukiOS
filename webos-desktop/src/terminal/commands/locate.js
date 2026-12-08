export default {
  name: "locate",
  description: "locate files by name pattern",
  usage: "locate <pattern>",
  async run(args, ctx) {
    if (!args.length) {
      ctx.printError("locate: missing pattern");
      return { exitCode: 1 };
    }
    const pattern = args[0];
    const results = [];
    async function walk(path) {
      try {
        const entries = await ctx.fs.getFolder(path);
        for (const [name, entry] of Object.entries(entries)) {
          const fullPath = path + "/" + name;
          if (fullPath.includes(pattern)) results.push(fullPath);
          if (entry.type !== "file") await walk(fullPath);
        }
      } catch {}
    }
    const root =
      ctx.env.get("HOME") || "/home/" + (ctx.env.get("USER") || "guest");
    await walk(root);
    for (const r of results) ctx.print(r);
    if (results.length === 0)
      ctx.print(`locate: no results for '${pattern}'`);
  },
};
