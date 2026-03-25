import { Client, Session } from "@heroiclabs/nakama-js";
import type { Socket, Match } from "@heroiclabs/nakama-js";

const NAKAMA_HOST = import.meta.env.VITE_NAKAMA_HOST || "127.0.0.1";
const NAKAMA_PORT = import.meta.env.VITE_NAKAMA_PORT || "7350";
const NAKAMA_KEY = import.meta.env.VITE_NAKAMA_KEY || "defaultkey";
const NAKAMA_SSL = import.meta.env.VITE_NAKAMA_SSL === "true";

class NakamaClient {
  client: Client;
  session: Session | null = null;
  socket: Socket | null = null;

  constructor() {
    this.client = new Client(NAKAMA_KEY, NAKAMA_HOST, NAKAMA_PORT, NAKAMA_SSL);
  }

  async authenticate(username: string): Promise<Session> {
    const deviceId = username.toLowerCase().replace(/[^a-z0-9]/g, '') + '_' + Math.random().toString(36).substr(2, 6);
    this.session = await this.client.authenticateDevice(deviceId, true, username);
    return this.session;
  }

  async connect(): Promise<Socket> {
    if (!this.session) throw new Error("Not authenticated");
    this.socket = this.client.createSocket(NAKAMA_SSL, false);
    await this.socket.connect(this.session, true);
    return this.socket;
  }

  async findMatch(mode: "classic" | "timed"): Promise<string> {
    if (!this.session) throw new Error("Not authenticated");
    const res = await this.client.rpc(this.session, "find_match", { mode } as any);
    const data = typeof res.payload === 'string' ? JSON.parse(res.payload) : res.payload;
    return data.matchId;
  }

  async joinMatch(matchId: string): Promise<Match> {
    if (!this.socket) throw new Error("Not connected");
    return await this.socket.joinMatch(matchId);
  }

  sendMove(matchId: string, position: number) {
    if (!this.socket) throw new Error("Not connected");
    this.socket.sendMatchState(matchId, 1, JSON.stringify({ position }));
  }

  async leaveMatch(matchId: string) {
    if (!this.socket) return;
    await this.socket.leaveMatch(matchId);
  }

  async getLeaderboard(): Promise<any> {
    if (!this.session) throw new Error("Not authenticated");
    const res = await this.client.rpc(this.session, "get_leaderboard", {} as any);
    return typeof res.payload === 'string' ? JSON.parse(res.payload) : res.payload;
  }

  async getStats(userId?: string): Promise<any> {
    if (!this.session) throw new Error("Not authenticated");
    const res = await this.client.rpc(this.session, "get_stats", { userId: userId || this.session.user_id } as any);
    return typeof res.payload === 'string' ? JSON.parse(res.payload) : res.payload;
  }

  getUserId(): string {
    return this.session?.user_id || "";
  }

  getUsername(): string {
    return this.session?.username || "";
  }

  disconnect() {
    this.socket?.disconnect(false);
    this.socket = null;
  }
}

export const nakamaClient = new NakamaClient();
export const OP_MOVE = 1;
export const OP_STATE_UPDATE = 2;
export const OP_GAME_OVER = 3;
export const OP_OPPONENT_LEFT = 4;
