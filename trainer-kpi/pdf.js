// MTG資料をPDFにする：画面の「MTG資料」を配布用に整えて（入力欄→文字、操作部品は外す）、印刷→PDF保存
(function () {
  'use strict';
  function $(id) { return document.getElementById(id); }
  function selText(id) { var s = $(id); return s && s.selectedIndex >= 0 ? s.options[s.selectedIndex].text : ''; }
  function yen(n) { return '¥' + Math.round(n).toLocaleString('ja-JP'); }
  function pct(a, g) { return g ? Math.round(a / g * 1000) / 10 : null; }
  function rate(a, g) { var r = pct(a, g); if (r == null) return '<td class="sr sd">—</td>'; return '<td class="sr ' + (r >= 100 ? 'ok' : r >= 80 ? 'warn' : 'bad') + '"><b>' + r.toFixed(1) + '%</b></td>'; }
  // 1ページ目：全員の達成状況を1枚に（入金・セッション・入会・カウンセリング）＋要点
  function summaryPage() {
    var L = window.MTGSummary || []; if (!L.length) return '';
    var rows = L.slice();
    if (L.length > 1) {
      var t = { name: '店舗合計', total: true, nConfirmed: L.some(function (x) { return x.nConfirmed; }) };
      ['pay', 'payLand', 'payGoal', 'done', 'pend', 'land', 'sessGoal', 'nAct', 'nGoal', 'nAuto', 'cDone', 'cPlan'].forEach(function (k) { t[k] = L.reduce(function (a, x) { return a + (x[k] || 0); }, 0); });
      if (!L.every(function (x) { return x.payGoal; })) t.payGoal = 0;
      if (!L.every(function (x) { return x.sessGoal; })) t.sessGoal = 0;
      if (!L.every(function (x) { return x.nGoal; })) t.nGoal = 0;
      rows.push(t);
    }
    var h = '<div class="sumpage"><h2>■今月の要点</h2><table class="sumt"><thead>' +
      '<tr><th rowspan="2">トレーナー</th><th colspan="4" class="g1">入金売上</th><th colspan="5" class="g2">セッション数</th><th colspan="3" class="g3">入会</th><th colspan="2" class="g4">カウンセリング</th></tr>' +
      '<tr><th class="g1">実数値</th><th class="g1">月末着地</th><th class="g1">目標</th><th class="g1">達成率</th><th class="g2">受講済み</th><th class="g2">受講確認待ち</th><th class="g2">月末着地</th><th class="g2">目標</th><th class="g2">達成率</th><th class="g3">実数値</th><th class="g3">目標</th><th class="g3">達成率</th><th class="g4">対応</th><th class="g4">予定</th></tr></thead><tbody>' +
      rows.map(function (x) {
        return '<tr' + (x.total ? ' class="tot"' : '') + '><th>' + x.name + '</th>' +
          '<td>' + yen(x.pay) + '</td><td>' + yen(x.payLand) + '</td><td>' + (x.payGoal ? yen(x.payGoal) : '—') + '</td>' + rate(x.payLand, x.payGoal) +
          '<td><b>' + (x.done - x.pend) + '</b></td><td>' + (x.pend || 0) + '</td><td>' + x.land + '</td><td>' + (x.sessGoal || '—') + '</td>' + rate(x.land, x.sessGoal) +
          (x.nConfirmed ? '<td>' + x.nAct + '</td>' : '<td><span class="needchk">要確認</span><small>自動判定 ' + x.nAuto + '件</small></td>') + '<td>' + (x.nGoal || '—') + '</td>' + (x.nConfirmed ? rate(x.nAct, x.nGoal) : '<td class="sr sd">—</td>') +
          '<td>' + x.cDone + '</td><td>' + x.cPlan + '</td></tr>';
      }).join('') + '</tbody></table>';
    // 要点（自動）：目標に届いていないもの・確認が必要なもの
    var pts = [];
    L.forEach(function (x) {
      if (x.sessGoal && x.land < x.sessGoal) pts.push(x.name + '：セッションは目標まであと <b>' + (x.sessGoal - x.land) + '本</b>（着地 ' + x.land + '／目標 ' + x.sessGoal + '）');
      if (x.payGoal && x.payLand < x.payGoal) pts.push(x.name + '：入金は目標まであと <b>' + yen(x.payGoal - x.payLand) + '</b>');
      if (x.nGoal && x.nConfirmed && x.nAct < x.nGoal) pts.push(x.name + '：入会は目標まであと <b>' + (x.nGoal - x.nAct) + '組</b>');
      if (!x.nConfirmed) pts.push(x.name + '：入会の実数値が未入力（要確認）');
      if (x.pend) pts.push(x.name + '：受講確認待ちのセッション ' + x.pend + '本（Gym\'sでステータスの確認）');
    });
    var ok = L.filter(function (x) { return (x.sessGoal && x.land >= x.sessGoal) || (x.payGoal && x.payLand >= x.payGoal); }).map(function (x) { return x.name; });
    h += '<div class="pts"><h3>要点</h3><ul>' + (pts.length ? pts.map(function (t) { return '<li>' + t + '</li>'; }).join('') : '<li>目標が未入力、または全員が目標に届く見込みです。</li>') +
      (ok.length ? '<li class="good">目標達成の見込み：' + ok.join('、') + '</li>' : '') + '</ul><p class="sub">達成率＝月末着地÷目標（入会は実数値÷目標）。緑100%以上・黄80%以上・赤80%未満。店舗合計の目標・達成率は、全員の目標が入っているときだけ出します。</p></div></div>';
    return h;
  }
  function build() {
    var src = $('mtg'); if (!src) return null;
    var doc = document.createElement('div'); doc.id = 'printdoc';
    var d = new Date(), m = selText('month');
    doc.innerHTML = '<div class="pdhead"><h1>MTG資料　' + m + '</h1><p>' + (d.getMonth() + 1) + '/' + d.getDate() + '時点　｜　表示：' + selText('mstaff') + '　｜　週：' + selText('mweek') + '</p></div>';
    doc.insertAdjacentHTML('beforeend', summaryPage());
    var body = src.cloneNode(true); body.removeAttribute('id');
    // 入力欄は文字にする（元の画面の値を使う）
    var origIn = src.querySelectorAll('input, textarea, select'), cloneIn = body.querySelectorAll('input, textarea, select');
    cloneIn.forEach(function (el, i) {
      var o = origIn[i], v = '';
      if (el.tagName === 'SELECT') v = o.selectedIndex >= 0 ? o.options[o.selectedIndex].text : '';
      else if (el.type === 'checkbox') v = o.checked ? '✓' : '';
      else v = o.value !== '' ? o.value : (o.placeholder && /^\d+$/.test(o.placeholder) ? o.placeholder : '');
      var span = document.createElement(el.tagName === 'TEXTAREA' ? 'div' : 'span');
      span.className = el.tagName === 'TEXTAREA' ? 'pmemo' : 'pval';
      if (el.tagName === 'INPUT' && el.type === 'number' && v !== '') v = Number(v).toLocaleString('ja-JP');
      span.textContent = v;
      el.replaceWith(span);
    });
    // 操作のための部品は外す（入力欄を文字にしたあとで外す：順番がずれないように）
    body.querySelectorAll('.pdfbar, .cform, .payissue, .chpick, button, .ngref').forEach(function (x) { x.remove(); });
    body.querySelectorAll('details').forEach(function (x) { x.open = true; });
    // 中身のない「備考」の列はそのまま（枠だけ）。トレーナーごとのブロックはページの途中で切らない
    doc.appendChild(body);
    return doc;
  }
  function makePDF() {
    var old = $('printdoc'); if (old) old.remove();
    var doc = build(); if (!doc) return;
    document.body.appendChild(doc);
    document.body.classList.add('printing-mtg');
    var t = document.title; document.title = 'MTG資料_' + selText('month').replace(/\s/g, '');
    setTimeout(function () { window.print(); }, 300); // 英語表示のときは翻訳が終わってから
    function done() { document.body.classList.remove('printing-mtg'); var x = $('printdoc'); if (x) x.remove(); document.title = t; window.removeEventListener('afterprint', done); }
    window.addEventListener('afterprint', done);
  }
  document.addEventListener('click', function (e) { if (e.target && e.target.id === 'mtgpdf') makePDF(); });
  window.MTGPDF = { build: build };
})();
