(function () {
  var W = 1280;
  var H = 720;
  var MAX_MISTAKES = 3;
  var FAULT_MIN = 2;
  var FAULT_MAX = 3;
  var FIRST_CAR_FAULTS = ["tire", "glass"];
  var HINT_COOLDOWN_MS = 400;

  var PARTS = {
    tire: { name: "轮胎", hint: "车子停着，却好像站不稳。", tool: "换轮胎", sides: ["left", "right"] },
    light: { name: "车灯", hint: "晚上开车，会不会看不清路？", tool: "修车灯", sides: ["left", "right"] },
    glass: { name: "玻璃", hint: "风好像能直接吹进座位。", tool: "换玻璃", sides: ["left", "right"] },
    wiper: { name: "雨刷", hint: "要是下雨，前面会不会糊成一片？", tool: "换雨刷", sides: ["left"] },
    mirror: { name: "后视镜", hint: "转弯时，旁边的路还看得清吗？", tool: "装镜子", sides: ["left", "right"] },
    bumper: { name: "保险杠", hint: "车头或车尾，好像少了一块保护。", tool: "装保险杠", sides: ["left", "right"] },
    fuel: { name: "油箱", hint: "油表好像在喊饿。", tool: "加油", sides: ["right"] },
    battery: { name: "电瓶", hint: "车子好像睡醒不过来。", tool: "充电", sides: ["left"] },
    horn: { name: "喇叭", hint: "想提醒别人时，会不会没有声音？", tool: "修喇叭", sides: ["left"] },
    door: { name: "车门", hint: "上车下车，好像关不严。", tool: "修车门", sides: ["left", "right"] }
  };

  var GROUND_Y = 548;
  var HOTSPOTS = {
    left: {
      tire: { x: 0.40, y: 0.60, w: 0.22, h: 0.38 },
      light: { x: 0.26, y: 0.42, w: 0.22, h: 0.22 },
      glass: { x: 0.16, y: 0.10, w: 0.36, h: 0.30 },
      wiper: { x: 0.20, y: 0.32, w: 0.30, h: 0.12 },
      mirror: { x: 0.48, y: 0.28, w: 0.14, h: 0.16 },
      bumper: { x: 0.00, y: 0.62, w: 0.28, h: 0.22 },
      battery: { x: 0.16, y: 0.38, w: 0.20, h: 0.18 },
      horn: { x: 0.06, y: 0.58, w: 0.16, h: 0.16 },
      door: { x: 0.54, y: 0.32, w: 0.26, h: 0.40 }
    },
    right: {
      tire: { x: 0.50, y: 0.62, w: 0.24, h: 0.36 },
      light: { x: 0.68, y: 0.40, w: 0.16, h: 0.24 },
      glass: { x: 0.58, y: 0.12, w: 0.34, h: 0.30 },
      mirror: { x: 0.12, y: 0.26, w: 0.16, h: 0.18 },
      bumper: { x: 0.70, y: 0.62, w: 0.28, h: 0.24 },
      fuel: { x: 0.64, y: 0.40, w: 0.12, h: 0.16 },
      door: { x: 0.26, y: 0.32, w: 0.28, h: 0.42 }
    }
  };

  var canvas = document.getElementById("game");
  var ctx = canvas.getContext("2d");
  var toolsEl = document.getElementById("tools");
  var hintBoard = document.getElementById("hint-board");
  var toastEl = document.getElementById("toast");
  var guideEl = document.getElementById("guide");
  var dialogEl = document.getElementById("dialog");
  var lamps = document.querySelectorAll(".lamp");

  var images = {};
  var files = {
    bg: "assets/bg-shop.png",
    left: "assets/car-left.png",
    right: "assets/car-right.png",
    tire: "assets/dmg-tire.png",
    light: "assets/dmg-light.png",
    glass: "assets/dmg-glass.png",
    wiper: "assets/dmg-wiper.png",
    mirror: "assets/dmg-mirror.png",
    bumper: "assets/dmg-bumper.png",
    fuel: "assets/dmg-fuel.png",
    battery: "assets/dmg-battery.png",
    horn: "assets/dmg-horn.png",
    door: "assets/dmg-door.png",
    tool_tire: "assets/tool-tire.png",
    tool_light: "assets/tool-light.png",
    tool_glass: "assets/tool-glass.png",
    tool_wiper: "assets/tool-wiper.png",
    tool_mirror: "assets/tool-mirror.png",
    tool_bumper: "assets/tool-bumper.png",
    tool_fuel: "assets/tool-fuel.png",
    tool_battery: "assets/tool-battery.png",
    tool_horn: "assets/tool-horn.png",
    tool_door: "assets/tool-door.png"
  };

  var state = {
    side: "left",
    faults: [],
    remaining: [],
    mistakes: 0,
    firstGame: true,
    level: 1,
    lastFaults: [],
    over: false,
    won: false,
    flash: null,
    bounce: 0,
    hintLock: 0,
    taught: false
  };

  var drag = null;
  var toastTimer = 0;

  function loadAll(done) {
    var keys = Object.keys(files);
    var left = keys.length;
    keys.forEach(function (key) {
      var img = new Image();
      img.onload = img.onerror = function () {
        images[key] = img;
        left -= 1;
        if (left === 0) done();
      };
      img.src = files[key];
    });
  }

  function shuffle(list) {
    var arr = list.slice();
    for (var i = arr.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = arr[i];
      arr[i] = arr[j];
      arr[j] = t;
    }
    return arr;
  }

  function sameFaults(a, b) {
    if (!a || !b || a.length !== b.length) return false;
    var left = a.slice().sort().join(",");
    var right = b.slice().sort().join(",");
    return left === right;
  }

  function pickFaults() {
    if (state.firstGame) return FIRST_CAR_FAULTS.slice();
    var count = Math.random() < 0.5 ? FAULT_MIN : FAULT_MAX;
    var picked = shuffle(Object.keys(PARTS)).slice(0, count);
    var guard = 0;
    while (sameFaults(picked, state.lastFaults) && guard < 8) {
      picked = shuffle(Object.keys(PARTS)).slice(0, count);
      guard += 1;
    }
    return picked;
  }

  function resetGame(keepFirst) {
    if (!keepFirst) {
      state.firstGame = false;
      state.level = 1;
    }
    state.side = "left";
    state.faults = pickFaults();
    state.lastFaults = state.faults.slice();
    state.remaining = state.faults.slice();
    state.mistakes = 0;
    state.over = false;
    state.won = false;
    state.flash = null;
    state.bounce = 0;
    state.taught = false;
    hintBoard.hidden = true;
    dialogEl.hidden = true;
    guideEl.hidden = state.level > 1;
    document.getElementById("level").textContent = "第 " + state.level + " 辆车";
    updateLamps();
    draw();
  }

  function nextCar() {
    state.firstGame = false;
    state.level += 1;
    resetGame(true);
  }

  function updateLamps() {
    var left = MAX_MISTAKES - state.mistakes;
    for (var i = 0; i < lamps.length; i++) {
      lamps[i].classList.toggle("on", i < left);
    }
  }

  function carRect() {
    var img = images[state.side];
    var maxW = 680;
    var maxH = 300;
    var iw = img && img.width ? img.width : 729;
    var ih = img && img.height ? img.height : 406;
    var scale = Math.min(maxW / iw, maxH / ih);
    var w = iw * scale;
    var h = ih * scale;
    return { x: (W - w) / 2, y: GROUND_Y - h, w: w, h: h };
  }

  function hotspotRect(part) {
    var box = HOTSPOTS[state.side][part];
    if (!box) return null;
    var car = carRect();
    return {
      x: car.x + box.x * car.w,
      y: car.y + box.y * car.h,
      w: box.w * car.w,
      h: box.h * car.h
    };
  }

  function drawContain(img, x, y, w, h) {
    if (!img || !img.width) {
      ctx.fillStyle = "rgba(230,57,70,0.55)";
      ctx.fillRect(x, y, w, h);
      return;
    }
    var scale = Math.min(w / img.width, h / img.height);
    var dw = img.width * scale;
    var dh = img.height * scale;
    ctx.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    if (images.bg && images.bg.width) ctx.drawImage(images.bg, 0, 0, W, H);
    else {
      ctx.fillStyle = "#7ec8c3";
      ctx.fillRect(0, 0, W, H);
    }

    var car = carRect();
    var bounceY = state.bounce > 0 ? -8 * Math.sin((1 - state.bounce) * Math.PI) : 0;
    ctx.fillStyle = "rgba(29,53,87,0.18)";
    ctx.beginPath();
    ctx.ellipse(car.x + car.w / 2, GROUND_Y + 4, car.w * 0.38, 14, 0, 0, Math.PI * 2);
    ctx.fill();

    var carImg = images[state.side];
    if (carImg && carImg.width) ctx.drawImage(carImg, car.x, car.y + bounceY, car.w, car.h);
    else {
      ctx.fillStyle = "#4ea8de";
      ctx.fillRect(car.x, car.y, car.w, car.h);
    }

    state.remaining.forEach(function (part) {
      var rect = hotspotRect(part);
      if (!rect) return;
      var img = images[part];
      drawContain(img, rect.x, rect.y + bounceY, rect.w, rect.h);
    });

    if (state.flash) {
      ctx.strokeStyle = "#ffe066";
      ctx.lineWidth = 8;
      ctx.strokeRect(state.flash.x, state.flash.y, state.flash.w, state.flash.h);
    }
  }

  function canvasPoint(ev) {
    var r = canvas.getBoundingClientRect();
    return {
      x: (ev.clientX - r.left) * W / r.width,
      y: (ev.clientY - r.top) * H / r.height
    };
  }

  function hitPart(pt) {
    var found = null;
    state.remaining.forEach(function (part) {
      var rect = hotspotRect(part);
      if (!rect) return;
      if (pt.x >= rect.x && pt.x <= rect.x + rect.w && pt.y >= rect.y && pt.y <= rect.y + rect.h) found = part;
    });
    return found;
  }

  function showToast(text) {
    toastEl.hidden = false;
    toastEl.textContent = text;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.hidden = true; }, 1400);
  }

  function endGame(win) {
    state.over = true;
    state.won = win;
    dialogEl.hidden = false;
    document.getElementById("dialog-title").textContent = win ? "这辆车修好啦" : "修了三次还没对上";
    document.getElementById("dialog-text").textContent = win ? "下一辆车又开来了，坏的地方不一样。" : "再看一看，换对的工具来修。";
    document.getElementById("btn-again").textContent = win ? "下一辆车" : "再玩一次";
    if (win) state.bounce = 1;
    draw();
  }

  function applyDrop(part, tool) {
    if (!part) return;
    if (part === tool) {
      state.remaining = state.remaining.filter(function (p) { return p !== part; });
      state.flash = hotspotRect(part);
      state.taught = true;
      guideEl.hidden = true;
      draw();
      setTimeout(function () { state.flash = null; draw(); }, 300);
      if (state.remaining.length === 0) endGame(true);
    } else {
      state.mistakes += 1;
      updateLamps();
      lamps[MAX_MISTAKES - state.mistakes].classList.add("shake");
      showToast("再看看车子哪里不对。");
      if (state.mistakes >= MAX_MISTAKES) endGame(false);
    }
  }

  function makeTools() {
    toolsEl.innerHTML = "";
    Object.keys(PARTS).forEach(function (part) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "tool";
      btn.dataset.part = part;
      btn.setAttribute("aria-label", PARTS[part].tool);
      var img = document.createElement("img");
      img.src = files["tool_" + part];
      img.alt = PARTS[part].tool;
      var label = document.createElement("span");
      label.textContent = PARTS[part].tool;
      btn.appendChild(img);
      btn.appendChild(label);
      btn.addEventListener("pointerdown", onToolDown);
      toolsEl.appendChild(btn);
    });
  }

  function onToolDown(ev) {
    if (state.over) return;
    ev.preventDefault();
    var part = ev.currentTarget.dataset.part;
    drag = { part: part, el: ev.currentTarget, id: ev.pointerId };
    ev.currentTarget.classList.add("dragging");
    ev.currentTarget.setPointerCapture(ev.pointerId);
    var ghost = document.createElement("img");
    ghost.id = "drag-ghost";
    ghost.src = files["tool_" + part];
    document.body.appendChild(ghost);
    moveGhost(ev);
  }

  function moveGhost(ev) {
    var ghost = document.getElementById("drag-ghost");
    if (!ghost) return;
    ghost.style.left = ev.clientX - 36 + "px";
    ghost.style.top = ev.clientY - 36 + "px";
  }

  function onPointerMove(ev) {
    if (!drag || ev.pointerId !== drag.id) return;
    moveGhost(ev);
  }

  function onPointerUp(ev) {
    if (!drag || ev.pointerId !== drag.id) return;
    var pt = canvasPoint(ev);
    var part = hitPart(pt);
    applyDrop(part, drag.part);
    drag.el.classList.remove("dragging");
    var ghost = document.getElementById("drag-ghost");
    if (ghost) ghost.remove();
    drag = null;
  }

  document.getElementById("btn-turn").addEventListener("click", function () {
    if (state.over) return;
    state.side = state.side === "left" ? "right" : "left";
    draw();
  });

  document.getElementById("btn-hint").addEventListener("click", function () {
    if (state.over) return;
    var now = Date.now();
    if (now < state.hintLock) return;
    state.hintLock = now + HINT_COOLDOWN_MS;
    if (!state.remaining.length) return;
    var part = state.remaining[Math.floor(Math.random() * state.remaining.length)];
    hintBoard.hidden = false;
    hintBoard.textContent = PARTS[part].hint;
  });

  document.getElementById("btn-again").addEventListener("click", function () {
    if (state.won) nextCar();
    else resetGame(false);
  });

  window.addEventListener("keydown", function (ev) {
    if (ev.key === "t" || ev.key === "T" || ev.key === "ArrowLeft" || ev.key === "ArrowRight") {
      document.getElementById("btn-turn").click();
    }
    if (ev.key === "h" || ev.key === "H") document.getElementById("btn-hint").click();
    if ((ev.key === "Enter" || ev.key === " ") && !dialogEl.hidden) {
      ev.preventDefault();
      document.getElementById("btn-again").click();
    }
  });

  window.addEventListener("pointermove", onPointerMove);
  window.addEventListener("pointerup", onPointerUp);
  window.addEventListener("pointercancel", onPointerUp);

  function tick() {
    if (state.bounce > 0) {
      state.bounce = Math.max(0, state.bounce - 0.04);
      draw();
    }
    requestAnimationFrame(tick);
  }

  loadAll(function () {
    makeTools();
    resetGame(true);
    tick();
  });
})();
