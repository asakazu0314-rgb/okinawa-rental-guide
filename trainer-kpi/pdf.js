// MTG資料をPDFにする：画面の「MTG資料」を配布用に整えて（入力欄→文字、操作部品は外す）、印刷→PDF保存
(function () {
  'use strict';
  function $(id) { return document.getElementById(id); }
  function selText(id) { var s = $(id); return s && s.selectedIndex >= 0 ? s.options[s.selectedIndex].text : ''; }
  function build() {
    var src = $('mtg'); if (!src) return null;
    var doc = document.createElement('div'); doc.id = 'printdoc';
    var d = new Date(), m = selText('month');
    doc.innerHTML = '<div class="pdhead"><h1>MTG資料　' + m + '</h1><p>' + (d.getMonth() + 1) + '/' + d.getDate() + '時点　｜　表示：' + selText('mstaff') + '　｜　週：' + selText('mweek') + '</p></div>';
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
