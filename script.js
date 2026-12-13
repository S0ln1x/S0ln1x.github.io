(function () {
  /* ---------- обратный отсчёт ---------- */
  // 20 декабря 2026, 16:35 по Парижу (зимой Париж в UTC+1)
  var TARGET = Date.parse("2026-12-20T16:35:00+01:00");

  var el = {
    d: document.getElementById("d"), h: document.getElementById("h"),
    m: document.getElementById("m"), s: document.getElementById("s"),
    dl: document.getElementById("dl"), hl: document.getElementById("hl"),
    ml: document.getElementById("ml"), sl: document.getElementById("sl")
  };

  function plural(n, one, few, many) {
    var a = n % 10, b = n % 100;
    if (a === 1 && b !== 11) return one;
    if (a >= 2 && a <= 4 && (b < 12 || b > 14)) return few;
    return many;
  }

  function pad(n) { return n < 10 ? "0" + n : String(n); }

  /* цифры на барабане: каждая цифра в своём окошке, новая падает сверху, старая уходит вниз */
  function setDrum(box, value) {
    var str = String(value);
    var cells = box.querySelectorAll(".dg");
    if (cells.length !== str.length) {
      box.textContent = "";
      for (var i = 0; i < str.length; i++) {
        var c = document.createElement("span");
        c.className = "dg";
        var inner = document.createElement("span");
        inner.className = "dg-v";
        inner.textContent = str[i];
        c.appendChild(inner);
        box.appendChild(c);
      }
      box.setAttribute("aria-label", str);
      return;
    }
    for (var k = 0; k < str.length; k++) {
      var cell = cells[k];
      var cur = cell.lastElementChild;
      if (cur.textContent === str[k]) continue;
      // старые значения, которые ещё не успели уехать, убираем сразу
      while (cell.children.length > 1) cell.removeChild(cell.firstElementChild);
      cur.className = "dg-v dg-out";
      var nv = document.createElement("span");
      nv.className = "dg-v dg-in";
      nv.textContent = str[k];
      cell.appendChild(nv);
      (function (old) {
        setTimeout(function () { if (old.parentNode) old.parentNode.removeChild(old); }, 700);
      })(cur);
    }
    box.setAttribute("aria-label", str);
  }

  var timer;
  function tick() {
    var left = TARGET - Date.now();
    if (left <= 0) {
      clearInterval(timer);
      document.getElementById("countdown").hidden = true;
      document.getElementById("arrived").hidden = false;
      return;
    }
    var sec = Math.floor(left / 1000);
    var d = Math.floor(sec / 86400);
    var h = Math.floor(sec % 86400 / 3600);
    var m = Math.floor(sec % 3600 / 60);
    var s = sec % 60;
    setDrum(el.d, d);
    setDrum(el.h, pad(h));
    setDrum(el.m, pad(m));
    setDrum(el.s, pad(s));
    el.dl.textContent = plural(d, "день", "дня", "дней");
    el.hl.textContent = plural(h, "час", "часа", "часов");
    el.ml.textContent = plural(m, "минута", "минуты", "минут");
    el.sl.textContent = plural(s, "секунда", "секунды", "секунд");
  }
  tick();
  timer = setInterval(tick, 1000);

  /* ---------- сколько мы вместе ---------- */
  // 11 августа 2024, полночь по Парижу (летом Париж в UTC+2)
  var START = new Date("2024-08-11T00:00:00+02:00");
  var t = {
    y: document.getElementById("ty"), d: document.getElementById("td"), h: document.getElementById("th"),
    yl: document.getElementById("tyl"), dl: document.getElementById("tdl"), hl: document.getElementById("thl"),
    total: document.getElementById("ttotal")
  };

  function together() {
    var now = new Date();
    // полные годы считаем по годовщинам, остаток в днях и часах
    var years = now.getFullYear() - START.getFullYear();
    var anniv = new Date(START.getTime());
    anniv.setFullYear(START.getFullYear() + years);
    if (anniv > now) { years--; anniv.setFullYear(START.getFullYear() + years); }
    var rest = Math.floor((now - anniv) / 1000);
    var days = Math.floor(rest / 86400);
    var hours = Math.floor(rest % 86400 / 3600);
    var totalDays = Math.floor((now - START) / 86400000);

    setDrum(t.y, years);
    setDrum(t.d, days);
    setDrum(t.h, hours);
    t.yl.textContent = plural(years, "год", "года", "лет");
    t.dl.textContent = plural(days, "день", "дня", "дней");
    t.hl.textContent = plural(hours, "час", "часа", "часов");
    t.total.textContent = "это уже " + totalDays.toLocaleString("ru-RU") + " " +
      plural(totalDays, "день", "дня", "дней") + " вместе";
  }
  together();
  setInterval(together, 1000);

  /* ---------- самолёт на карте ---------- */
  var route = document.getElementById("route");
  var plan = document.getElementById("routePlan");
  var done = document.getElementById("routeDone");
  var plane = document.getElementById("plane");
  var kmEl = document.getElementById("km");
  var len = plan.getTotalLength();
  var KM = window.ROUTE_KM || 0;

  done.style.strokeDasharray = len + " " + len;

  var ticking = false;
  function updatePlane() {
    ticking = false;
    var r = route.getBoundingClientRect();
    var range = r.height - window.innerHeight;
    var p = range > 0 ? -r.top / range : 0;
    p = Math.max(0, Math.min(1, p));
    // мягкий старт и посадка
    var e = p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;

    var at = len * e;
    var pt = plan.getPointAtLength(at);
    var a = plan.getPointAtLength(Math.max(0, at - 1));
    var b = plan.getPointAtLength(Math.min(len, at + 1));
    var ang = Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI;
    var scale = 1.8 + Math.sin(e * Math.PI) * 0.6; // на высоте самолёт чуть крупнее
    plane.setAttribute("transform",
      "translate(" + pt.x.toFixed(1) + " " + pt.y.toFixed(1) + ") rotate(" + ang.toFixed(1) + ") scale(" + scale.toFixed(2) + ")");
    done.style.strokeDashoffset = (len - at).toFixed(1);

    var kmLeft = Math.round(KM * (1 - e));
    kmEl.textContent = kmLeft > 0 ? "до тебя " + kmLeft + " км" : "приземлилась";
  }

  function onScroll() {
    if (!ticking) { ticking = true; requestAnimationFrame(updatePlane); }
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);
  updatePlane();

  /* ---------- заставка и музыка ---------- */
  var enter = document.getElementById("enter");
  var audio = document.getElementById("audio");
  var player = document.getElementById("player");
  var plBtn = document.getElementById("plBtn");
  var plFill = document.getElementById("plFill");
  var plBar = document.getElementById("plBar");
  var plTime = document.getElementById("plTime");
  audio.volume = 0.7;
  // если файла с музыкой нет, плеер не показываем
  var noAudio = false;
  audio.addEventListener("error", function () { noAudio = true; player.style.display = "none"; });

  function setPlayIcon() {
    plBtn.classList.toggle("paused", audio.paused);
    plBtn.setAttribute("aria-label", audio.paused ? "Играть" : "Пауза");
  }

  function doEnter() {
    if (enter.classList.contains("gone")) return;
    enter.classList.add("gone");
    document.body.classList.remove("locked");
    player.classList.add("show");
    var pr = audio.play();
    if (pr && pr.catch) pr.catch(setPlayIcon);
  }
  enter.addEventListener("click", doEnter);
  enter.addEventListener("keydown", function (e) {
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); doEnter(); }
  });
  enter.focus();

  plBtn.addEventListener("click", function () {
    if (audio.paused) audio.play(); else audio.pause();
  });
  audio.addEventListener("play", setPlayIcon);
  audio.addEventListener("pause", setPlayIcon);

  function fmt(t) {
    t = Math.floor(t || 0);
    return Math.floor(t / 60) + ":" + pad(t % 60);
  }
  audio.addEventListener("timeupdate", function () {
    var d = audio.duration;
    if (d && isFinite(d)) plFill.style.width = (audio.currentTime / d * 100) + "%";
    plTime.textContent = fmt(audio.currentTime);
  });

  function seek(clientX) {
    var d = audio.duration;
    if (!d || !isFinite(d)) return;
    var r = plBar.getBoundingClientRect();
    audio.currentTime = Math.max(0, Math.min(1, (clientX - r.left) / r.width)) * d;
  }
  plBar.addEventListener("click", function (e) { seek(e.clientX); });
  plBar.addEventListener("touchstart", function (e) { seek(e.touches[0].clientX); }, { passive: true });
  plBar.addEventListener("touchmove", function (e) { seek(e.touches[0].clientX); }, { passive: true });

  /* ---------- неоновый курсор со звёздочкой ---------- */
  var fine = window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (fine && !reduce) {
    document.documentElement.classList.add("fx-cursor");

    function starShape(c, x, y, R, r) {
      c.beginPath();
      for (var k = 0; k < 8; k++) {
        var rad = k % 2 === 0 ? R : r;
        var a = k * Math.PI / 4 - Math.PI / 2;
        if (k === 0) c.moveTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad);
        else c.lineTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad);
      }
      c.closePath();
    }

    // всё свечение рисуется один раз в маленькие картинки, дальше они только копируются
    function makeSprite(size, draw) {
      var s = document.createElement("canvas");
      s.width = s.height = size;
      draw(s.getContext("2d"), size / 2);
      return s;
    }

    var starBig = makeSprite(80, function (c, m) {
      c.shadowColor = "#ff2e57"; c.shadowBlur = 18;
      c.fillStyle = "#ffd9e0"; starShape(c, m, m, 14, 3.6); c.fill();
      c.shadowBlur = 6;
      c.fillStyle = "#fffaf7"; starShape(c, m, m, 8.5, 2.1); c.fill();
    });
    var sparkDot = makeSprite(24, function (c, m) {
      c.shadowColor = "#ff3d64"; c.shadowBlur = 7;
      c.fillStyle = "#fff1ec"; c.beginPath(); c.arc(m, m, 2.2, 0, Math.PI * 2); c.fill();
    });
    var sparkStar = makeSprite(28, function (c, m) {
      c.shadowColor = "#ff3d64"; c.shadowBlur = 7;
      c.fillStyle = "#ffc2ce"; starShape(c, m, m, 6, 1.6); c.fill();
    });

    // сама звёздочка: отдельный элемент, двигается сразу за мышью без задержки
    var starEl = document.createElement("div");
    starEl.className = "cursor-star";
    starBig.className = "cursor-star-img";
    starEl.appendChild(starBig);
    document.body.appendChild(starEl);

    var cv = document.getElementById("cursorFx");
    var cx = cv.getContext("2d");
    var W = 0, H = 0;
    function resize() {
      W = cv.width = window.innerWidth;
      H = cv.height = window.innerHeight;
    }
    resize();
    window.addEventListener("resize", resize);

    var MAX = 90;
    var sparks = [];
    var running = false;
    var lastX = 0, lastY = 0;

    function spawn(x, y, n, power) {
      for (var k = 0; k < n && sparks.length < MAX; k++) {
        var a = Math.random() * Math.PI * 2;
        var v = (0.4 + Math.random() * 1.5) * power;
        sparks.push({
          x: x, y: y,
          vx: Math.cos(a) * v, vy: Math.sin(a) * v - 0.4,
          life: 1, decay: 0.022 + Math.random() * 0.025,
          img: Math.random() < 0.3 ? sparkStar : sparkDot,
          sc: 0.6 + Math.random() * 0.6
        });
      }
      if (!running && sparks.length) { running = true; requestAnimationFrame(frame); }
    }

    document.addEventListener("mousemove", function (e) {
      var x = e.clientX, y = e.clientY;
      starEl.style.transform = "translate3d(" + x + "px," + y + "px,0)";
      starEl.style.opacity = "1";
      var dist = Math.abs(x - lastX) + Math.abs(y - lastY);
      if (dist > 10) { spawn(x, y, dist > 40 ? 2 : 1, 1); lastX = x; lastY = y; }
    }, { passive: true });
    document.addEventListener("mousedown", function (e) { spawn(e.clientX, e.clientY, 18, 2.4); });
    document.documentElement.addEventListener("mouseleave", function () { starEl.style.opacity = "0"; });

    function frame() {
      cx.clearRect(0, 0, W, H);
      for (var k = sparks.length - 1; k >= 0; k--) {
        var s = sparks[k];
        s.x += s.vx; s.y += s.vy;
        s.vy += 0.04; s.vx *= 0.98;
        s.life -= s.decay;
        if (s.life <= 0) {
          sparks[k] = sparks[sparks.length - 1];
          sparks.pop();
          continue;
        }
        var size = s.img.width * s.sc * (0.5 + s.life * 0.5);
        cx.globalAlpha = s.life;
        cx.drawImage(s.img, s.x - size / 2, s.y - size / 2, size, size);
      }
      cx.globalAlpha = 1;
      if (sparks.length) requestAnimationFrame(frame);
      else { running = false; cx.clearRect(0, 0, W, H); }
    }
  }

  /* ---------- наш чат ---------- */
  var C = window.CHAT;
  if (C) {
    var fmtN = function (n) { return n.toLocaleString("ru-RU"); };
    var timesWord = function (n) { return plural(n, "раз", "раза", "раз"); };

    function find(list, label) {
      for (var i = 0; i < list.length; i++) if (list[i][0] === label) return list[i][1];
      return { you: 0, me: 0 };
    }

    function splitRow(name, v) {
      var total = v.you + v.me;
      var row = document.createElement("div");
      row.className = "split";
      row.innerHTML =
        '<p class="split-name">' + name + "<small>" + fmtN(total) + " " + timesWord(total) + "</small></p>" +
        '<div><div class="bar"><span class="b-you"></span><span class="b-me"></span></div>' +
        '<div class="bar-nums"><span>ты ' + fmtN(v.you) + "</span><span>я " + fmtN(v.me) + "</span></div></div>";
      row._v = v;
      return row;
    }

    var cuteRows = [
      ["«я тебя люблю»", find(C.cute, "я тебя люблю")],
      ["зайка, зай", find(C.cute, "зайка")],
      ["котя, кота, кот", find(C.cute, "котя")],
      ["дорогой, дорогая", find(C.cute, "дорогой / дорогая")],
      ["чмок, целую", find(C.cute, "чмок / целую")],
      ["доброе утро", find(C.day, "доброе утро")],
      ["спокойной ночи", find(C.day, "спокойной ночи")],
      ["любимая, любимый", find(C.cute, "любимая / любимый")],
      ["кис", find(C.cute, "кис")],
      ["сердечки", C.hearts]
    ];
    var funRows = [
      ["зовёт в дс", find(C.fun, "в дс")],
      ["ахаха, пхпх", find(C.fun, "ахаха / пхпх")],
      ["урааа", find(C.fun, "ураааа")],
      ["угу", find(C.fun, "угу")],
      ["дя", find(C.fun, "дя")],
      ["прости", find(C.fun, "прости")],
      ["пабг", find(C.fun, "пабг")],
      ["крепкие словечки", find(C.fun, "крепкие словечки")]
    ];

    var splitEls = [];
    [["splitsCute", cuteRows], ["splitsFun", funRows]].forEach(function (pair) {
      var box = document.getElementById(pair[0]);
      pair[1].forEach(function (r) {
        var el2 = splitRow(r[0], r[1]);
        box.appendChild(el2);
        splitEls.push(el2);
      });
    });

    function growBar(row) {
      var v = row._v, t = v.you + v.me || 1;
      var spans = row.querySelectorAll(".bar span");
      spans[0].style.width = (v.you / t * 100) + "%";
      spans[1].style.width = (v.me / t * 100) + "%";
    }
    if ("IntersectionObserver" in window) {
      var bo = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) { growBar(en.target); bo.unobserve(en.target); }
        });
      }, { threshold: 0.4 });
      splitEls.forEach(function (r) { bo.observe(r); });
    } else {
      splitEls.forEach(growBar);
    }

    document.getElementById("laugh").textContent = C.longestLaugh;

    // облако слов: размер по частоте
    var pick = ["люблю", "угу", "давай", "дя", "хочу", "дс", "окей", "зайка", "хз", "котя", "зв", "ужас",
      "урааа", "жду", "дорогой", "скоро", "понял", "утречко", "го", "рил", "оки", "дорогая", "чмок",
      "спать", "щяс", "пожалуйста", "поговорим", "ого", "коть", "зай", "кота", "кот"];
    var wmap = {};
    C.words.forEach(function (w) { wmap[w[0]] = w[1]; });
    var words = pick.filter(function (w) { return wmap[w]; }).map(function (w) { return [w, wmap[w]]; });
    var maxW = Math.max.apply(null, words.map(function (w) { return w[1]; }));
    var minW = Math.min.apply(null, words.map(function (w) { return w[1]; }));
    // перемешиваем порядок, но одинаково при каждом открытии
    words.sort(function (a, b) { return (a[0].length * 7 + a[1]) % 11 - (b[0].length * 7 + b[1]) % 11; });
    var cloud = document.getElementById("cloud");
    words.forEach(function (w) {
      var k = Math.sqrt((w[1] - minW) / (maxW - minW || 1));
      var sp = document.createElement("span");
      sp.textContent = w[0];
      sp.title = fmtN(w[1]) + " " + timesWord(w[1]);
      sp.style.fontSize = (20 + k * 52).toFixed(0) + "px";
      cloud.appendChild(sp);
    });

    // стиль
    var S = C.style;
    document.getElementById("avgYou").textContent = Math.round(S.you.avgChars);
    document.getElementById("avgMe").textContent = Math.round(S.me.avgChars);
    document.getElementById("lowYou").textContent = S.you.lowerStart;
    document.getElementById("lowMe").textContent = S.me.lowerStart;
    document.getElementById("qYou").textContent = fmtN(S.you.questions);
    document.getElementById("qMe").textContent = fmtN(S.me.questions);
    document.getElementById("longMe").textContent = fmtN(S.me.longest);

    // график по часам
    var hs = C.hours;
    var svg = document.getElementById("hours");
    var tip = document.getElementById("hoursTip");
    var VW = 860, VH = 260, top = 14, bottom = 30, gap = 4;
    var bw = (VW - gap * 23) / 24;
    var hmax = Math.max.apply(null, hs);
    svg.setAttribute("viewBox", "0 0 " + VW + " " + VH);
    var ns = "http://www.w3.org/2000/svg";
    var plotH = VH - top - bottom;
    var bars = [];
    hs.forEach(function (v, h) {
      var x = h * (bw + gap);
      var bh = Math.max(2, v / hmax * plotH);
      var y = top + plotH - bh;
      var r = Math.min(4, bw / 2, bh);
      // столбик со скруглённым верхом, низ ровный по базовой линии
      var p = document.createElementNS(ns, "path");
      p.setAttribute("class", "hb");
      p.setAttribute("d",
        "M" + x + "," + (top + plotH) + "V" + (y + r) +
        "Q" + x + "," + y + " " + (x + r) + "," + y +
        "H" + (x + bw - r) +
        "Q" + (x + bw) + "," + y + " " + (x + bw) + "," + (y + r) +
        "V" + (top + plotH) + "Z");
      svg.appendChild(p);
      bars.push(p);
      var hit = document.createElementNS(ns, "rect");
      hit.setAttribute("class", "hit");
      hit.setAttribute("x", x - gap / 2);
      hit.setAttribute("y", 0);
      hit.setAttribute("width", bw + gap);
      hit.setAttribute("height", VH);
      hit.addEventListener("mouseenter", function () { showTip(h); });
      hit.addEventListener("click", function () { showTip(h); });
      svg.appendChild(hit);
      if (h % 3 === 0) {
        var t = document.createElementNS(ns, "text");
        t.setAttribute("x", x + bw / 2);
        t.setAttribute("y", VH - 8);
        t.textContent = h + ":00";
        svg.appendChild(t);
      }
    });
    var base = document.createElementNS(ns, "line");
    base.setAttribute("class", "base");
    base.setAttribute("x1", 0); base.setAttribute("x2", VW);
    base.setAttribute("y1", top + plotH + 0.5); base.setAttribute("y2", top + plotH + 0.5);
    svg.insertBefore(base, svg.firstChild);

    function showTip(h) {
      bars.forEach(function (b, i) { b.classList.toggle("dim", i !== h); });
      var rect = svg.getBoundingClientRect();
      var sc = rect.width / VW;
      var x = (h * (bw + gap) + bw / 2) * sc;
      var y = (top + plotH - Math.max(2, hs[h] / hmax * plotH)) * sc - 8;
      tip.hidden = false;
      tip.style.left = Math.max(60, Math.min(rect.width - 60, x)) + "px";
      tip.style.top = y + "px";
      tip.textContent = pad(h) + ":00  " + fmtN(hs[h]);
    }
    svg.addEventListener("mouseleave", function () {
      tip.hidden = true;
      bars.forEach(function (b) { b.classList.remove("dim"); });
    });
  }

  /* ---------- статистика телеграма ---------- */
  var statNums = document.querySelectorAll(".stat-num");
  function countUp(elm) {
    var to = +elm.getAttribute("data-to");
    var t0 = performance.now(), dur = 2200;
    (function step(now) {
      var k = Math.min(1, (now - t0) / dur);
      var v = Math.round(to * (1 - Math.pow(1 - k, 3)));
      elm.textContent = v.toLocaleString("ru-RU");
      if (k < 1) requestAnimationFrame(step);
    })(t0);
  }
  if ("IntersectionObserver" in window) {
    var so = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { countUp(en.target); so.unobserve(en.target); }
      });
    }, { threshold: 0.6 });
    statNums.forEach(function (n) { so.observe(n); });
  } else {
    statNums.forEach(function (n) { n.textContent = (+n.getAttribute("data-to")).toLocaleString("ru-RU"); });
  }

  /* ---------- галерея ---------- */
  var COUNT = 24;
  var gallery = document.getElementById("gallery");
  var srcs = [];
  for (var i = 1; i <= COUNT; i++) {
    var src = "photos/" + pad(i) + ".jpg";
    srcs.push(src);
    var btn = document.createElement("button");
    btn.className = "ph";
    btn.type = "button";
    btn.setAttribute("data-i", i - 1);
    btn.setAttribute("aria-label", "Открыть фото " + i);
    var img = document.createElement("img");
    img.src = src;
    img.alt = "";
    img.loading = "lazy";
    img.decoding = "async";
    btn.appendChild(img);
    gallery.appendChild(btn);
  }

  var items = gallery.querySelectorAll(".ph");
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); }
      });
    }, { rootMargin: "0px 0px -8% 0px" });
    items.forEach(function (it) { io.observe(it); });
  } else {
    items.forEach(function (it) { it.classList.add("in"); });
  }

  /* ---------- просмотр ---------- */
  var lb = document.getElementById("lightbox");
  var lbImg = document.getElementById("lbImg");
  var lbCount = document.getElementById("lbCount");
  var cur = 0;

  function show(i) {
    cur = (i + COUNT) % COUNT;
    lbImg.src = srcs[cur];
    lbCount.textContent = (cur + 1) + " / " + COUNT;
    // заранее подгружаем соседние
    new Image().src = srcs[(cur + 1) % COUNT];
    new Image().src = srcs[(cur - 1 + COUNT) % COUNT];
  }
  function open(i) {
    show(i);
    lb.hidden = false;
    document.body.style.overflow = "hidden";
  }
  function close() {
    lb.hidden = true;
    document.body.style.overflow = "";
  }

  gallery.addEventListener("click", function (e) {
    var b = e.target.closest(".ph");
    if (b) open(+b.getAttribute("data-i"));
  });
  document.getElementById("lbClose").addEventListener("click", close);
  document.getElementById("lbPrev").addEventListener("click", function (e) { e.stopPropagation(); show(cur - 1); });
  document.getElementById("lbNext").addEventListener("click", function (e) { e.stopPropagation(); show(cur + 1); });
  lb.addEventListener("click", function (e) { if (e.target === lb) close(); });

  document.addEventListener("keydown", function (e) {
    if (lb.hidden) return;
    if (e.key === "Escape") close();
    else if (e.key === "ArrowLeft") show(cur - 1);
    else if (e.key === "ArrowRight") show(cur + 1);
  });

  // свайпы на телефоне
  var sx = 0, sy = 0;
  lb.addEventListener("touchstart", function (e) {
    sx = e.touches[0].clientX; sy = e.touches[0].clientY;
  }, { passive: true });
  lb.addEventListener("touchend", function (e) {
    var dx = e.changedTouches[0].clientX - sx;
    var dy = e.changedTouches[0].clientY - sy;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) show(cur + (dx < 0 ? 1 : -1));
    else if (dy > 90 && Math.abs(dy) > Math.abs(dx)) close();
  }, { passive: true });
})();
