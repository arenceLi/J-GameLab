window.MuseumRegistry = {
  modules: [],
  register(module) {
    if (!module || !module.id) return;
    if (this.modules.some((item) => item.id === module.id)) return;
    this.modules.push(module);
  },
  list() {
    return this.modules.slice();
  },
};
