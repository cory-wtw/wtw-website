// Live impact numbers from the Roster (WTW's case system), proxied through
// Netlify at /api/impact (see netlify.toml). Totals only — no names.
//
// Markup:
//   <span data-impact="lifetimeBenefits" data-format="usd-compact">$58K</span>
//     → text replaced with the live value. Whatever is written in the markup
//       stays as the fallback if the feed can't be reached.
//   data-impact-min="1" on any element → hidden when that number is below it,
//     so a brand-new stat never shows "$0".
//   [data-impact-ready] blocks start hidden and appear once live numbers load.
//     Give it a key (data-impact-ready="recent") to wait for that part too.
//   Keys can reach into the feed: data-impact="recent.programPct".
//   data-impact-range="recent" → "May 2026 – Nov 2026" from that block's from/to.
//   data-impact-bar="recent.programPct" → sets the element's width to that %.
//     Add data-impact-bar-max="10000" when the number is dollars toward a goal,
//     not a percent: the width becomes value / max.
//     Add data-impact-bar-max-key="monthlyGoal" to read that max from the feed;
//     the written max stays as the fallback.
//   data-impact-floor="1" → keeps the written fallback when the number is
//     below it, for a number that would make no sense as "$0" mid-sentence.
//   data-impact-times="12" → multiplies the number before showing it, e.g. a
//     monthly benefit total shown as a yearly one.
//   Derived key: "wins" = claimsWon + otherWins.
//   data-format="dec1" → one decimal, e.g. 91.7 (the markup adds the % sign).
//   data-format="cents" → whole cents, rounded down so we never round up to
//     a goal we haven't hit, e.g. 93.4 → 93¢.
//   data-impact-grid="recent.programPct" → fills the element with 100 squares,
//     one per cent of each dollar. Squares up to the value get .on; add
//     data-impact-grid-goal="95" and squares between the value and the goal
//     get .goal. Elements with data-impact-grid-togo hide once the goal is met.
//   data-impact-split="recent" data-part="program|other" → that block's
//     spending in dollars to programs, or to everything else.
(function () {
  var nodes = document.querySelectorAll('[data-impact]');
  var ready = document.querySelectorAll('[data-impact-ready]');
  if (!nodes.length && !ready.length) return;

  var usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
  var usdCompact = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', notation: 'compact', maximumFractionDigits: 1 });
  var num = new Intl.NumberFormat('en-US');

  function format(value, kind) {
    if (kind === 'usd') return usd.format(value);
    if (kind === 'usd-compact') return usdCompact.format(value);
    if (kind === 'pct') return Math.round(value) + '%';
    if (kind === 'dec1') return value.toFixed(1);
    if (kind === 'cents') return Math.floor(value) + '¢';
    return num.format(value);
  }

  function get(data, path) {
    return path.split('.').reduce(function (o, k) { return o == null ? undefined : o[k]; }, data);
  }
  var month = new Intl.DateTimeFormat('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' });
  function range(block) {
    if (!block || !block.from || !block.to) return null;
    return month.format(new Date(block.from + 'T00:00:00Z')) + ' – ' + month.format(new Date(block.to + 'T00:00:00Z'));
  }

  fetch('/api/impact', { headers: { Accept: 'application/json' } })
    .then(function (res) { if (!res.ok) throw new Error(res.status); return res.json(); })
    .then(function (data) {
      if (typeof data.claimsWon === 'number' && typeof data.otherWins === 'number') data.wins = data.claimsWon + data.otherWins;
      nodes.forEach(function (el) {
        var value = get(data, el.getAttribute('data-impact'));
        var min = el.getAttribute('data-impact-min');
        var box = el.closest('[data-impact-box]') || el;
        if (typeof value !== 'number') { if (min !== null) box.hidden = true; return; }
        if (min !== null && value < Number(min)) { box.hidden = true; return; }
        var floor = el.getAttribute('data-impact-floor');
        if (floor !== null && value < Number(floor)) return;
        var times = Number(el.getAttribute('data-impact-times')) || 1;
        el.textContent = format(value * times, el.getAttribute('data-format'));
      });
      document.querySelectorAll('[data-impact-range]').forEach(function (el) {
        var text = range(get(data, el.getAttribute('data-impact-range')));
        if (text) el.textContent = text;
      });
      document.querySelectorAll('[data-impact-bar]').forEach(function (el) {
        var pct = get(data, el.getAttribute('data-impact-bar'));
        if (typeof pct !== 'number') return;
        var max = Number(el.getAttribute('data-impact-bar-max'));
        var liveMax = get(data, el.getAttribute('data-impact-bar-max-key') || '');
        if (typeof liveMax === 'number' && liveMax > 0) max = liveMax;
        var bar = el.closest('[role="progressbar"]');
        if (max > 0) {
          if (bar) {
            bar.setAttribute('aria-valuenow', pct);
            bar.setAttribute('aria-valuemax', max);
            bar.setAttribute('aria-valuetext', usd.format(pct) + ' of ' + usd.format(max) + ' a month');
          }
          pct = (pct / max) * 100;
        }
        el.style.width = Math.max(0, Math.min(100, pct)) + '%';
      });
      document.querySelectorAll('[data-impact-grid]').forEach(function (el) {
        var pct = get(data, el.getAttribute('data-impact-grid'));
        if (typeof pct !== 'number') return;
        var on = Math.floor(Math.max(0, Math.min(100, pct)));
        var goal = Number(el.getAttribute('data-impact-grid-goal')) || 0;
        el.textContent = '';
        for (var i = 0; i < 100; i++) {
          var cell = document.createElement('span');
          cell.className = i < on ? 'on' : i < goal ? 'goal' : '';
          el.appendChild(cell);
        }
        document.querySelectorAll('[data-impact-grid-togo]').forEach(function (t) { t.hidden = on >= goal; });
        el.setAttribute('aria-label', on + ' of every 100 cents went to finding and helping veterans. Our goal is ' + goal + '.');
      });
      document.querySelectorAll('[data-impact-split]').forEach(function (el) {
        var block = get(data, el.getAttribute('data-impact-split'));
        if (!block || typeof block.spent !== 'number' || typeof block.programPct !== 'number') {
          var box = el.closest('[data-impact-box]');
          if (box) box.hidden = true;
          return;
        }
        var program = Math.round(block.spent * block.programPct / 100);
        el.textContent = usd.format(el.getAttribute('data-part') === 'other' ? block.spent - program : program);
      });
      var shown = false;
      ready.forEach(function (el) {
        var need = el.getAttribute('data-impact-ready');
        if (need && get(data, need) == null) return;
        el.hidden = false;
        if (el.hasAttribute('data-impact-hero')) shown = true;
      });
      if (shown) {
        document.querySelectorAll('[data-impact-fallback]').forEach(function (el) { el.hidden = true; });
      }
    })
    .catch(function () { /* keep the written fallbacks */ });
})();
