(function () {
  var SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbw35FKy968jHclI4fGAKfxZtcMgvyLfz6I-FZBcknXAySml0zT74fChsDoUfCFwgH0ZsA/exec';
  var LINE = 'https://page.line.me/eei8717i';
  var TYPE_LABEL = { member: 'NID Run Club 學員', vendor: 'NID 好夥伴合作廠商', coach: 'NID 教練團' };
  var st = { type: 'member', klass: '', guest: 'no', guests: 1, diet: '', vegGuests: 0 };
  var $ = function (id) { return document.getElementById(id); };
  var ref = '';
  try { ref = (new URLSearchParams(location.search).get('ref') || '').trim().toUpperCase(); } catch (e) {}
  if (!/^NID[A-Z0-9]{5}$/.test(ref)) ref = '';

  function show(el, on) { if (on) el.removeAttribute('hidden'); else el.setAttribute('hidden', ''); }
  function fmt(n) { return n.toLocaleString('en-US'); }
  function calc() {
    var g = st.guest === 'yes' ? st.guests : 0;
    var base = st.type === 'member' ? 490 : 0;
    var parts = [];
    if (base) parts.push('學員 490');
    if (g) parts.push('攜伴 690 × ' + g);
    return { g: g, total: base + 690 * g, text: parts.join(' ＋ ') };
  }
  function render() {
    document.querySelectorAll('.chips').forEach(function (grp) {
      var key = grp.getAttribute('data-group');
      grp.querySelectorAll('.chip').forEach(function (b) {
        b.setAttribute('aria-checked', String(st[key] === b.getAttribute('data-v')));
      });
    });
    show($('grpClass'), st.type === 'member');
    show($('grpVendor'), st.type === 'vendor');
    $('nameLabel').textContent = st.type === 'vendor' ? '出席人姓名' : '姓名';
    show($('guestRow'), st.guest === 'yes');
    show($('vegRow'), st.guest === 'yes');
    $('guestsVal').textContent = st.guests;
    $('vegVal').textContent = st.vegGuests;
    var c = calc();
    show($('payBar'), c.total > 0);
    show($('freeNote'), c.total === 0);
    $('breakdown').textContent = c.text;
    $('total').textContent = fmt(c.total);
  }
  function err(msg) { var e = $('err'); e.textContent = msg; show(e, !!msg); }
  function copy(text, msg) {
    var done = function (ok) {
      document.querySelectorAll('.copyMsg').forEach(function (m) { m.textContent = ok ? msg : '無法自動複製，請長按文字自行複製'; });
    };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(function () { done(true); }, function () { done(false); });
    else done(false);
  }

  document.querySelectorAll('.chips').forEach(function (grp) {
    var key = grp.getAttribute('data-group');
    grp.addEventListener('click', function (e) {
      var b = e.target.closest('.chip'); if (!b) return;
      st[key] = b.getAttribute('data-v'); err(''); render();
    });
  });
  document.querySelectorAll('[data-step]').forEach(function (b) {
    b.addEventListener('click', function () {
      var p = b.getAttribute('data-step').split(':'), k = p[0], d = Number(p[1]);
      if (k === 'guests') { st.guests = Math.max(1, Math.min(10, st.guests + d)); st.vegGuests = Math.min(st.vegGuests, st.guests); }
      else st.vegGuests = Math.max(0, Math.min(st.guests, st.vegGuests + d));
      render();
    });
  });
  document.querySelectorAll('[data-copy]').forEach(function (b) {
    b.addEventListener('click', function () { copy(b.getAttribute('data-copy'), b.getAttribute('data-msg')); });
  });
  ['vendor', 'name', 'phone', 'email'].forEach(function (id) { $(id).addEventListener('input', function () { err(''); }); });

  // 揪人橫幅
  if (ref) {
    fetch(SCRIPT_URL + '?action=name&code=' + encodeURIComponent(ref)).then(function (r) { return r.json(); }).then(function (d) {
      if (d && d.name) {
        document.querySelectorAll('.refName').forEach(function (s) { s.textContent = d.name; });
        show($('refBanner'), true);
      }
    }).catch(function () {});
  }

  function val(id) { return $(id).value.trim(); }
  function validate() {
    if (st.type === 'member' && !st.klass) return '請選擇你的班級';
    if (st.type === 'vendor' && !val('vendor')) return '請填寫廠商名稱';
    if (!val('name')) return st.type === 'vendor' ? '請填寫出席人姓名' : '請填寫姓名';
    if (!/^[0-9+\-\s()]{8,20}$/.test(val('phone'))) return '請填寫正確的手機號碼';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val('email'))) return '請填寫正確的 Email';
    if (!st.diet) return '請選擇飲食需求';
    return '';
  }

  $('submitBtn').addEventListener('click', function () {
    var m = validate(); if (m) { err(m); return; }
    var c = calc();
    var data = { type: st.type, klass: st.klass, vendor: val('vendor'), name: val('name'), phone: val('phone'), email: val('email'),
      guests: c.g, diet: st.diet, vegGuests: c.g ? st.vegGuests : 0, note: val('note'), ref: ref };
    var btn = $('submitBtn'); btn.disabled = true; btn.textContent = '送出中…'; err('');
    fetch(SCRIPT_URL, { method: 'POST', body: JSON.stringify(data) }).then(function (r) { return r.json(); }).then(function (res) {
      if (!res || !res.ok) throw new Error((res && res.error) || '送出失敗');
      done(data, c, res);
    }).catch(function (e) {
      err((e && e.message && e.message !== 'Failed to fetch' ? e.message : '送出失敗') + '，請稍後再試，或私訊 NID 官方帳號。');
      btn.disabled = false; btn.textContent = '送出報名';
    });
  });

  function done(d, c, res) {
    var pay = c.total > 0;
    var dietText = (d.diet === 'veg' ? '素食' : '葷食') + (c.g ? '；攜伴吃素 ' + d.vegGuests + ' 位' : '');
    var lines = [pay ? '【NID 尾牙匯款回報】' : '【NID 尾牙報名】', '報名編號：' + res.code, '身分：' + TYPE_LABEL[d.type]];
    if (d.type === 'member') lines.push('班級：' + d.klass);
    if (d.type === 'vendor') lines.push('廠商名稱：' + d.vendor);
    lines.push((d.type === 'vendor' ? '出席人：' : '姓名：') + d.name, '手機：' + d.phone, 'Email：' + d.email,
      '攜伴：' + (c.g ? c.g + ' 位' : '無'), '飲食：' + dietText);
    if (d.note) lines.push('備註：' + d.note);
    lines.push(pay ? '匯款金額：NT$' + fmt(c.total) : '費用：免費');
    if (pay) lines.push('匯款帳號後五碼：');
    var summary = lines.join('\n');

    $('sentTitle').textContent = pay ? '報名送出！接著完成匯款' : '報名完成！';
    $('sentSub').textContent = pay ? '照下面兩步完成，名額才算保留。確認匯款後會寄確認信到你的 Email。' : '12/27 見！報名資料已寄到你的 Email。';
    show($('mailBox'), !pay);
    show($('copyBox'), pay);
    show($('payBox'), pay);
    $('breakdown2').textContent = c.text; $('total2').textContent = fmt(c.total);
    $('copyStep').textContent = pay ? 'STEP 3　回報匯款' : '有問題歡迎私訊我們';
    $('copyHint').textContent = pay ? '按「一鍵複製」，貼到 LINE 私訊 NID 官方帳號，在最後一行填上你的匯款帳號後五碼再送出。' : '這是你的報名資料，需要修改請私訊 NID 官方帳號。';
    $('summary').textContent = summary;
    $('copySummary').onclick = function () { copy(summary, pay ? '已複製！貼到 LINE，最後一行補上後五碼' : '已複製報名資料'); };
    var isMember = d.type === 'member';
    show($('refBox'), isMember);
    if (isMember) {
      var link = location.origin + location.pathname + '?ref=' + res.code;
      $('refLink').textContent = link;
      $('copyRef').onclick = function () { copy(link, '已複製揪人連結'); };
      $('lineShare').href = 'https://line.me/R/share?text=' + encodeURIComponent('12/27 NID 高雄尾牙，一起來！從我的連結報名：' + link);
      $('recordLink').href = SCRIPT_URL + '?code=' + encodeURIComponent(res.code);
    }
    $('dressTitle').textContent = d.type === 'coach' ? '教練穿著提醒' : '穿著小提醒';
    $('dress').textContent = d.type === 'coach' ? '當天請穿襯衫出席，大合照要帥一點！' : '這天換下跑衣，穿得帥帥、美美的來吧！教練們都會穿襯衫出席，一起拍一張好看的大合照。';
    show($('step1'), false); show($('step2'), true);
    $('form').scrollIntoView({ block: 'start' });
  }

  // 商品圖放大
  var zoom = $('zoom');
  $('merchBtn').addEventListener('click', function () { show(zoom, true); });
  $('zoomClose').addEventListener('click', function () { show(zoom, false); });
  zoom.addEventListener('click', function (e) { if (e.target === zoom) show(zoom, false); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') show(zoom, false); });

  render();
})();
