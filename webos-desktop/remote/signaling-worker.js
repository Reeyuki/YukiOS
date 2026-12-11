import { DurableObject } from "cloudflare:workers";

export class Room extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.host = null;
    this.client = null;
    this.pendingClient = null;
    this.pendingTimer = null;
    this.joinAttempts = [];
    this.env = env;
  }

  clearPendingTimer() {
    if (this.pendingTimer !== null && this.pendingTimer !== undefined) {
      clearTimeout(this.pendingTimer);
      this.pendingTimer = null;
    }
  }

  async getTurnCreds() {
    if (!this.env.TURN_SECRET || !this.env.TURN_URL) return null;
    const expiry = Math.floor(Date.now() / 1000) + 14400;
    const username = expiry + ":yukios";
    const key = await crypto.subtle.importKey(
      "raw",
      new TextEncoder().encode(this.env.TURN_SECRET),
      { name: "HMAC", hash: "SHA-1" },
      false,
      ["sign"],
    );
    const sig = await crypto.subtle.sign(
      "HMAC",
      key,
      new TextEncoder().encode(username),
    );
    const credential = btoa(String.fromCharCode(...new Uint8Array(sig)));
    return {
      urls: [this.env.TURN_URL],
      username,
      credential,
    };
  }

  async fetch(request) {
    const url = new URL(request.url);
    const role = url.searchParams.get("role") || "";
    const roomParam = (url.searchParams.get("room") || "")
      .replace(/[-\s]/g, "")
      .slice(0, 6)
      .toUpperCase();

    if (request.headers.get("Upgrade") !== "websocket") {
      return new Response("YukiOS Remote Desktop Signaling", { status: 200 });
    }

    const pair = new WebSocketPair();
    const [client, server] = [pair[0], pair[1]];
    server.accept();

    server.addEventListener("message", async (event) => {
      if (typeof event.data === "string" && event.data.length > 4000000) {
        server.send(
          JSON.stringify({ type: "error", message: "Message too large" }),
        );
        return;
      }
      try {
        const msg = JSON.parse(event.data);
        await this.handleMessage(server, msg, roomParam);
      } catch (err) {
        server.send(
          JSON.stringify({ type: "error", message: "Invalid message" }),
        );
      }
    });

    server.addEventListener("close", () => {
      this.handleClose(server);
    });

    server.addEventListener("error", () => {
      this.handleClose(server);
    });

    return new Response(null, { status: 101, webSocket: client });
  }

  async handleMessage(server, msg, roomParam) {
    switch (msg.type) {
      case "register-host":
        if (this.host) {
          server.send(
            JSON.stringify({
              type: "error",
              message: "Room already has a host",
            }),
          );
          server.close?.();
          return;
        }
        this.host = server;
        const turn = await this.getTurnCreds();
        server.send(
          JSON.stringify({ type: "host-registered", room: roomParam, turn }),
        );
        break;

      case "join-as-client": {
        const now = Date.now();
        this.joinAttempts = this.joinAttempts.filter(
          (timestamp) => now - timestamp < 60000,
        );
        if (this.joinAttempts.length >= 10) {
          server.send(
            JSON.stringify({
              type: "error",
              message: "Too many join attempts",
            }),
          );
          server.close?.();
          return;
        }
        this.joinAttempts.push(now);
        if (!this.host) {
          server.send(
            JSON.stringify({ type: "error", message: "Host not ready" }),
          );
          return;
        }
        if (this.client) {
          server.send(
            JSON.stringify({ type: "error", message: "Room already occupied" }),
          );
          server.close?.();
          return;
        }
        if (this.pendingClient) {
          server.send(
            JSON.stringify({
              type: "error",
              message: "Join request pending",
            }),
          );
          server.close?.();
          return;
        }
        this.pendingClient = server;
        this.pendingTimer = setTimeout(() => {
          if (!this.pendingClient) return;
          const pendingSocket = this.pendingClient;
          this.pendingClient = null;
          this.pendingTimer = null;
          try {
            pendingSocket.send(
              JSON.stringify({
                type: "error",
                message: "Approval timed out",
              }),
            );
          } catch (err) {}
          pendingSocket.close?.();
        }, 60000);
        if (
          this.pendingTimer &&
          typeof this.pendingTimer.unref === "function"
        ) {
          this.pendingTimer.unref();
        }
        this.host.send(JSON.stringify({ type: "client-join-request" }));
        break;
      }

      case "client-approve": {
        if (server !== this.host) break;
        if (!this.pendingClient) break;
        const pendingSocket = this.pendingClient;
        if (msg.approve === true) {
          this.client = pendingSocket;
          this.pendingClient = null;
          this.clearPendingTimer();
          this.host.send(JSON.stringify({ type: "client-joined" }));
          const turnApproved = await this.getTurnCreds();
          pendingSocket.send(
            JSON.stringify({ type: "room-joined", turn: turnApproved }),
          );
        } else {
          this.pendingClient = null;
          this.clearPendingTimer();
          pendingSocket.send(
            JSON.stringify({
              type: "rejected",
              reason: "Host declined the connection",
            }),
          );
          pendingSocket.close?.();
        }
        break;
      }

      case "offer":
        if (server !== this.client) break;
        if (this.host) {
          this.host.send(
            JSON.stringify({ type: "offer", sdp: msg.sdp, codec: msg.codec }),
          );
        }
        break;

      case "answer":
        if (server !== this.host) break;
        if (this.client) {
          this.client.send(JSON.stringify({ type: "answer", sdp: msg.sdp }));
        }
        break;

      case "ice-candidate": {
        const isHost = server === this.host;
        const isClient = server === this.client;
        if (!isHost && !isClient) break;
        const target = isHost ? this.client : this.host;
        if (target) {
          target.send(
            JSON.stringify({ type: "ice-candidate", candidate: msg.candidate }),
          );
        }
        break;
      }

      case "input-event":
        if (server !== this.client) break;
        if (this.host) {
          this.host.send(
            JSON.stringify({ type: "input-event", input: msg.input }),
          );
        }
        break;

      case "frame-data": {
        const isHost = server === this.host;
        const isClient = server === this.client;
        if (!isHost && !isClient) break;
        const fdTarget = isHost ? this.client : this.host;
        if (fdTarget) {
          fdTarget.send(
            JSON.stringify({
              type: "frame-data",
              data: msg.data,
              ts: msg.ts,
              from: isHost ? "host" : "client",
            }),
          );
        }
        break;
      }
    }
  }

  handleClose(server) {
    if (this.pendingClient === server) {
      this.pendingClient = null;
      this.clearPendingTimer();
    }
    if (this.host === server) {
      if (this.client) {
        this.client.send(JSON.stringify({ type: "host-disconnected" }));
      }
      if (this.pendingClient) {
        const pendingSocket = this.pendingClient;
        this.pendingClient = null;
        this.clearPendingTimer();
        pendingSocket.close?.();
      }
      this.host = null;
      this.client = null;
    } else if (this.client === server) {
      if (this.host) {
        this.host.send(JSON.stringify({ type: "client-disconnected" }));
      }
      this.client = null;
    }
  }
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const rawRoom = url.searchParams.get("room");

    let roomId;
    if (rawRoom !== null) {
      const normalizedRoom = rawRoom.replace(/[-\s]/g, "").toUpperCase();
      if (!/^[A-Z0-9]{6}$/.test(normalizedRoom)) {
        return new Response(JSON.stringify({ error: "Invalid room code" }), {
          status: 400,
          headers: { "Content-Type": "application/json" },
        });
      }
      roomId = env.ROOMS.idFromName(normalizedRoom);
    } else {
      roomId = env.ROOMS.newUniqueId();
    }

    const stub = env.ROOMS.get(roomId);
    return stub.fetch(request);
  },
};
