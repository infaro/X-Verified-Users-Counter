(() => {
  const seenAll = new Set();
  const seenVerified = new Set();

  function pickScroller() {
    const firstCell = document.querySelector('[data-testid="UserCell"]');
    if (!firstCell) return null;

    let el = firstCell.parentElement;
    while (el && el !== document.body) {
      const style = getComputedStyle(el);
      const canScroll =
        el.scrollHeight > el.clientHeight &&
        /(auto|scroll)/.test(style.overflowY);

      if (canScroll) return el;
      el = el.parentElement;
    }
    return document.scrollingElement || document.documentElement;
  }

  function getHandleFromCell(cell) {
    // best: visible "@handle" text
    for (const sp of cell.querySelectorAll("span")) {
      const t = (sp.textContent || "").trim();
      if (t.startsWith("@")) {
        const h = t.slice(1).trim();
        if (/^[A-Za-z0-9_]{1,15}$/.test(h)) return h.toLowerCase();
      }
    }
    // fallback: profile link like "/handle"
    for (const a of cell.querySelectorAll('a[href^="/"]')) {
      let href = a.getAttribute("href");
      if (!href) continue;
      href = href.split("?")[0].split("#")[0].replace(/\/+$/, "");
      if (/^\/[A-Za-z0-9_]{1,15}$/.test(href)) return href.slice(1).toLowerCase();
    }
    return null;
  }

  function isVerified(cell) {
    // common markers (X changes these a lot)
    return Boolean(
      cell.querySelector('[data-testid="icon-verified"]') ||
      cell.querySelector('[data-testid*="verified"]') ||
      cell.querySelector('svg[aria-label*="Verified"]') ||
      cell.querySelector('[aria-label*="Verified"]')
    );
  }

  const scroller = pickScroller();
  if (!scroller) {
    console.log("❌ Couldn’t find the follower list scroller. Make sure you’re on the Followers list.");
    return;
  }

  console.log("✅ Using scroller:", scroller);

  let unchanged = 0;
  let prevAll = 0;
  let prevVerified = 0;

  const timer = setInterval(() => {
    const cells = document.querySelectorAll('[data-testid="UserCell"]');

    let addedAll = 0;
    let addedVerified = 0;

    cells.forEach(cell => {
      const handle = getHandleFromCell(cell);
      if (!handle) return;

      const beforeAll = seenAll.size;
      seenAll.add(handle);
      if (seenAll.size > beforeAll) addedAll++;

      if (isVerified(cell)) {
        const beforeV = seenVerified.size;
        seenVerified.add(handle);
        if (seenVerified.size > beforeV) addedVerified++;
      }
    });

    // scroll the *container*, not the window
    const beforeTop = scroller.scrollTop;
    scroller.scrollTop = scroller.scrollTop + Math.floor(scroller.clientHeight * 0.9);

    const atBottom = scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 5;
    const moved = scroller.scrollTop !== beforeTop;

    const allCount = seenAll.size;
    const verifiedCount = seenVerified.size;

    console.log(
      `RowsInDOM:${cells.length} | +All:${addedAll} (Total ${allCount}) | +Verified:${addedVerified} (Total ${verifiedCount}) | moved:${moved} | atBottom:${atBottom}`
    );

    const changed = (allCount !== prevAll) || (verifiedCount !== prevVerified);
    if (changed) {
      prevAll = allCount;
      prevVerified = verifiedCount;
      unchanged = 0;
    } else {
      unchanged++;
    }

    // stop when we're at bottom AND nothing new for a while
    if (atBottom && unchanged >= 8) {
      clearInterval(timer);
      console.log("✅ Done.");
      console.log(`Total unique followers found: ${allCount}`);
      console.log(`✅ Total unique VERIFIED followers found: ${verifiedCount}`);
      console.log("Verified handles:", Array.from(seenVerified));
    }
  }, 1200);
})();
