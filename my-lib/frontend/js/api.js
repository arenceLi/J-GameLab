window.MuseumAPI = {
  async get(path) {
    const response = await fetch(path, { cache: "no-store" });
    if (!response.ok) {
      throw new Error("读取失败");
    }
    return response.json();
  },
  listGames() {
    return this.get("/api/games");
  },
  getMemory(gameId) {
    return this.get(`/api/games/${gameId}/memory`);
  },
  listModules() {
    return this.get("/api/modules");
  },
  async send(path, method, body) {
    const response = await fetch(path, {
      method,
      cache: "no-store",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(data.detail || "操作失败");
    }
    return data;
  },
  renameGame(gameId, name) {
    return this.send(`/api/games/${gameId}`, "PATCH", { name });
  },
  deleteGame(gameId, password) {
    return this.send(`/api/games/${gameId}/delete`, "POST", { password });
  },
};
