const { createApp } = Vue;

createApp({
  data() {
    return {
      games: [],
      loading: true,
      error: "",
      query: "",
      flipped: {},
      playGame: null,
      memoryGame: null,
      memoryHtml: "",
      memoryLoading: false,
      manageGame: null,
      manageStep: "menu",
      editName: "",
      deletePassword: "",
      manageError: "",
      manageBusy: false,
      modules: window.MuseumRegistry.list(),
    };
  },
  computed: {
    visibleGames() {
      const keyword = this.query.trim();
      if (!keyword) return this.games;
      return this.games.filter((game) =>
        [game.name, game.summary, game.id].join(" ").includes(keyword)
      );
    },
    playableCount() {
      return this.games.filter((game) => game.playable).length;
    },
  },
  methods: {
    async loadGames() {
      if (!this.games.length) this.loading = true;
      this.error = "";
      try {
        const data = await window.MuseumAPI.listGames();
        this.games = data.games || [];
      } catch (error) {
        this.error = "博物馆的灯还没亮起来，请让爸爸妈妈看看服务有没有打开。";
      } finally {
        this.loading = false;
      }
    },
    isFlipped(game) {
      return Boolean(this.flipped[game.id]);
    },
    flipCard(game) {
      this.flipped = { ...this.flipped, [game.id]: !this.flipped[game.id] };
    },
    detailOf(game) {
      return game.detail || game.intro || { story: game.summary || "" };
    },
    versionsOf(game) {
      const items = (game.versions || []).map((entry) => ({
        version: entry.version || entry.id,
        play_url: entry.play_url,
        latest: Boolean(entry.latest),
      })).filter((entry) => entry.version && entry.play_url);
      if (items.length) return items;
      if (game.playable && game.version) {
        return [{ version: game.version, play_url: game.play_url, latest: true }];
      }
      return [];
    },
    openPlay(game, versionItem) {
      const item = versionItem || this.versionsOf(game).find((entry) => entry.latest) || this.versionsOf(game)[0];
      if (!item || !item.play_url) return;
      this.playGame = {
        ...game,
        version: item.version,
        play_url: item.play_url,
      };
      this.$nextTick(() => {
        const frame = this.$refs.playFrame;
        if (frame) frame.focus();
      });
    },
    closePlay() {
      this.playGame = null;
    },
    async openMemory(game) {
      this.memoryGame = game;
      this.memoryHtml = "";
      this.memoryLoading = true;
      try {
        const data = await window.MuseumAPI.getMemory(game.id);
        this.memoryHtml = data.html || "<p>还没有记录。</p>";
      } catch (error) {
        this.memoryHtml = "<p>记录本暂时打不开。</p>";
      } finally {
        this.memoryLoading = false;
      }
    },
    closeMemory() {
      this.memoryGame = null;
      this.memoryHtml = "";
    },
    openManage(game) {
      this.manageGame = game;
      this.manageStep = "menu";
      this.editName = game.name;
      this.deletePassword = "";
      this.manageError = "";
      this.manageBusy = false;
    },
    closeManage() {
      this.manageGame = null;
      this.manageStep = "menu";
      this.editName = "";
      this.deletePassword = "";
      this.manageError = "";
      this.manageBusy = false;
    },
    async saveName() {
      if (!this.manageGame) return;
      this.manageBusy = true;
      this.manageError = "";
      try {
        await window.MuseumAPI.renameGame(this.manageGame.id, this.editName);
        this.closeManage();
        await this.loadGames();
      } catch (error) {
        this.manageError = error.message || "名字没有改成功";
      } finally {
        this.manageBusy = false;
      }
    },
    async confirmDelete() {
      if (!this.manageGame) return;
      this.manageBusy = true;
      this.manageError = "";
      try {
        await window.MuseumAPI.deleteGame(this.manageGame.id, this.deletePassword);
        this.closeManage();
        await this.loadGames();
      } catch (error) {
        this.manageError = error.message || "没有删掉";
      } finally {
        this.manageBusy = false;
      }
    },
    onKey(event) {
      if (event.key === "Escape") {
        this.closePlay();
        this.closeMemory();
        this.closeManage();
      }
    },
  },
  mounted() {
    this.loadGames();
    this.timer = setInterval(() => this.loadGames(), 8000);
    window.addEventListener("keydown", this.onKey);
  },
  unmounted() {
    clearInterval(this.timer);
    window.removeEventListener("keydown", this.onKey);
  },
  template: `
    <div class="hall">
      <header class="hero">
        <div class="hero-badge">小小造梦局</div>
        <h1>Jeffrey的游戏博物馆</h1>
        <p class="hero-lead">每一张卡片，都是一次做好的小冒险。点开就能玩，点卡片还能翻面看介绍和不同版本。</p>
        <div class="hero-tools">
          <label class="search">
            <span>找一找</span>
            <input v-model="query" type="search" placeholder="输入游戏名字" />
          </label>
          <button class="ghost-btn" type="button" @click="loadGames">刷新展厅</button>
        </div>
        <div class="hero-stats">
          <div><strong>{{ games.length }}</strong><span>件作品</span></div>
          <div><strong>{{ playableCount }}</strong><span>可以玩</span></div>
        </div>
      </header>

      <main class="gallery">
        <p v-if="loading && !games.length" class="hint">正在把游戏摆上展台…</p>
        <p v-else-if="error" class="hint error">{{ error }}</p>
        <p v-else-if="!visibleGames.length" class="hint">这里还没有游戏。做好一个新游戏后，卡片会自己出现。</p>

        <article v-for="game in visibleGames" :key="game.id" class="card" :class="{ flipped: isFlipped(game) }">
          <button
            class="manage-icon"
            type="button"
            :aria-label="'管理' + game.name"
            title="管理"
            @click.stop="openManage(game)"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="12" cy="5" r="1.8" />
              <circle cx="12" cy="12" r="1.8" />
              <circle cx="12" cy="19" r="1.8" />
            </svg>
          </button>
          <div class="card-inner">
            <div
              class="card-face card-front"
              role="button"
              tabindex="0"
              :aria-pressed="isFlipped(game)"
              :aria-hidden="isFlipped(game)"
              :aria-label="game.name + '，点一下翻到背面'"
              @click="flipCard(game)"
              @keydown.enter.prevent="flipCard(game)"
              @keydown.space.prevent="flipCard(game)"
            >
              <div class="cover">
                <img :src="game.cover_url || ''" :alt="game.name + ' 的截图'" />
                <span class="cover-play" v-if="game.playable" @click.stop="openPlay(game)">点我试玩</span>
                <span class="cover-play wait" v-else>还在制作</span>
              </div>
              <div class="card-body">
                <div class="card-top">
                  <h2>{{ game.name }}</h2>
                  <span class="tag">{{ game.status }}</span>
                </div>
                <p class="time">{{ game.created_at }} · {{ game.version || '尚无版本' }}</p>
                <p class="summary">{{ game.summary }}</p>
                <div class="card-actions" @click.stop>
                  <button class="play-btn" type="button" :disabled="!game.playable" @click="openPlay(game)">开始玩</button>
                  <button class="memory-btn" type="button" @click="openMemory(game)">看创作记录</button>
                </div>
              </div>
            </div>

            <div class="card-face card-back" :aria-hidden="!isFlipped(game)" @click="flipCard(game)">
              <div class="back-head">
                <strong>{{ game.name }}</strong>
                <span>{{ game.created_at }}</span>
              </div>
              <div class="back-body">
                <p class="back-story">{{ detailOf(game).story }}</p>
                <p v-if="detailOf(game).goal"><b>怎么赢</b>{{ detailOf(game).goal }}</p>
                <p v-if="detailOf(game).controls"><b>怎么玩</b>{{ detailOf(game).controls }}</p>
                <p v-if="detailOf(game).rules"><b>要注意</b>{{ detailOf(game).rules }}</p>
                <p v-if="detailOf(game).tip"><b>小提示</b>{{ detailOf(game).tip }}</p>
              </div>
              <div class="back-versions" @click.stop>
                <span>选一版来玩</span>
                <button
                  v-for="item in versionsOf(game)"
                  :key="item.version"
                  class="version-link"
                  type="button"
                  @click="openPlay(game, item)"
                >
                  {{ item.version }}{{ item.latest ? ' · 最新' : '' }}
                </button>
                <p v-if="!versionsOf(game).length" class="back-wait">这一张还在制作，做好就能玩。</p>
              </div>
            </div>
          </div>
        </article>
      </main>

      <div v-if="playGame" class="overlay" @click.self="closePlay">
        <section class="play-window" role="dialog" aria-modal="true">
          <header class="window-bar">
            <div>
              <strong>{{ playGame.name }}</strong>
              <span>{{ playGame.version }}</span>
            </div>
            <button class="close-btn" type="button" @click="closePlay">关闭</button>
          </header>
          <iframe
            ref="playFrame"
            class="play-frame"
            :src="playGame.play_url"
            :title="playGame.name"
            allow="autoplay; fullscreen"
          ></iframe>
        </section>
      </div>

      <div v-if="memoryGame" class="overlay" @click.self="closeMemory">
        <section class="memory-window" role="dialog" aria-modal="true">
          <header class="window-bar">
            <div>
              <strong>{{ memoryGame.name }} 的创作记录</strong>
              <span>{{ memoryGame.id }}</span>
            </div>
            <button class="close-btn" type="button" @click="closeMemory">关闭</button>
          </header>
          <div class="memory-body">
            <p v-if="memoryLoading">正在打开记录本…</p>
            <div v-else class="memory-html" v-html="memoryHtml"></div>
          </div>
        </section>
      </div>

      <div v-if="manageGame" class="overlay" @click.self="closeManage">
        <section class="manage-window" role="dialog" aria-modal="true">
          <template v-if="manageStep === 'menu'">
            <h2>管理《{{ manageGame.name }}》</h2>
            <p>可以改名字，或者删掉这件作品。</p>
            <div class="manage-actions">
              <button class="memory-btn" type="button" @click="manageStep = 'rename'">编辑名称</button>
              <button class="danger-btn" type="button" @click="manageStep = 'deleteAsk'">删除</button>
              <button class="ghost-btn" type="button" @click="closeManage">取消</button>
            </div>
          </template>

          <template v-else-if="manageStep === 'rename'">
            <h2>编辑名称</h2>
            <p>给这件作品起一个新名字。</p>
            <input v-model="editName" maxlength="30" />
            <p v-if="manageError" class="manage-error">{{ manageError }}</p>
            <div class="manage-actions">
              <button class="play-btn" type="button" :disabled="manageBusy" @click="saveName">保存</button>
              <button class="ghost-btn" type="button" @click="manageStep = 'menu'">返回</button>
            </div>
          </template>

          <template v-else-if="manageStep === 'deleteAsk'">
            <h2>确认删除？</h2>
            <p>删除后，游戏文件夹会一起去掉，不能恢复。</p>
            <div class="manage-actions">
              <button class="danger-btn" type="button" @click="manageStep = 'deletePin'; manageError = ''">确认删除</button>
              <button class="ghost-btn" type="button" @click="manageStep = 'menu'">取消</button>
            </div>
          </template>

          <template v-else>
            <h2>请输入家长口令</h2>
            <p>只有家长可以删除原始文件夹。</p>
            <input v-model="deletePassword" type="password" maxlength="20" placeholder="家长口令" />
            <p v-if="manageError" class="manage-error">{{ manageError }}</p>
            <div class="manage-actions">
              <button class="danger-btn" type="button" :disabled="manageBusy" @click="confirmDelete">删除文件夹</button>
              <button class="ghost-btn" type="button" @click="closeManage">取消</button>
            </div>
          </template>
        </section>
      </div>
    </div>
  `,
}).mount("#app");
