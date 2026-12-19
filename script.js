(() => {
  "use strict";

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const assetManifest = window.MIMORI_ASSETS || {};
  const backgrounds = assetManifest.Background?.length ? assetManifest.Background : [
    "1.png","2.png","3.png","4.png","5.png","6.png","7.png","8.png","9.png","10.png","11.png",
    "Background pastel.png","Blue Paper.jpg","Brown Paper 1.png","Denim.png","Lavender Paper.jpg",
    "Notebook 1.jpg","Notebook 2.jpg","Notebook 3.jpg","Notebook 4.png","Notebook 5.png",
    "Notebook open 1.png","Notebook open 2.png","Notepad 1.png","Old paper 2.jpg","Old paper 3.jpg",
    "Old paper.jpg","Pink Paper.jpg","White paper.jpg"
  ];
  const fallbackDecorations = {
    Bows: ["bow_black_navy_01.png","bow_cream_yellow_01.png","bow_crimson_red_01.png","bow_forest_emerald_green_01.png","bow_burgundy_maroon_01.png"],
    Flowers: ["baby_blue_yellow_center_hibiscus.png","bright_pink_coral_hibiscus.png","bright_yellow_hibiscus_flower.png","deep_purple_layered_flower.png","coral_pink_hibiscus_flower.png"],
    Stars: ["baby_blue_fluffy_small_star.png","beige_gold_small_flat_star.png","beige_layered_concentric_star.png","blue_sequin_shaker_star.png","bright_blue_crayon_sketch_star.png"],
    Frames: ["blue_gingham_polaroid_frame.png","cherry_blush_polaroid_frame.png","cream_floral_pink_rose_frame.png","beige_plaid_teddy_bear_frame.png"],
    Tapes: ["horiz_beige_pink_floral_tape.png","horiz_black_white_stars_tape.png","horiz_blue_tiny_stars_tape.png","horiz_blue_white_yellow_daisy_tape.png"],
    Doodles: ["01.png","02.png","03.png","04.png","05.png","06.png"],
    Food: ["candied_strawberry_tanghulu_skewer.png","fresh_red_strawberry.png","glazed_strawberry_tart.png","green_grape_frosted_cupcake.png"],
    Gems: ["gem_amber_orange_emerald_cut_gem_01.png","gem_amethyst_purple_faceted_gem_01.png"],
    Buttons: ["baby_pink_four_hole_button.png","beige_wood_pushpin_large.png","black_polka_dot_stitched_button.png"],
    "Torn Paper": ["01.png","02.png","03.png","04.png","05.png"]
  };
  const decorations = Object.fromEntries(
    Object.entries(assetManifest).filter(([category, files]) => category !== "Background" && Array.isArray(files))
  );
  if (!Object.keys(decorations).length) Object.assign(decorations, fallbackDecorations);
  const musicTracks = [
    ["alex-morgan-lofi-restaurant-568157.mp3","Lo-fi restaurant"],
    ["djartmusic-i-love-my-8-bit-game-console-301272.mp3","8-bit game console"],
    ["djartmusic-i-love-my-8-bit-game-console-301272 (1).mp3","8-bit game console · alternate"],
    ["monume-retro-arcade-game-music-2-629774.mp3","Retro arcade"],
    ["monume-retro-arcade-game-music-629809.mp3","Pixel night"],
    ["sub_clair-lofi-hip-hop-587051.mp3","Lo-fi hip hop"],
    ["zephiramusic-abstract-lofi-602638.mp3","Abstract lo-fi"],
    ["zephiramusic-blues-lofi-602637.mp3","Blues lo-fi"],
    ["zephiramusic-lofi-beat-613823.mp3","Lo-fi beat"],
    ["zephiramusic-lofi-focus-606303.mp3","Lo-fi focus"],
    ["zephiramusic-lofi-gaming-606302.mp3","Lo-fi gaming"],
    ["zephiramusic-lofi-jazz-582886.mp3","Lo-fi jazz"]
  ];
  const sfxFiles = {
    click: "universfield-computer-mouse-click-352734.mp3",
    page: "xpmonster-turning-page-in-a-book-419580.mp3",
    shutter: "freesound_community-camera-shutter-6305.mp3",
    placed: "dragon-studio-button-press-382713.mp3",
    notice: "dragon-studio-new-notification-3-398649.mp3"
  };
  const createTypes = [
    ["Weekly Diary","A little look back at the week","weekly"],
    ["Monthly Memories","A whole month, kept close","monthly"],
    ["Daily Diary","One day, all yours","daily"],
    ["Random Moments","The lovely little in-betweens","moments"],
    ["Birthday Special","Make a wish and save the day","birthday"],
    ["Travel Journal","Postcards from somewhere new","travel"],
    ["Friendship Scrapbook","For your favourite people","friendship"],
    ["Anniversary","A love note to your time together","anniversary"],
    ["Festival Memories","Colour, music and magic","festival"],
    ["Concert Memories","The songs that sound like you","concert"],
    ["Graduation Memories","A page for the big little milestone","graduation"],
    ["Playlist Memories","Songs with a story to tell","playlist"],
    ["Moodboard Journal","Collect the feeling of right now","moodboard"],
    ["Letters to Myself","A note for another day","letter"],
    ["Year in Review","Twelve chapters, one you","year"],
    ["Custom Blank Scrapbook","Start with a little blank space","blank"]
  ];
  const defaultPrefs = { music: true, sounds: true, animations: true, theme: "warm" };
  let prefs = { ...defaultPrefs, ...readJSON("mimori-prefs", {}) };
  let database;
  let books = [];
  let page = "home";
  let activeBook = null;
  let selectedItemId = null;
  let activeEditorTab = "Backgrounds";
  let editorZoom = 1;
  let monthCursor = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
  let saveTimer;
  let historyStack = [];
  let historyIndex = -1;
  let currentTrack = 0;
  let uploadPurpose = "photo";
  const audio = $("#audio-player");
  const dialog = $("#app-dialog");
  const collections = new Set(readJSON("mimori-collections", []));

  function readJSON(key, fallback) {
    try { return JSON.parse(localStorage.getItem(key)) ?? fallback; }
    catch { return fallback; }
  }
  function writeJSON(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); }
    catch (error) { notify("Could not save your preference in this browser.", true); }
  }
  function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[char]));
  }
  function assetUrl(folder, name) {
    return `${folder}/${encodeURIComponent(name).replace(/%2F/gi, "/")}`;
  }
  function notify(message, error = false) {
    const toast = document.createElement("div");
    toast.className = `toast${error ? " error" : ""}`;
    toast.textContent = message;
    $("#toast-region").append(toast);
    if (prefs.sounds) playSfx("notice");
    setTimeout(() => toast.remove(), 3300);
  }
  function playSfx(name) {
    if (!prefs.sounds || !sfxFiles[name]) return;
    const effect = new Audio(assetUrl("Sound effects", sfxFiles[name]));
    effect.volume = 0.35;
    effect.play().catch(() => {});
  }
  function dbOpen() {
    return new Promise((resolve, reject) => {
      if (!("indexedDB" in window)) { reject(new Error("This browser does not support IndexedDB.")); return; }
      const request = indexedDB.open("mimori-memory-book", 1);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains("books")) db.createObjectStore("books", { keyPath: "id" });
        if (!db.objectStoreNames.contains("capsules")) db.createObjectStore("capsules", { keyPath: "id" });
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error || new Error("Could not open your local scrapbook library."));
    });
  }
  function storeRequest(storeName, mode, action) {
    return new Promise((resolve, reject) => {
      const transaction = database.transaction(storeName, mode);
      const store = transaction.objectStore(storeName);
      let request;
      try { request = action(store); }
      catch (error) { reject(error); return; }
      let result;
      request.onsuccess = () => { result = request.result; };
      request.onerror = () => reject(request.error || new Error("Your browser could not save this item."));
      transaction.oncomplete = () => resolve(result);
      transaction.onerror = () => reject(transaction.error || new Error("Your browser could not save this item."));
      transaction.onabort = () => reject(transaction.error || new Error("The save was interrupted."));
    });
  }
  async function loadBooks() {
    books = (await storeRequest("books", "readonly", store => store.getAll())).sort((a,b) => (b.updatedAt || 0) - (a.updatedAt || 0));
    $("#scrapbook-count").textContent = String(books.length);
  }
  async function persistBook(book = activeBook, quiet = false) {
    if (!book) return;
    book.updatedAt = Date.now();
    try {
      await storeRequest("books", "readwrite", store => store.put(book));
      const index = books.findIndex(item => item.id === book.id);
      if (index >= 0) books[index] = book; else books.unshift(book);
      books.sort((a,b) => (b.updatedAt || 0) - (a.updatedAt || 0));
      $("#scrapbook-count").textContent = String(books.length);
      if (!quiet) notify("Your scrapbook is safely saved ✿");
      if (page !== "editor") renderPage(page);
    } catch (error) {
      console.error("Mimori save failed", error);
      notify(`Could not save this scrapbook: ${error.message || "browser storage may be full."}`, true);
    }
  }
  function makePage() { return { id: makeId(), ratio: "portrait", background: "#fffdf8", backgroundFit: "cover", items: [] }; }
  function makeId() { return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2,8)}`; }
  function blankBook(title = "A little scrapbook", type = "Custom Blank Scrapbook") {
    return { id: makeId(), title, type, status: "draft", favorite: false, collection: "", date: todayString(), createdAt: Date.now(), updatedAt: Date.now(), pages: [makePage()], pageIndex: 0, music: "" };
  }
  function activePage() { return activeBook && activeBook.pages[activeBook.pageIndex]; }
  function setPage(nextPage) {
    page = nextPage;
    window.scrollTo(0,0);
    $("#sidebar").classList.remove("open");
    renderPage(nextPage);
    $$(".nav-item[data-page]").forEach(button => button.classList.toggle("active", button.dataset.page === nextPage));
    const title = ({ home:"Home",calendar:"My calendar",scrapbooks:"My scrapbooks",library:"Asset library",memories:"Memory lane",capsule:"Memory capsule",collections:"Collections",settings:"Settings",editor:"Scrapbook editor" })[nextPage] || "Mimori";
    $("#page-crumb").textContent = title;
  }
  function renderPage(which) {
    if (which === "editor" && activeBook) renderEditor();
    else if (which === "home") renderHome();
    else if (which === "scrapbooks") renderScrapbooks();
    else if (which === "calendar") renderCalendar();
    else if (which === "library") renderLibrary();
    else if (which === "memories") renderMemories();
    else if (which === "capsule") renderCapsule();
    else if (which === "collections") renderCollections();
    else if (which === "settings") renderSettings();
    else renderHome();
  }
  function todayString() {
    const now=new Date();
    return `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,"0")}-${String(now.getDate()).padStart(2,"0")}`;
  }
  function prettyDate(date) {
    if (!date) return "A little while ago";
    const parsed = new Date(`${date}T12:00:00`);
    return Number.isNaN(parsed.getTime()) ? "A little while ago" : parsed.toLocaleDateString(undefined, { month:"short", day:"numeric", year:"numeric" });
  }
  function bookCard(book, index) {
    const backgroundsColors = ["#f3e5e2","#e9eadf","#eee7f2","#f1e7d3","#e4edf0"];
    const coverStyle = book.cover ? `background-image:url('${book.cover}')` : `background-color:${backgroundsColors[index % backgroundsColors.length]}`;
    const firstItem = book.pages?.[0]?.items?.find(item => item.type === "text");
    const label = firstItem?.text || book.type || "a little memory";
    return `<article class="memory-card" data-open-book="${escapeHTML(book.id)}">
      <div class="memory-cover" style="${coverStyle}"><span class="cover-note">${escapeHTML(label.slice(0,32))}</span></div>
      <div class="memory-card-body"><span class="card-tag">${book.favorite ? "♡ loved" : escapeHTML(book.status || "saved")}</span><b>${escapeHTML(book.title)}</b><span>${escapeHTML(prettyDate(book.date))} · ${book.pages?.length || 1} ${(book.pages?.length || 1) === 1 ? "page" : "pages"}</span></div>
    </article>`;
  }
  function pageHeader(eyebrow, title, description, button = "") {
    return `<div class="page-title-row"><div><span class="eyebrow">${eyebrow}</span><h1 class="page-title">${title}</h1><p class="page-description">${description}</p></div>${button}</div>`;
  }
  function renderHome() {
    const recent = books.slice(0,3);
    const today = new Date();
    const firstName = ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"][today.getDay()];
    const recentsMarkup = recent.length ? recent.map(bookCard).join("") :
      `<div class="empty-state" style="grid-column:1/-1;padding:24px"><div class="empty-icon">♡</div><h3>Your story starts here</h3><p>Make your first little scrapbook and keep a moment close.</p><button class="button-primary" data-action="create">Create a scrapbook</button></div>`;
    const recentMemories = books.filter(book => book.date).slice(0,3);
    $("#page-content").innerHTML = `
      <div class="home-intro"><div><span class="eyebrow">A LITTLE SPACE JUST FOR YOU</span><h1 class="greeting">Hello, lovely soul <span style="color:#d7959e">✿</span></h1><p class="subheading">A soft place to keep all the things you never want to forget.</p></div><div class="date-note">${firstName}, ${today.toLocaleDateString(undefined,{month:"long",day:"numeric"})}</div></div>
      <div class="home-grid">
        <section class="featured-card"><div class="featured-copy"><span class="pill">✧ YOUR NEXT LITTLE ADVENTURE</span><h2>Make room for a memory</h2><p>Collect the photos, tiny details and feelings that make this moment yours.</p><div class="feature-copy-bottom"><button class="button-primary" data-action="create">Start a scrapbook <span>↗</span></button></div></div><div class="feature-image"><span class="sticker-float">✿</span></div></section>
        <aside class="side-welcome"><span class="eyebrow">A GENTLE REMINDER</span><h3>Little things<br>are big things.</h3><p>Your memories don't have to be perfect. They only have to be yours.</p><button class="button-soft" data-page="memories">Visit memory lane →</button></aside>
      </div>
      <div class="section-heading"><div><h2>Your recent pages</h2><p>Little moments, lately.</p></div><button class="text-link" data-page="scrapbooks">See all scrapbooks →</button></div>
      <div class="recent-grid">${recentsMarkup}</div>
      <div class="home-lower">
        <section class="paper-panel"><h3>Little moments on the calendar</h3>${recentMemories.length ? recentMemories.map(book => `<div class="date-list"><div class="date-bubble">${new Date(`${book.date}T12:00:00`).getDate()}</div><div><b>${escapeHTML(book.title)}</b><small>${escapeHTML(prettyDate(book.date))} · ${escapeHTML(book.type)}</small></div></div>`).join("") : `<div class="date-list"><div class="date-bubble">♡</div><div><b>There's space for a moment here.</b><small>Save a scrapbook and find it on your calendar.</small></div></div>`}</section>
        <section class="paper-panel"><h3>A tiny prompt for today</h3><div class="quote-card">“What made you smile when no one was looking?”</div><button class="button-soft" style="margin-top:12px" data-action="prompt">Keep this thought</button></section>
      </div>`;
  }
  function renderScrapbooks() {
    $("#page-content").innerHTML = `${pageHeader("YOUR LITTLE LIBRARY","My scrapbooks","Every page you've made, all tucked in one place.",'<button class="button-primary" data-action="create">＋ New scrapbook</button>')}<div class="toolbar-row"><input class="search-box" id="book-search" placeholder="Find a memory..." aria-label="Search scrapbooks"><select id="book-filter" class="filter-select"><option value="all">All entries</option><option value="draft">Drafts</option><option value="saved">Saved</option><option value="favorites">Favourites</option></select><select id="sort-books" class="filter-select"><option value="recent">Recently edited</option><option value="oldest">Oldest first</option><option value="title">Title A–Z</option></select></div><div class="recent-grid" id="book-grid">${books.length ? books.map(bookCard).join("") : `<div class="empty-state" style="grid-column:1/-1"><div class="empty-icon">▤</div><h3>No pages just yet</h3><p>Your saved scrapbooks and drafts will find a home here.</p><button class="button-primary" data-action="create">Make your first page</button></div>`}</div>`;
  }
  function renderCalendar() {
    const year = monthCursor.getFullYear(), month = monthCursor.getMonth();
    const firstDay = new Date(year, month, 1).getDay(), total = new Date(year, month+1, 0).getDate();
    const monthName = monthCursor.toLocaleDateString(undefined,{month:"long",year:"numeric"});
    let cells = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"].map(day=>`<div class="weekday">${day}</div>`).join("");
    const prevDays = new Date(year,month,0).getDate();
    for (let i=0;i<42;i++) {
      let dayNumber, date, other = false;
      if (i < firstDay) { dayNumber = prevDays - firstDay + i + 1; date = new Date(year,month-1,dayNumber); other = true; }
      else if (i >= firstDay + total) { dayNumber = i - firstDay - total + 1; date = new Date(year,month+1,dayNumber); other = true; }
      else { dayNumber = i - firstDay + 1; date = new Date(year,month,dayNumber); }
      const key = `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,"0")}-${String(date.getDate()).padStart(2,"0")}`;
      const matches = books.filter(book => book.date === key);
      const todayClass = key === todayString() ? " today" : "";
      cells += `<div class="calendar-day${other?" other":""}${matches.length?" has-memory":""}${todayClass}" data-calendar-date="${key}">${dayNumber}${matches.slice(0,2).map(book=>`<span class="day-entry" data-open-book="${escapeHTML(book.id)}">${escapeHTML(book.title)}</span>`).join("")}</div>`;
    }
    $("#page-content").innerHTML = `${pageHeader("A PLACE FOR EVERY LITTLE DAY","My calendar","Your memories, gently scattered through the year.")}<section class="calendar-shell"><div class="calendar-head"><h2>${monthName}</h2><div><button data-month="prev" aria-label="Previous month">←</button><button data-month="today">Today</button><button data-month="next" aria-label="Next month">→</button></div></div><div class="calendar-grid">${cells}</div></section><div class="section-heading"><div><h2>Find a moment by date</h2><p>Choose any little square to add to that day.</p></div></div>`;
  }
  function renderLibrary() {
    const allAssets = [
      ...backgrounds.filter(name=>!name.toLowerCase().endsWith(".zip")).map(name=>({name,folder:"Assets/Background",category:"Backgrounds"})),
      ...Object.entries(decorations).flatMap(([category,names])=>names.map(name=>({name,folder:`Assets/${category}`,category})))
    ];
    const selectedCategory = $("#library-filter")?.value || "all";
    const search = ($("#library-search")?.value || "").trim().toLowerCase();
    const results = allAssets.filter(asset=>(selectedCategory==="all"||asset.category===selectedCategory)&&asset.name.toLowerCase().includes(search));
    $("#page-content").innerHTML = `${pageHeader("YOUR CREATIVE DRAWER","Asset library","All the lovely bits and pieces you can mix together.")}<div class="toolbar-row"><input class="search-box" id="library-search" placeholder="Find a sticker, paper, frame..." value="${escapeHTML(search)}"><select id="library-filter" class="filter-select"><option value="all">All little things</option>${["Backgrounds",...Object.keys(decorations)].map(cat=>`<option ${selectedCategory===cat?"selected":""}>${escapeHTML(cat)}</option>`).join("")}</select><button class="button-soft" data-upload="photo">＋ Add your own image</button></div><div class="asset-library-grid">${results.map(asset=>`<article class="library-item" data-add-asset="${assetUrl(asset.folder,asset.name)}" data-asset-category="${escapeHTML(asset.category)}"><div class="lib-image"><img src="${assetUrl(asset.folder,asset.name)}" alt="" loading="lazy"></div><small>${escapeHTML(asset.name.replace(/\.[^.]+$/,""))}</small></article>`).join("") || `<div class="empty-state" style="grid-column:1/-1"><h3>No little things found</h3><p>Try a different search.</p></div>`}</div>`;
    showMusicLibrary();
  }
  function renderMemories() {
    const olderThanYear = books.filter(book => {
      if (!book.date) return false;
      const then = new Date(`${book.date}T12:00:00`);
      return (Date.now() - then.getTime()) / 86400000 >= 365;
    });
    const randomBook = books.length ? books[Math.floor(Math.random()*books.length)] : null;
    const onDay = books.find(book => book.date?.slice(5) === todayString().slice(5));
    $("#page-content").innerHTML = `${pageHeader("LITTLE THREADS THROUGH TIME","Memory lane","A few gentle ways to wander back through your story.")}<div class="feature-grid">
      ${featureTile("♡","On this day",onDay?`You made “${escapeHTML(onDay.title)}” on this day.`:"No memory from this date yet. Keep one for next year.",onDay?"Open this memory":"Add a memory","on-this-day",onDay?.id)}
      ${featureTile("✧","Random memory",randomBook?`A little page called “${escapeHTML(randomBook.title)}” is waiting.`:"Your next favourite memory is waiting to be made.",randomBook?"Take me there":"Create a page","random-memory",randomBook?.id)}
      ${featureTile("✉","Future letters","Write a note for the person you’ll be one day.","Write a letter","future-letter")}
      ${featureTile("◷","Year in review",`${books.length} little ${books.length===1?"memory":"memories"} in your Mimori world so far.`, "See your year","year-review")}
      ${featureTile("✿","Monthly recap","Gather your favourite moments from this month.","Make a recap","monthly-recap")}
      ${featureTile("☼","Surprise me","Let Mimori pick a memory, prompt or creative page for you.","Surprise me","surprise")}
    </div><div class="section-heading"><div><h2>Memory timeline</h2><p>From the most recent little chapter backwards.</p></div></div>${books.length?`<div class="recent-grid">${books.map(bookCard).join("")}</div>`:`<div class="empty-state"><div class="empty-icon">♡</div><h3>There are stories ahead</h3><p>Your timeline will grow with every scrapbook you make.</p></div>`}${olderThanYear.length?`<div class="section-heading"><h2>From this time, a year ago</h2></div><div class="recent-grid">${olderThanYear.slice(0,3).map(bookCard).join("")}</div>`:""}`;
  }
  function featureTile(icon,title,description,button,action,id="") {
    return `<article class="feature-tile"><div class="tile-icon">${icon}</div><h3>${title}</h3><p>${description}</p><button data-feature="${action}" ${id?`data-feature-book="${escapeHTML(id)}"`:""}>${button} →</button></article>`;
  }
  async function renderCapsule() {
    const capsules = await storeRequest("capsules","readonly",store=>store.getAll()).catch(error=>{console.error(error);return [];});
    const latest = capsules.sort((a,b)=>a.openAt-b.openAt);
    $("#page-content").innerHTML = `${pageHeader("SEALED WITH A LITTLE LOVE","Memory capsule","Leave a note for a day that hasn’t arrived yet.")}<section class="capsule-card"><span class="pill lav">✉ FUTURE YOU IS LISTENING</span><h2 style="font:25px Bubbly,cursive">A letter tucked away</h2><p class="page-description">Write something you’d like to remember. It’ll stay sealed in this browser until your chosen date.</p><form id="capsule-form"><label class="prop-label" for="capsule-message">Your letter</label><textarea id="capsule-message" required placeholder="Dear future me..."></textarea><div class="prop-row" style="margin-top:12px"><div><label class="prop-label" for="capsule-date">Open on</label><input id="capsule-date" type="date" min="${todayString()}" required></div><div><label class="prop-label" for="capsule-title">Give it a name</label><input id="capsule-title" type="text" placeholder="A note for later"></div></div><button class="button-primary" style="margin-top:16px" type="submit">Seal this letter ✧</button></form></section><div class="section-heading"><div><h2>Your sealed notes</h2><p>Letters stay on this device until their opening date.</p></div></div>${latest.length?`<div class="feature-grid">${latest.map(capsule=>`<article class="feature-tile"><div class="tile-icon">${new Date(capsule.openAt).getTime()<=Date.now()?"✉":"🔒"}</div><h3>${escapeHTML(capsule.title)}</h3><p>${new Date(capsule.openAt).getTime()<=Date.now()?"Ready to open":"Opens "+prettyDate(capsule.openDate)}</p><button data-open-capsule="${escapeHTML(capsule.id)}">${new Date(capsule.openAt).getTime()<=Date.now()?"Read letter":"Still sealed"} →</button></article>`).join("")}</div>`:`<div class="empty-state"><h3>No letters tucked away yet</h3><p>Your future self will be so glad you wrote.</p></div>`}`;
  }
  function renderCollections() {
    const groups = new Map();
    books.forEach(book=>{ const key=book.collection||"Unsorted"; if(!groups.has(key))groups.set(key,[]);groups.get(key).push(book); });
    collections.forEach(name=>{if(!groups.has(name))groups.set(name,[]);});
    const list = [...groups.entries()];
    $("#page-content").innerHTML = `${pageHeader("TIDY LITTLE STORIES","Collections","Gather the pages that belong together.",'<button class="button-primary" data-action="new-collection">＋ New collection</button>')}${list.length?list.map(([name,items],i)=>`<div class="section-heading"><div><h2>${escapeHTML(name)}</h2><p>${items.length} ${items.length===1?"page":"pages"} kept together</p></div></div><div class="recent-grid">${items.map(bookCard).join("")}</div>`).join(""):`<div class="empty-state"><div class="empty-icon">▧</div><h3>A little drawer for each kind of memory</h3><p>Create a collection and choose it when saving a scrapbook.</p><button class="button-primary" data-action="new-collection">Make a collection</button></div>`}`;
  }
  function renderSettings() {
    $("#page-content").innerHTML = `${pageHeader("MAKE YOURSELF AT HOME","Settings","A few little choices to make Mimori feel like yours.")}<div class="setting-list">
      ${settingRow("Background music","Let the tiny music player play your chosen soundtrack.","music")}
      ${settingRow("Sound effects","Play gentle little sounds when you interact.","sounds")}
      ${settingRow("Decorative animations","Allow small decorative motion and transitions.","animations")}
      <div class="setting-row"><div><b>Little colour mood</b><small>Choose the paper tint for your Mimori world.</small></div><select class="filter-select" id="theme-choice"><option value="warm" ${prefs.theme==="warm"?"selected":""}>Warm paper</option><option value="sakura" ${prefs.theme==="sakura"?"selected":""}>Soft sakura</option><option value="lavender" ${prefs.theme==="lavender"?"selected":""}>Lavender dusk</option></select></div>
      <div class="setting-row"><div><b>Music library</b><small>Your local soundtrack collection.</small></div><button class="button-soft" data-page="library">Browse assets</button></div>
      <div class="setting-row"><div><b>Browser storage</b><small>Your scrapbooks and uploaded images stay on this device.</small></div><button class="button-soft" data-action="storage">Check storage</button></div>
      <div class="setting-row"><div><b>Export my scrapbook data</b><small>Download a JSON backup of your pages and notes.</small></div><button class="button-soft" data-action="backup">Download backup</button></div>
      </div>`;
  }
  function settingRow(title,description,key) {
    return `<label class="setting-row"><div><b>${title}</b><small>${description}</small></div><input class="toggle" type="checkbox" data-setting="${key}" ${prefs[key]?"checked":""}></label>`;
  }
  function renderEditor() {
    if (!activeBook) { setPage("home"); return; }
    const current = activePage();
    const ratio = current.ratio || "portrait";
    const bg = current.background || "#fffdf8";
    const aspectStyle = current.customDimensions ? `aspect-ratio:${current.customDimensions[0]}/${current.customDimensions[1]};` : "";
    const backgroundStyle = `${aspectStyle}${bg.startsWith("#") ? `background-color:${bg}` : `background-image:url('${bg}');background-size:${current.backgroundFit || "cover"}`}`;
    $("#page-content").innerHTML = `<div class="editor-layout">
      <aside class="editor-sidebar" id="editor-assets"><div class="layer-title">Little creative drawer</div><div class="editor-tabs">${["Backgrounds","Decorations","Photos"].map(tab=>`<button class="editor-tab ${activeEditorTab===tab?"active":""}" data-editor-tab="${tab}">${tab==="Decorations"?"Stickers":tab}</button>`).join("")}</div><div id="editor-asset-content">${editorAssetPanel()}</div></aside>
      <section class="editor-main">
        <div class="editor-top"><input id="book-title" value="${escapeHTML(activeBook.title)}" aria-label="Scrapbook title"><div class="editor-tools"><button data-editor-tool="toggle-assets">Assets</button><button data-editor-tool="undo" title="Undo">↶</button><button data-editor-tool="redo" title="Redo">↷</button><button data-editor-tool="add-text">T Text</button><button data-upload="photo">＋ Photo</button><button data-editor-tool="zoom-out" title="Zoom out">−</button><button data-editor-tool="zoom-in" title="Zoom in">＋</button></div><div class="editor-top-actions"><button data-editor-tool="add-page">＋ Page</button><button data-editor-tool="export-png">PNG</button><button data-editor-tool="export-jpg">JPG</button><button data-editor-tool="export-pdf">PDF</button><button data-editor-tool="toggle-properties">Details</button><button class="button-primary" data-editor-tool="save">Save</button></div></div>
        <div class="editor-workspace"><div class="scrapbook-stage ratio-${ratio}" id="scrapbook-stage" style="${backgroundStyle};transform:scale(${editorZoom})">${current.items.length?"":`<div class="canvas-empty-hint"><div><span>✿</span>Your page is waiting for a little story.<br>Add a photo, sticker or note.</div></div>`}${current.items.map(renderCanvasItem).join("")}</div></div>
        <footer class="editor-foot"><span>Page ${activeBook.pageIndex+1} of ${activeBook.pages.length}</span><div><button class="button-quiet" data-editor-tool="previous-page">←</button><button class="button-quiet" data-editor-tool="next-page">→</button><button class="button-quiet" data-editor-tool="duplicate-page">Duplicate page</button></div><span id="save-status">Autosaves on this device</span></footer>
      </section>
      <aside class="editor-props" id="editor-properties"><div class="layer-title">Page & layers</div>${pageProperties(current)}<div class="layer-title" style="margin-top:19px">Layers · ${current.items.length}</div><div class="layer-list">${[...current.items].reverse().map(item=>`<div class="layer-row ${item.id===selectedItemId?"active":""}" data-select-item="${escapeHTML(item.id)}"><span>${item.type==="text"?"T":item.type==="photo"?"▧":"✿"}</span><span>${escapeHTML(item.name || item.text || item.type)}</span><button data-item-action="toggle-lock" data-item-id="${escapeHTML(item.id)}" title="Lock or unlock">${item.locked?"🔒":"○"}</button></div>`).join("") || `<small style="color:#9a8f81;font-size:9px">Nothing on this page yet.</small>`}</div></aside>
    </div>`;
    attachCanvasInteractions();
  }
  function renderCanvasItem(item) {
    const style = `left:${item.x}%;top:${item.y}%;width:${item.w}%;height:${item.h}%;transform:rotate(${item.rotation||0}deg) scaleX(${item.flipX?-1:1});opacity:${item.opacity ?? 1};z-index:${item.z||2};${item.type==="text"?`color:${item.color||"#51473d"};font-size:${item.fontSize||20}px;text-align:${item.align||"left"};font-family:${item.font||"Segoe UI"},sans-serif;font-weight:${item.bold?"bold":"normal"};font-style:${item.italic?"italic":"normal"};letter-spacing:${item.spacing||0}px;`:""}`;
    const selected = item.id === selectedItemId;
    let content = "";
    if (item.type === "text") content = escapeHTML(item.text || "A little note");
    else if (item.type === "photo") content = `<span class="photo-image-area">${item.src?`<img src="${item.src}" alt="${escapeHTML(item.name||"Scrapbook photo")}" style="object-fit:${item.photoFit||"cover"}">`:`<span class="photo-placeholder">＋ Add photo</span>`}</span>${item.frameSrc?`<img class="photo-frame" src="${escapeHTML(item.frameSrc)}" alt="">`:""}`;
    else content = `<img src="${escapeHTML(item.src)}" alt="${escapeHTML(item.name||"Sticker")}">`;
    return `<div class="canvas-item ${item.type}-item ${item.type==="photo"&&item.frameSrc?"framed-photo":""} ${selected?"selected":""} ${item.locked?"locked":""}" data-canvas-item="${escapeHTML(item.id)}" style="${style}" tabindex="0" aria-label="${escapeHTML(item.name||item.text||item.type)}">${content}${selected&&!item.locked?`<button class="resize-handle" type="button" data-resize="${escapeHTML(item.id)}" aria-label="Resize ${escapeHTML(item.name||item.type)}" title="Drag to resize">↘</button>`:""}</div>`;
  }
  function pageProperties(current) {
    const item = current.items.find(entry=>entry.id===selectedItemId);
    if (!item) {
      return `<label class="prop-label">Page size</label><select id="page-ratio"><option value="portrait" ${current.ratio==="portrait"?"selected":""}>Portrait · 4:5</option><option value="landscape" ${current.ratio==="landscape"?"selected":""}>Landscape · 3:2</option><option value="square" ${current.ratio==="square"?"selected":""}>Square · 1:1</option></select><label class="prop-label">Background colour</label><input id="page-color" type="color" value="${current.background?.startsWith("#")?current.background:"#fffdf8"}"><label class="prop-label">Image background fit</label><select id="background-fit"><option value="cover" ${current.backgroundFit==="cover"?"selected":""}>Fill page</option><option value="contain" ${current.backgroundFit==="contain"?"selected":""}>Fit whole image</option></select><div class="prop-buttons"><button data-editor-tool="custom-size">Custom size</button><button data-editor-tool="clear-background">Clear background</button></div>`;
    }
    return `<span class="pill">${escapeHTML(item.type.toUpperCase())} LAYER</span><label class="prop-label">Layer name</label><input type="text" id="item-name" value="${escapeHTML(item.name || item.text || item.type)}"><div class="prop-row"><div><label class="prop-label">Width · ${Math.round(item.w)}%</label><input id="item-width" type="range" min="3" max="100" value="${Math.round(item.w)}"></div><div><label class="prop-label">Height · ${Math.round(item.h)}%</label><input id="item-height" type="range" min="3" max="100" value="${Math.round(item.h)}"></div></div><div class="prop-row"><div><label class="prop-label">Rotate °</label><input id="item-rotation" type="number" min="-180" max="180" value="${item.rotation||0}"></div><div><label class="prop-label">Opacity %</label><input id="item-opacity" type="number" min="0" max="100" value="${Math.round((item.opacity??1)*100)}"></div></div>
    ${item.type==="text"?`<label class="prop-label">Write your words</label><textarea id="item-text">${escapeHTML(item.text)}</textarea><label class="prop-label">Text size · ${item.fontSize||20}px</label><input id="item-fontsize" type="range" min="8" max="120" value="${item.fontSize||20}"><div class="prop-row"><div><label class="prop-label">Ink colour</label><input id="item-color" type="color" value="${item.color||"#51473d"}"></div><div><label class="prop-label">Alignment</label><select id="item-align"><option value="left">Left</option><option value="center" ${item.align==="center"?"selected":""}>Center</option><option value="right" ${item.align==="right"?"selected":""}>Right</option></select></div></div><label class="prop-label">Font style</label><select id="item-font"><option value="Segoe UI" ${!item.font||item.font==="Segoe UI"?"selected":""}>Clear & readable</option><option value="Bristol" ${item.font==="Bristol"?"selected":""}>Bristol handwriting</option><option value="LemonTuesday" ${item.font==="LemonTuesday"?"selected":""}>Lemon Tuesday</option><option value="HighSummit" ${item.font==="HighSummit"?"selected":""}>High Summit</option><option value="Poppin" ${item.font==="Poppin"?"selected":""}>Poppin</option><option value="Love" ${item.font==="Love"?"selected":""}>Love</option><option value="Raustila" ${item.font==="Raustila"?"selected":""}>Raustila</option><option value="SwirlyKids" ${item.font==="SwirlyKids"?"selected":""}>Swirly Kids</option><option value="Rascal" ${item.font==="Rascal"?"selected":""}>Rascal</option><option value="Mieszkanie" ${item.font==="Mieszkanie"?"selected":""}>Mieszkanie</option></select><div class="prop-buttons"><button data-item-action="bold">B Bold</button><button data-item-action="italic"><i>I Italic</i></button></div>`:item.type==="photo"?`<button class="upload-button" data-upload="photo">${item.src?"Replace this photo":"＋ Add photo to this frame"}</button><label class="prop-label">Photo fit</label><select id="item-photofit"><option value="cover" ${item.photoFit!=="contain"?"selected":""}>Fill frame</option><option value="contain" ${item.photoFit==="contain"?"selected":""}>Show whole photo</option></select>`:""}
    <div class="prop-buttons"><button data-item-action="rotate">↻ Turn</button><button data-item-action="flip">↔ Flip</button><button data-item-action="duplicate">Duplicate</button><button data-item-action="front">Bring forward</button><button data-item-action="back">Send backward</button><button data-item-action="toggle-lock">${item.locked?"Unlock":"Lock"}</button><button data-item-action="delete" style="color:#b6626b">Delete</button></div>`;
  }
  function editorAssetPanel() {
    if (activeEditorTab === "Backgrounds") {
      const colors = ["#fffdf8","#f7e8e4","#e9edf0","#ece8f2","#e9ebdf","#f4ebd0","#f1dfd7"];
      return `<button class="upload-button" data-upload="background">↑ Upload a background</button><div class="prop-label" style="margin-bottom:8px">Paper & backgrounds</div><div class="asset-grid">${backgrounds.filter(name=>!name.endsWith(".zip")).map(name=>`<button class="asset-tile" data-set-background="${assetUrl("Assets/Background",name)}" title="${escapeHTML(name)}"><img src="${assetUrl("Assets/Background",name)}" alt="" loading="lazy"></button>`).join("")}</div><div class="layer-title" style="margin-top:16px">Soft paper colours</div><div class="asset-grid">${colors.map(color=>`<button class="asset-tile" data-set-background="${color}" style="background:${color}"></button>`).join("")}</div>`;
    }
    if (activeEditorTab === "Photos") return `<button class="upload-button" data-upload="photo">↑ Upload photos from this device</button><p class="page-description" style="font-size:11px">Photos you add are saved inside your scrapbook in this browser.</p>`;
    return `<button class="upload-button" data-upload="sticker">↑ Upload a sticker image</button>${Object.entries(decorations).map(([category,names])=>`<div class="asset-groups"><div class="layer-title">${escapeHTML(category)}</div><div class="asset-grid">${names.map(name=>`<button class="asset-tile" data-add-sticker="${assetUrl(`Assets/${category}`,name)}" title="${escapeHTML(name)}"><img src="${assetUrl(`Assets/${category}`,name)}" alt="" loading="lazy"></button>`).join("")}</div></div>`).join("")}`;
  }
  function addItem(type, properties = {}) {
    if (!activeBook) return;
    rememberHistory();
    const defaults = type === "text"
      ? { x:12,y:14,w:45,h:15,text:"A little note",name:"A little note",font:"Segoe UI",fontSize:25,color:"#51473d",align:"left" }
      : type === "photo"
        ? { x:22,y:22,w:48,h:45,name:"Photo" }
        : { x:30,y:25,w:23,h:25,name:"Sticker" };
    const item = { id:makeId(),type,rotation:0,opacity:1,z:activePage().items.length+2,locked:false,...defaults,...properties };
    activePage().items.push(item);
    selectedItemId = item.id;
    playSfx("placed");
    renderEditor();
    scheduleSave();
  }
  function rememberHistory() {
    if (!activeBook) return;
    const snapshot = JSON.stringify(activeBook);
    historyStack = historyStack.slice(0, historyIndex+1);
    historyStack.push(snapshot);
    if (historyStack.length > 30) historyStack.shift();
    historyIndex = historyStack.length-1;
  }
  function restoreHistory(direction) {
    const next = historyIndex + direction;
    if (next < 0 || next >= historyStack.length) return;
    if (direction === -1 && historyIndex === historyStack.length-1 && historyStack[historyIndex] !== JSON.stringify(activeBook)) rememberHistory();
    historyIndex = direction === -1 ? Math.max(0, historyIndex-1) : Math.min(historyStack.length-1, historyIndex+1);
    activeBook = JSON.parse(historyStack[historyIndex]);
    selectedItemId = null;
    renderEditor();
    scheduleSave();
  }
  function scheduleSave() {
    if (!activeBook) return;
    $("#save-status") && ($("#save-status").textContent = "Saving your little changes…");
    clearTimeout(saveTimer);
    saveTimer = setTimeout(async () => {
      await persistBook(activeBook,true);
      if ($("#save-status")) $("#save-status").textContent = "Saved on this device ✿";
    }, 850);
  }
  function attachCanvasInteractions() {
    const stage = $("#scrapbook-stage");
    if (!stage) return;
    stage.addEventListener("pointerdown", event => {
      const node = event.target.closest("[data-canvas-item]");
      if (!node) {
        stage.querySelector(".canvas-item.selected")?.classList.remove("selected");
        stage.querySelector("[data-resize]")?.remove();
        selectedItemId = null;
        updateEditorPanels();
        return;
      }
      const id = node.dataset.canvasItem;
      const item = activePage().items.find(entry=>entry.id===id);
      if (!item) return;
      const previousNode = $(`[data-canvas-item="${CSS.escape(selectedItemId || "")}"]`, stage);
      if (previousNode && previousNode !== node) {
        previousNode.classList.remove("selected");
        previousNode.querySelector("[data-resize]")?.remove();
      }
      selectedItemId = id;
      node.classList.add("selected");
      if (!item.locked && !node.querySelector("[data-resize]")) {
        const handle = document.createElement("button");
        handle.type = "button";
        handle.className = "resize-handle";
        handle.dataset.resize = id;
        handle.setAttribute("aria-label", `Resize ${item.name || item.type}`);
        handle.title = "Drag to resize";
        handle.textContent = "↘";
        node.append(handle);
      }
      updateEditorPanels();
      if (item.locked) return;
      event.preventDefault();
      const bounds = stage.getBoundingClientRect();
      const initialX = event.clientX, initialY = event.clientY;
      const oldX = item.x, oldY = item.y, oldW = item.w, oldH = item.h;
      const resizing = event.target.closest("[data-resize]");
      let moved = false;
      const move = moveEvent => {
        const dx = (moveEvent.clientX-initialX)/bounds.width*100;
        const dy = (moveEvent.clientY-initialY)/bounds.height*100;
        if (Math.abs(dx) + Math.abs(dy) > .2) moved = true;
        if (resizing) {
          let nextW = Math.max(4,Math.min(100-oldX,oldW+dx));
          let nextH = Math.max(4,Math.min(100-oldY,oldH+dy));
          if (item.type === "photo" || item.type === "sticker") {
            if (Math.abs(dx) >= Math.abs(dy)) nextH = nextW * oldH / oldW;
            else nextW = nextH * oldW / oldH;
            const scale = Math.min(1,(100-oldX)/nextW,(100-oldY)/nextH);
            nextW *= scale;
            nextH *= scale;
          }
          item.w = nextW;
          item.h = nextH;
          node.style.width = `${item.w}%`; node.style.height = `${item.h}%`;
        } else {
          item.x = Math.max(0,Math.min(100-item.w,oldX+dx));
          item.y = Math.max(0,Math.min(100-item.h,oldY+dy));
          node.style.left = `${item.x}%`; node.style.top = `${item.y}%`;
        }
      };
      const finish = () => {
        window.removeEventListener("pointermove",move);
        window.removeEventListener("pointerup",finish);
        if (moved) { scheduleSave(); updateEditorPanels(); }
      };
      if (resizing) event.stopPropagation();
      rememberHistory();
      window.addEventListener("pointermove",move);
      window.addEventListener("pointerup",finish,{once:true});
    });
  }
  function updateEditorPanels() {
    const props=$("#editor-properties");
    if (!props) return;
    const items = activePage().items;
    const layerList = [...items].reverse().map(item=>`<div class="layer-row ${item.id===selectedItemId?"active":""}" data-select-item="${escapeHTML(item.id)}"><span>${item.type==="text"?"T":item.type==="photo"?"▧":"✿"}</span><span>${escapeHTML(item.name||item.text||item.type)}</span><button data-item-action="toggle-lock" data-item-id="${escapeHTML(item.id)}">${item.locked?"🔒":"○"}</button></div>`).join("") || `<small style="color:#9a8f81;font-size:9px">Nothing on this page yet.</small>`;
    const oldList=$(".layer-list",props);
    if(oldList) oldList.innerHTML=layerList;
    const currentPanel=props.querySelector(".layer-title");
    const body=props;
    const ratio=activePage();
    body.innerHTML=`<div class="layer-title">Page & layers</div>${pageProperties(ratio)}<div class="layer-title" style="margin-top:19px">Layers · ${items.length}</div><div class="layer-list">${layerList}</div>`;
    const selected=$(`[data-canvas-item="${CSS.escape(selectedItemId||"")}"]`);
    if(selected) selected.classList.add("selected");
  }
  function openEditor(book) {
    activeBook = book;
    activeBook.pages ||= [makePage()];
    activeBook.pageIndex ||= 0;
    selectedItemId = null;
    historyStack = [JSON.stringify(activeBook)];
    historyIndex = 0;
    activeEditorTab = "Backgrounds";
    setPage("editor");
    playSfx("page");
  }
  function showDialog(markup) {
    $("#dialog-content").innerHTML=markup;
    if(!dialog.open) dialog.showModal();
  }
  function closeDialog() { if(dialog.open) dialog.close(); }
  function createDialog(defaultDate=todayString()) {
    showDialog(`<form class="modal-form" id="create-form"><span class="eyebrow">A BRAND NEW LITTLE PAGE</span><h2>What are we keeping?</h2><p>Choose the kind of memory you want to make.</p><label for="create-type">A little format</label><select id="create-type">${createTypes.map(([name,desc])=>`<option value="${escapeHTML(name)}">${escapeHTML(name)} — ${escapeHTML(desc)}</option>`).join("")}</select><label for="create-title">Give it a name</label><input id="create-title" placeholder="A little scrapbook" maxlength="80"><label for="create-date">The day it belongs to</label><input type="date" id="create-date" value="${defaultDate}"><div class="modal-actions"><button type="button" class="button-quiet" data-close-dialog>Not now</button><button type="submit" class="button-primary">Let's make it ✿</button></div></form>`);
  }
  async function createBook(type,title,date) {
    const newBook=blankBook(title||type,type);
    newBook.date=date||todayString();
    if(type!=="Custom Blank Scrapbook"){
      const initialText={ "Daily Diary":"A little note about today","Weekly Diary":"My week, in little pieces","Letters to Myself":"Dear me,","Playlist Memories":"Songs that sound like today","Travel Journal":"Wish you were here..." }[type]||"A little moment I want to keep";
      newBook.pages[0].items.push({id:makeId(),type:"text",x:10,y:12,w:70,h:15,text:initialText,name:"A little note",font:"Segoe UI",fontSize:25,color:"#51473d",rotation:0,opacity:1,z:2});
    }
    closeDialog();
    activeBook=newBook;
    await persistBook(newBook,true);
    openEditor(newBook);
  }
  function currentItem(id=selectedItemId) { return activePage()?.items.find(item=>item.id===id); }
  function changeItem(action,id=selectedItemId) {
    const item=currentItem(id);
    if(!item) return;
    if(action==="delete"){
      rememberHistory();
      activePage().items=activePage().items.filter(entry=>entry.id!==id);
      selectedItemId=null;
      renderEditor();scheduleSave();return;
    }
    if(action==="duplicate"){
      rememberHistory();
      const clone=JSON.parse(JSON.stringify(item));clone.id=makeId();clone.name=`${item.name||item.type} copy`;clone.x=Math.min(100-item.w,item.x+4);clone.y=Math.min(100-item.h,item.y+4);clone.z=(item.z||1)+1;activePage().items.push(clone);selectedItemId=clone.id;
    } else if(action==="rotate") { rememberHistory();item.rotation=(item.rotation||0)+15; }
    else if(action==="flip") { rememberHistory();item.flipX=!item.flipX; }
    else if(action==="toggle-lock") { item.locked=!item.locked; }
    else if(action==="front") { rememberHistory();item.z=Math.max(...activePage().items.map(entry=>entry.z||1))+1; }
    else if(action==="back") { rememberHistory();item.z=Math.min(...activePage().items.map(entry=>entry.z||1))-1; }
    else if(action==="bold"||action==="italic"){rememberHistory();item[action]=!item[action];}
    else return;
    renderEditor();scheduleSave();
  }
  function changePage(action) {
    if(action==="add-page"){activeBook.pages.push(makePage());activeBook.pageIndex=activeBook.pages.length-1;}
    else if(action==="previous-page") activeBook.pageIndex=Math.max(0,activeBook.pageIndex-1);
    else if(action==="next-page") activeBook.pageIndex=Math.min(activeBook.pages.length-1,activeBook.pageIndex+1);
    else if(action==="duplicate-page"){const copy=JSON.parse(JSON.stringify(activePage()));copy.id=makeId();copy.items=copy.items.map(item=>({...item,id:makeId()}));activeBook.pages.splice(activeBook.pageIndex+1,0,copy);activeBook.pageIndex++;}
    selectedItemId=null;renderEditor();scheduleSave();
  }
  function dataUrl(file) {
    return new Promise((resolve,reject)=>{
      const reader=new FileReader();
      reader.onload=()=>resolve(reader.result);
      reader.onerror=()=>reject(reader.error||new Error(`Could not read ${file.name}.`));
      reader.readAsDataURL(file);
    });
  }
  async function handleUploads(files,purpose) {
    if(!files.length)return;
    if(!activeBook && (purpose==="photo"||purpose==="sticker"||purpose==="background")) {
      const book=blankBook("A little scrapbook");
      activeBook=book;
      await persistBook(book,true);
    }
    for(const file of files) {
      if(!file.type.startsWith("image/")) { notify(`${file.name} is not an image file.`,true);continue; }
      try {
        const src=await dataUrl(file);
        if(purpose==="background") { activePage().background=src;activePage().backgroundFit="cover"; }
        else if(purpose==="photo"&&currentItem()?.type==="photo") { currentItem().src=src;currentItem().name=file.name; }
        else addItem(purpose==="sticker"?"sticker":"photo",{src,name:file.name});
      } catch(error) { notify(error.message,true); }
    }
    if(page!=="editor") openEditor(activeBook); else renderEditor();
    scheduleSave();
  }
  async function exportBook(format) {
    if(!activeBook)return;
    const pageData=activePage();
    const canvas=document.createElement("canvas");
    const dimensions=pageData.customDimensions || (pageData.ratio==="landscape"?[1500,1000]:pageData.ratio==="square"?[1200,1200]:[1000,1250]);
    canvas.width=dimensions[0];canvas.height=dimensions[1];
    const context=canvas.getContext("2d");
    const background=pageData.background||"#fffdf8";
    context.fillStyle=background.startsWith("#")?background:"#fffdf8";context.fillRect(0,0,canvas.width,canvas.height);
    if(!background.startsWith("#")) await drawImageFit(context,background,0,0,canvas.width,canvas.height,pageData.backgroundFit||"cover");
    for(const item of [...pageData.items].sort((a,b)=>(a.z||0)-(b.z||0))) {
      const x=item.x/100*canvas.width,y=item.y/100*canvas.height,w=item.w/100*canvas.width,h=item.h/100*canvas.height;
      context.save();context.globalAlpha=item.opacity??1;context.translate(x+w/2,y+h/2);context.rotate((item.rotation||0)*Math.PI/180);
      if(item.type==="text") {
        context.fillStyle=item.color||"#51473d";context.textAlign=item.align||"left";
        const size=item.fontSize||20;context.font=`${item.italic?"italic ":""}${item.bold?"bold ":""}${size*2}px "${item.font||"Bristol"}"`;
        const lines=String(item.text||"").split("\n");lines.forEach((line,index)=>context.fillText(line,-w/2,index*size*2.35,w));
      } else if(item.type==="photo") {
        context.fillStyle="#fff";context.fillRect(-w/2,-h/2,w,h);
        if(item.src) {
          const inset=item.frameSrc?{left:.14,top:.12,right:.14,bottom:.20}:{left:.08,top:.08,right:.08,bottom:.18};
          await drawImageFit(context,item.src,-w/2+w*inset.left,-h/2+h*inset.top,w*(1-inset.left-inset.right),h*(1-inset.top-inset.bottom),item.photoFit||"cover");
        }
        if(item.frameSrc) {
          const frame=await loadImage(item.frameSrc);
          if(frame)context.drawImage(frame,-w/2,-h/2,w,h);
        }
      } else if(item.src) {
        const image=await loadImage(item.src);
        if(image){context.drawImage(image,-w/2,-h/2,w,h);}
      }
      if(item.flipX){context.translate(w/2,0);context.scale(-1,1);context.translate(-w/2,0);}
      context.restore();
    }
    if(format==="pdf") {
      const url=canvas.toDataURL("image/png");
      const printWindow=window.open("","_blank");
      if(!printWindow){notify("Allow pop-ups to print or save your scrapbook as a PDF.",true);return;}
      printWindow.document.write(`<html><head><title>${escapeHTML(activeBook.title)}</title><style>@page{margin:0}body{margin:0}img{width:100vw;height:100vh;object-fit:contain}</style></head><body><img src="${url}" onload="window.print()"></body></html>`);
      printWindow.document.close();return;
    }
    const mime=format==="jpg"?"image/jpeg":"image/png";
    const link=document.createElement("a");link.download=`${(activeBook.title||"mimori-memory").replace(/[^\w-]+/g,"-")}.${format==="jpg"?"jpg":"png"}`;link.href=canvas.toDataURL(mime,.92);link.click();playSfx("shutter");
  }
  function drawImageFit(context,src,x,y,w,h,fit) {
    return loadImage(src).then(image=>{
      if(!image)return;
      const scale=fit==="contain"?Math.min(w/image.width,h/image.height):Math.max(w/image.width,h/image.height);
      const dw=image.width*scale,dh=image.height*scale;
      context.drawImage(image,x+(w-dw)/2,y+(h-dh)/2,dw,dh);
    });
  }
  function loadImage(src) {
    return new Promise(resolve=>{const image=new Image();image.onload=()=>resolve(image);image.onerror=()=>resolve(null);image.src=src;});
  }
  function showMusicLibrary() {
    const soundLabels=["Button press","New notification","Notification","Camera shutter","Computer click","Mouse click","Page turn"];
    const markup=`<div class="paper-panel" style="margin-top:22px"><div class="section-heading" style="margin:0 0 12px"><div><h2>Music & tiny sounds</h2><p>Your collected soundtrack and sound effects.</p></div></div><div class="feature-grid">${musicTracks.map(([filename,title],index)=>`<article class="feature-tile" style="min-height:auto;padding:12px"><div style="display:flex;justify-content:space-between;align-items:center"><div><b style="font-size:10px">${escapeHTML(title)}</b><small style="display:block;color:#a09689;font-size:8px;margin-top:3px">Local music track</small></div><button class="button-soft" data-play-track="${index}">${index===currentTrack&& !audio.paused?"Pause":"Play"} ♫</button></div></article>`).join("")}</div><div class="layer-title" style="margin:18px 0 10px">Sound effects</div><div class="toolbar-row">${soundLabels.map((title,index)=>`<button class="button-soft" data-preview-sfx="${index}">${escapeHTML(title)} ♫</button>`).join("")}</div></div>`;
    const host=$("#page-content");
    if(host) host.insertAdjacentHTML("beforeend",markup);
  }
  function trackTitle(index) { return musicTracks[index]?.[1] || "A little background music"; }
  function loadTrack(index, autoplay=false) {
    currentTrack=(index+musicTracks.length)%musicTracks.length;
    audio.src=assetUrl("Music",musicTracks[currentTrack][0]);
    $("#mini-track").textContent=trackTitle(currentTrack);
    $("#mini-status").textContent=autoplay?"Starting your soundtrack…":"A soundtrack for this little moment";
    if(prefs.music && autoplay) audio.play().then(()=>{$("#mini-play").textContent="Ⅱ";$("#mini-status").textContent="Playing softly";}).catch(()=>notify("This track could not be played. Try another one.",true));
    else $("#mini-play").textContent="▶";
  }
  function skipTrack(direction) {
    const wasPlaying=!audio.paused;
    loadTrack(currentTrack+direction,wasPlaying);
    if(!wasPlaying)$("#mini-status").textContent="Ready when you are";
  }
  function toggleMusic() {
    if(!prefs.music){notify("Turn background music on in Settings to play a track.");return;}
    if(audio.paused) {
      if(!audio.src) loadTrack(currentTrack,false);
      audio.play().then(()=>{$("#mini-play").textContent="Ⅱ";$("#mini-status").textContent="Playing softly"}).catch(()=>notify("This track could not be played. Try another one.",true));
    } else {audio.pause();$("#mini-play").textContent="▶";$("#mini-status").textContent="Paused for now";}
  }
  async function doFeature(action,id) {
    if(action==="on-this-day"||action==="random-memory") {
      const book=books.find(item=>item.id===id);
      if(book)openEditor(book);else createDialog();
    } else if(action==="future-letter")setPage("capsule");
    else if(action==="year-review"||action==="monthly-recap") {
      const period=action==="year-review"?String(new Date().getFullYear()):new Date().toLocaleDateString(undefined,{month:"long",year:"numeric"});
      const matching=books.filter(book=>action==="year-review"?book.date?.startsWith(period):book.date?.startsWith(todayString().slice(0,7)));
      const title=action==="year-review"?`${period} — my little year`:`${period} — little moments`;
      const recap=blankBook(title,action==="year-review"?"Year in Review":"Monthly Memories");
      recap.date=todayString();
      recap.pages[0].items.push({id:makeId(),type:"text",x:10,y:8,w:80,h:13,text:title,name:"Recap title",font:"Bubbly",fontSize:28,color:"#65564c",align:"center",rotation:0,opacity:1,z:2});
      const labels=matching.map(book=>`• ${book.title} — ${prettyDate(book.date)}`);
      recap.pages[0].items.push({id:makeId(),type:"text",x:10,y:25,w:80,h:60,text:labels.length?labels.join("\n"):"A fresh page, ready for the memories still to come.",name:"Memory recap",font:"LemonTuesday",fontSize:19,color:"#83766a",rotation:0,opacity:1,z:3});
      await persistBook(recap,true);openEditor(recap);
    } else if(action==="surprise") {
      const options=["Make a page for something ordinary you loved today.","Add a photo that makes you laugh.","Write down a little detail you hope you remember.","Make a playlist page for your current mood."];
      showDialog(`<div class="modal-form"><span class="eyebrow">A LITTLE SURPRISE</span><h2>${options[Math.floor(Math.random()*options.length)]}</h2><p>Sometimes the smallest things turn into the sweetest memories.</p><div class="modal-actions"><button class="button-quiet" data-close-dialog>Maybe later</button><button class="button-primary" data-action="create">Make a page ✿</button></div></div>`);
    }
  }
  function filterBooks() {
    const term=($("#book-search")?.value||"").toLowerCase();
    const filter=$("#book-filter")?.value||"all";
    const sort=$("#sort-books")?.value||"recent";
    let rows=books.filter(book=>(book.title+" "+book.type+" "+(book.collection||"")).toLowerCase().includes(term));
    if(filter==="favorites")rows=rows.filter(book=>book.favorite);
    else if(filter!=="all")rows=rows.filter(book=>book.status===filter);
    if(sort==="oldest")rows.reverse();
    else if(sort==="title")rows.sort((a,b)=>a.title.localeCompare(b.title));
    const grid=$("#book-grid");
    if(grid)grid.innerHTML=rows.length?rows.map(bookCard).join(""):`<div class="empty-state" style="grid-column:1/-1"><h3>No matching memories found</h3><p>Try a different search or filter.</p></div>`;
  }
  function editBookMenu(book) {
    showDialog(`<div class="modal-form"><span class="eyebrow">A LITTLE PAGE OF YOURS</span><h2>${escapeHTML(book.title)}</h2><p>${escapeHTML(book.type)} · ${prettyDate(book.date)}</p><div class="prop-buttons"><button data-book-action="rename" data-book-id="${escapeHTML(book.id)}">Rename</button><button data-book-action="collection" data-book-id="${escapeHTML(book.id)}">Add to collection</button><button data-book-action="favorite" data-book-id="${escapeHTML(book.id)}">${book.favorite?"♥ Remove favourite":"♡ Add favourite"}</button></div><div class="modal-actions" style="justify-content:space-between"><button class="button-quiet" data-book-action="delete" data-book-id="${escapeHTML(book.id)}">Delete</button><div><button class="button-soft" data-book-action="duplicate" data-book-id="${escapeHTML(book.id)}">Duplicate</button><button class="button-primary" data-book-action="edit" data-book-id="${escapeHTML(book.id)}">Open scrapbook</button></div></div></div>`);
  }
  async function bookAction(action,id) {
    const book=books.find(entry=>entry.id===id);
    if(!book)return;
    closeDialog();
    if(action==="edit")openEditor(book);
    else if(action==="delete") {
      if(!window.confirm(`Delete “${book.title}”? This cannot be undone.`))return;
      try {
        await storeRequest("books","readwrite",store=>store.delete(id));
        books=books.filter(entry=>entry.id!==id);
        $("#scrapbook-count").textContent=String(books.length);
        renderPage(page);notify("That scrapbook has been removed.");
      } catch(error) { notify(`Could not delete this scrapbook: ${error.message}`,true); }
    } else if(action==="duplicate") {
      const copy=JSON.parse(JSON.stringify(book));copy.id=makeId();copy.title=`${book.title} (copy)`;copy.createdAt=Date.now();copy.updatedAt=Date.now();copy.status="draft";
      await persistBook(copy);renderPage(page);
    } else if(action==="favorite") {
      book.favorite=!book.favorite;await persistBook(book,true);renderPage(page);
    } else if(action==="rename") {
      const title=window.prompt("Give this memory a new name:",book.title);
      if(title?.trim()){book.title=title.trim();await persistBook(book,true);renderPage(page);}
    } else if(action==="collection") {
      const name=window.prompt("Which collection should hold this page?",book.collection||"");
      if(name!==null){book.collection=name.trim();if(book.collection)collections.add(book.collection);writeJSON("mimori-collections",[...collections]);await persistBook(book,true);renderPage(page);}
    }
  }
  function makeBackup() {
    const data={app:"Mimori",version:1,exportedAt:new Date().toISOString(),books};
    const blob=new Blob([JSON.stringify(data,null,2)],{type:"application/json"});
    const link=document.createElement("a");link.href=URL.createObjectURL(blob);link.download="mimori-memory-backup.json";link.click();URL.revokeObjectURL(link.href);
  }
  async function showStorage() {
    if(navigator.storage?.estimate) {
      try {
        const estimate=await navigator.storage.estimate();
        const used=(estimate.usage||0)/1024/1024,quota=(estimate.quota||0)/1024/1024;
        notify(`Using ${used.toFixed(1)} MB of about ${quota.toFixed(0)} MB available.`);
      } catch(error){notify(`Could not check browser storage: ${error.message}`,true);}
    } else notify("Storage information is not available in this browser.");
  }
  let clipboardItem=null;
  document.addEventListener("click",async event=>{
    const target=event.target.closest("button,[data-page],[data-open-book],[data-select-item],[data-add-asset],[data-calendar-date]");
    if(!target)return;
    if(target.tagName==="BUTTON")playSfx("click");
    if(target.matches("[data-page]")){setPage(target.dataset.page);return;}
    if(target.id==="mobile-menu"){$("#sidebar").classList.toggle("open");return;}
    if(target.dataset.action==="create"){createDialog();return;}
    if(target.dataset.action==="prompt"){createDialog();return;}
    if(target.dataset.action==="new-collection"){
      const name=window.prompt("Name your little collection:");
      if(name?.trim()){collections.add(name.trim());writeJSON("mimori-collections",[...collections]);notify(`“${name.trim()}” is ready for its first page.`);renderCollections();}
      return;
    }
    if(target.dataset.action==="storage"){showStorage();return;}
    if(target.dataset.action==="backup"){makeBackup();notify("Your Mimori backup is ready to download.");return;}
    if(target.dataset.closeDialog!==undefined){closeDialog();return;}
    if(target.dataset.openBook){const book=books.find(entry=>entry.id===target.dataset.openBook);if(book)editBookMenu(book);return;}
    if(target.dataset.selectItem){selectedItemId=target.dataset.selectItem;renderEditor();return;}
    if(target.dataset.editorTab){activeEditorTab=target.dataset.editorTab;renderEditor();return;}
    if(target.dataset.setBackground){
      rememberHistory();activePage().background=target.dataset.setBackground;activePage().backgroundFit="cover";renderEditor();scheduleSave();return;
    }
    if(target.dataset.addSticker){
      const item={src:target.dataset.addSticker,name:target.title.replace(/\.png$/,"")};
      addItem("sticker",item);return;
    }
    if(target.dataset.addAsset){
      const category=target.dataset.assetCategory;
      const name=target.querySelector("small")?.textContent||"Scrapbook asset";
      showDialog(`<div class="modal-form"><span class="eyebrow">${escapeHTML(category)}</span><h2>${escapeHTML(name)}</h2><img src="${target.dataset.addAsset}" alt="${escapeHTML(name)}" style="display:block;max-width:min(360px,70vw);max-height:48vh;object-fit:contain;margin:14px auto;border-radius:8px"><p>Use this little piece in a scrapbook. You can move and resize it once it’s on your page.</p><div class="modal-actions"><button class="button-quiet" data-close-dialog>Close</button><button class="button-primary" data-library-use="${target.dataset.addAsset}" data-library-category="${escapeHTML(category)}" data-library-name="${escapeHTML(name)}">Use in a scrapbook ✿</button></div></div>`);
      return;
    }
    if(target.dataset.libraryUse){
      closeDialog();
      if(!activeBook)activeBook=blankBook("A little scrapbook");
      if(target.dataset.libraryCategory==="Backgrounds"){
        rememberHistory();activePage().background=target.dataset.libraryUse;activePage().backgroundFit="cover";
      }else addItem("sticker",{src:target.dataset.libraryUse,name:target.dataset.libraryName||"Sticker"});
      await persistBook(activeBook,true);
      openEditor(activeBook);return;
    }
    if(target.dataset.upload){uploadPurpose=target.dataset.upload;$("#upload-input").click();return;}
    if(target.dataset.editorTool){
      const tool=target.dataset.editorTool;
      if(tool==="undo"){restoreHistory(-1);return;}
      if(tool==="redo"){restoreHistory(1);return;}
      if(tool==="add-text"){addItem("text");return;}
      if(tool==="save"){clearTimeout(saveTimer);activeBook.status="saved";await persistBook(activeBook);return;}
      if(tool==="export-png"){await exportBook("png");return;}
      if(tool==="export-jpg"){await exportBook("jpg");return;}
      if(tool==="export-pdf"){await exportBook("pdf");return;}
      if(tool==="zoom-in"||tool==="zoom-out"){editorZoom=Math.max(.5,Math.min(1.5,editorZoom+(tool==="zoom-in"?.1:-.1)));renderEditor();return;}
      if(tool==="toggle-assets"){$("#editor-assets")?.classList.toggle("open");return;}
      if(tool==="toggle-properties"){$("#editor-properties")?.classList.toggle("open");return;}
      if(["add-page","previous-page","next-page","duplicate-page"].includes(tool)){changePage(tool);return;}
      if(tool==="clear-background"){rememberHistory();activePage().background="#fffdf8";renderEditor();scheduleSave();return;}
      if(tool==="custom-size"){
        const dimensions=window.prompt("Enter a page size as width x height (for example 1200 x 1500):","1200 x 1500");
        const parsed=dimensions?.match(/^\s*(\d{2,5})\s*[x×,]\s*(\d{2,5})\s*$/i);
        if(!parsed){if(dimensions)notify("Please enter a size like 1200 x 1500.",true);return;}
        const width=Number(parsed[1]),height=Number(parsed[2]);
        if(width<300||height<300||width>6000||height>6000){notify("Page dimensions must be between 300 and 6000 pixels.",true);return;}
        activePage().ratio=width/height>1.1?"landscape":width/height<.9?"portrait":"square";activePage().customDimensions=[width,height];renderEditor();scheduleSave();return;
      }
    }
    if(target.dataset.itemAction){changeItem(target.dataset.itemAction,target.dataset.itemId||selectedItemId);return;}
    if(target.dataset.month){
      if(target.dataset.month==="prev")monthCursor=new Date(monthCursor.getFullYear(),monthCursor.getMonth()-1,1);
      else if(target.dataset.month==="next")monthCursor=new Date(monthCursor.getFullYear(),monthCursor.getMonth()+1,1);
      else monthCursor=new Date(new Date().getFullYear(),new Date().getMonth(),1);
      renderCalendar();return;
    }
    if(target.dataset.calendarDate){
      const existing=books.filter(book=>book.date===target.dataset.calendarDate);
      if(existing.length){const book=existing[0];editBookMenu(book);}
      else createDialog(target.dataset.calendarDate);
      return;
    }
    if(target.dataset.bookAction){await bookAction(target.dataset.bookAction,target.dataset.bookId);return;}
    if(target.dataset.feature){await doFeature(target.dataset.feature,target.dataset.featureBook);return;}
    if(target.dataset.playTrack!==undefined){
      const index=Number(target.dataset.playTrack);
      if(currentTrack===index&&!audio.paused)toggleMusic();else {loadTrack(index,false);toggleMusic();}
      renderPage(page);return;
    }
    if(target.dataset.previewSfx!==undefined){
      const files=["dragon-studio-button-press-382713.mp3","dragon-studio-new-notification-3-398649.mp3","dragon-studio-notification-sound-effect-372475.mp3","freesound_community-camera-shutter-6305.mp3","universfield-computer-mouse-click-352734.mp3","universfield-mouse-click-351398.mp3","xpmonster-turning-page-in-a-book-419580.mp3"];
      if(!prefs.sounds){notify("Turn sound effects on in Settings to preview a sound.");return;}
      const sample=new Audio(assetUrl("Sound effects",files[Number(target.dataset.previewSfx)]));
      sample.volume=.5;sample.play().catch(()=>notify("That sound could not be played.",true));return;
    }
    if(target.id==="mini-play"){toggleMusic();return;}
    if(target.id==="previous-track"){skipTrack(-1);return;}
    if(target.id==="next-track"){skipTrack(1);return;}
    if(target.dataset.openCapsule){
      const capsule=await storeRequest("capsules","readonly",store=>store.get(target.dataset.openCapsule)).catch(error=>{notify(error.message,true);return null;});
      if(!capsule)return;
      if(Date.now()<capsule.openAt){notify("This letter is still tucked away. Come back on its opening day.");return;}
      showDialog(`<div class="modal-form"><span class="eyebrow">A NOTE FROM THE PAST</span><h2>${escapeHTML(capsule.title)}</h2><p>${escapeHTML(capsule.message).replace(/\n/g,"<br>")}</p><small style="color:#9b8f82">Written ${prettyDate(capsule.createdAt.slice(0,10))}</small><div class="modal-actions"><button class="button-primary" data-close-dialog>Keep this close</button></div></div>`);return;
    }
  });
  document.addEventListener("input",event=>{
    if(event.target.id==="book-title"&&activeBook){activeBook.title=event.target.value;$("#page-crumb").textContent="Scrapbook editor";scheduleSave();}
    else if(event.target.id==="book-search"){filterBooks();}
    else if(event.target.id==="library-search"){renderLibrary();$("#library-search")?.focus();const input=$("#library-search");input?.setSelectionRange(input.value.length,input.value.length);}
    else if(event.target.id==="item-text"&&currentItem()){currentItem().text=event.target.value;const itemNode=$(`[data-canvas-item="${CSS.escape(selectedItemId)}"]`);if(itemNode)itemNode.innerText=event.target.value;scheduleSave();}
    else if(event.target.id==="item-name"&&currentItem()){currentItem().name=event.target.value;const active=document.activeElement;updateEditorPanels();$("#item-name")?.focus();if(active?.selectionStart!==undefined)$("#item-name")?.setSelectionRange(active.selectionStart,active.selectionEnd);}
    else if(["item-width","item-height","item-fontsize"].includes(event.target.id)&&currentItem()){
      const item=currentItem();
      const property=event.target.id==="item-width"?"w":event.target.id==="item-height"?"h":"fontSize";
      const minimum=property==="fontSize"?8:3;
      const maximum=property==="fontSize"?120:100;
      item[property]=Math.max(minimum,Math.min(maximum,Number(event.target.value)||minimum));
      const node=$(`[data-canvas-item="${CSS.escape(item.id)}"]`);
      if(node){
        if(property==="w")node.style.width=`${item.w}%`;
        else if(property==="h")node.style.height=`${item.h}%`;
        else node.style.fontSize=`${item.fontSize}px`;
      }
      const label=event.target.previousElementSibling;
      if(label)label.textContent=property==="fontSize"?`Text size · ${item.fontSize}px`:`${property==="w"?"Width":"Height"} · ${Math.round(item[property])}%`;
      scheduleSave();
    }
  });
  document.addEventListener("change",event=>{
    const input=event.target;
    if(input.id==="upload-input")handleUploads([...input.files],uploadPurpose).finally(()=>{input.value="";});
    else if(input.id==="book-filter"||input.id==="sort-books")filterBooks();
    else if(input.id==="library-filter")renderLibrary();
    else if(input.dataset.setting){
      prefs[input.dataset.setting]=input.checked;writeJSON("mimori-prefs",prefs);
      if(input.dataset.setting==="animations")document.body.classList.toggle("no-animations",!input.checked);
      if(input.dataset.setting==="music"&&!prefs.music){audio.pause();$("#mini-play").textContent="▶";$("#mini-status").textContent="Music is turned off";}
      notify(`${input.dataset.setting==="sounds"?"Sound effects":input.dataset.setting==="music"?"Music":"Decorative animations"} ${input.checked?"on":"off"}.`);
    } else if(input.id==="page-ratio"){activePage().ratio=input.value;renderEditor();scheduleSave();}
    else if(input.id==="page-color"){activePage().background=input.value;renderEditor();scheduleSave();}
    else if(input.id==="background-fit"){activePage().backgroundFit=input.value;const stage=$("#scrapbook-stage");if(stage&&!activePage().background.startsWith("#"))stage.style.backgroundSize=input.value;scheduleSave();}
    else if(input.id==="item-width"&&currentItem()){currentItem().w=Math.max(3,Math.min(100,Number(input.value)||10));renderEditor();scheduleSave();}
    else if(input.id==="item-height"&&currentItem()){currentItem().h=Math.max(3,Math.min(100,Number(input.value)||10));renderEditor();scheduleSave();}
    else if(input.id==="item-rotation"&&currentItem()){currentItem().rotation=Number(input.value)||0;renderEditor();scheduleSave();}
    else if(input.id==="item-opacity"&&currentItem()){currentItem().opacity=Math.max(0,Math.min(1,(Number(input.value)||0)/100));renderEditor();scheduleSave();}
    else if(input.id==="item-fontsize"&&currentItem()){currentItem().fontSize=Math.max(8,Math.min(120,Number(input.value)||20));renderEditor();scheduleSave();}
    else if(input.id==="item-color"&&currentItem()){currentItem().color=input.value;renderEditor();scheduleSave();}
    else if(input.id==="item-font"&&currentItem()){currentItem().font=input.value;renderEditor();scheduleSave();}
    else if(input.id==="item-align"&&currentItem()){currentItem().align=input.value;renderEditor();scheduleSave();}
    else if(input.id==="item-photofit"&&currentItem()){currentItem().photoFit=input.value;renderEditor();scheduleSave();}
    else if(input.id==="theme-choice"){prefs.theme=input.value;document.body.dataset.theme=input.value;writeJSON("mimori-prefs",prefs);}
    else if(input.id==="create-type"){
      const found=createTypes.find(type=>type[0]===input.value);
      const title=$("#create-title");if(title&&!title.value)title.placeholder=input.value;
    }
  });
  document.addEventListener("submit",async event=>{
    if(event.target.id==="create-form"){
      event.preventDefault();
      const type=$("#create-type").value;
      await createBook(type,$("#create-title").value.trim()||type,$("#create-date").value);
    } else if(event.target.id==="capsule-form"){
      event.preventDefault();
      const openDate=$("#capsule-date").value;
      const capsule={id:makeId(),title:$("#capsule-title").value.trim()||"A note for later",message:$("#capsule-message").value.trim(),openDate,openAt:new Date(`${openDate}T00:00:00`).getTime(),createdAt:new Date().toISOString()};
      try {
        await storeRequest("capsules","readwrite",store=>store.put(capsule));
        notify("Your letter is safely sealed until then ✉");renderCapsule();
      } catch(error){notify(`Could not seal your letter: ${error.message}`,true);}
    }
  });
  document.addEventListener("keydown",event=>{
    if(page!=="editor"||event.target.matches("input,textarea,[contenteditable=true]"))return;
    if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==="z"){event.preventDefault();restoreHistory(event.shiftKey?1:-1);}
    else if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==="y"){event.preventDefault();restoreHistory(1);}
    else if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==="c"&&currentItem()){clipboardItem=JSON.parse(JSON.stringify(currentItem()));}
    else if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==="v"&&clipboardItem){event.preventDefault();const {id,...copy}=clipboardItem;addItem(copy.type,{...copy,x:Math.min(100-copy.w,copy.x+3),y:Math.min(100-copy.h,copy.y+3)});}
    else if((event.key==="Delete"||event.key==="Backspace")&&currentItem()){event.preventDefault();changeItem("delete");}
  });
  audio.addEventListener("ended",()=>loadTrack(currentTrack+1,true));
  $("#today-chip").querySelector("span").textContent=new Date().toLocaleDateString(undefined,{weekday:"short",month:"short",day:"numeric"});
  dialog.addEventListener("click",event=>{if(event.target===dialog)closeDialog();});
  $("#page-content").addEventListener("click",event=>{
    const mobileAction=event.target.closest("[data-page]");
    if(mobileAction) { event.stopPropagation();setPage(mobileAction.dataset.page); }
  });
  async function initialize() {
    document.body.dataset.theme=prefs.theme||"warm";
    document.body.classList.toggle("no-animations",!prefs.animations);
    try {
      database=await dbOpen();
      await loadBooks();
      setPage("home");
      loadTrack(currentTrack,false);
    } catch(error) {
      console.error("Mimori could not initialize local storage",error);
      $("#page-content").innerHTML=`<div class="empty-state"><div class="empty-icon">♡</div><h3>Your little world could not open</h3><p>${escapeHTML(error.message||"Browser storage is not available.")} Try opening Mimori in a current browser with local storage enabled.</p></div>`;
      notify("Mimori couldn't open its local scrapbook library.",true);
    }
  }
  initialize();
})();
