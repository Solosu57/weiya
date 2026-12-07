(function () {
  var SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbw35FKy968jHclI4fGAKfxZtcMgvyLfz6I-FZBcknXAySml0zT74fChsDoUfCFwgH0ZsA/exec';
  var LINE = 'https://page.line.me/eei8717i';
  var TYPE_LABEL = { member: 'NID Run Club 學員', vendor: 'NID 好夥伴合作廠商', coach: 'NID 教練團' };
  var st = { type: 'member', season: '', klass: '', guest: 'no', guests: 1, diet: '', vegGuests: 0 };
  var $ = function (id) { return document.getElementById(id); };
  var ref = '';
  try { ref = (new URLSearchParams(location.search).get('ref') || '').trim().toUpperCase(); } catch (e) {}
  if (!/^NID[A-Z0-9]{5}$/.test(ref)) ref = '';

  function show(el, on) { if (on) el.removeAttribute('hidden'); else el.setAttribute('hidden', ''); }
  function fmt(n) { return n.toLocaleString('en-US'); }
  function calc() {
    var g = st.guest === 'yes' ? st.guests : 0;
    var off = st.season === 'off';
    var base = st.type === 'member' ? (off ? 690 : 490) : 0;
    var parts = [];
    if (base) parts.push((off ? '非當季學員 ' : '當季學員 ') + base);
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
    show($('grpSeason'), st.type === 'member');
    show($('grpClass'), st.type === 'member' && st.season === 'cur');
    show($('grpVendor'), st.type === 'vendor');
    $('nameLabel').textContent = st.type === 'vendor' ? '出席人姓名' : '姓名';
    show($('guestRow'), st.guest === 'yes');
    show($('vegRow'), st.guest === 'yes');
    $('guestsVal').textContent = st.guests;
    $('vegVal').textContent = st.vegGuests;
    var c = calc();
    show($('payBar'), c.total > 0);
    show($('payForm'), c.total > 0);
    show($('freeNote'), c.total === 0);
    $('breakdown').textContent = c.text;
    $('total').textContent = fmt(c.total);
  }
  function err(msg) { var e = $('err'); e.textContent = msg; show(e, !!msg); }
  // 複製：先用新版剪貼簿，不行就用舊方法（http、LINE 內建瀏覽器也能用），再不行就把文字選起來讓人長按
  function legacyCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text; ta.setAttribute('readonly', '');
    ta.style.cssText = 'position:fixed;top:0;left:0;width:1px;height:1px;opacity:0;font-size:16px';
    document.body.appendChild(ta);
    var ok = false;
    try {
      ta.focus(); ta.select(); ta.setSelectionRange(0, text.length);
      ok = document.execCommand('copy');
    } catch (e) { ok = false; }
    document.body.removeChild(ta);
    return ok;
  }
  function selectEl(el) {
    try { var r = document.createRange(); r.selectNodeContents(el); var s = window.getSelection(); s.removeAllRanges(); s.addRange(r); } catch (e) {}
  }
  function copy(text, msg, btn, fallbackEl) {
    var done = function (ok) {
      document.querySelectorAll('.copyMsg').forEach(function (m) { m.textContent = ''; });
      var box = btn ? btn.closest('#payForm, #payBox, #copyBox, #refBox, #recordView') : null;
      var status = box ? box.querySelector('.copyMsg') : null;
      if (status) status.textContent = ok ? msg : '請長按反白的文字，選「拷貝」';
      if (btn) {
        if (!btn.dataset.label) btn.dataset.label = btn.textContent;
        btn.textContent = ok ? '已複製！' : '請手動複製';
        clearTimeout(btn._t); btn._t = setTimeout(function () { btn.textContent = btn.dataset.label; }, 2000);
      }
      if (!ok && fallbackEl) selectEl(fallbackEl);
    };
    if (navigator.clipboard && navigator.clipboard.writeText && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(function () { done(true); }, function () { done(legacyCopy(text)); });
    } else {
      done(legacyCopy(text));
    }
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
    b.addEventListener('click', function () { copy(b.getAttribute('data-copy'), b.getAttribute('data-msg'), b, null); });
  });
  $('formLast5').addEventListener('input', function () { var e = $('formLast5'); e.value = e.value.replace(/\D/g, '').slice(0, 5); });
  ['vendor', 'name', 'phone', 'email', 'formLast5'].forEach(function (id) { $(id).addEventListener('input', function () { err(''); }); });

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
    if (st.type === 'member' && !st.season) return '請選擇你是當季還是非當季學員';
    if (st.type === 'member' && st.season === 'cur' && !st.klass) return '請選擇你的班級';
    if (st.type === 'vendor' && !val('vendor')) return '請填寫廠商名稱';
    if (!val('name')) return st.type === 'vendor' ? '請填寫出席人姓名' : '請填寫姓名';
    if (!/^[0-9+\-\s()]{8,20}$/.test(val('phone'))) return '請填寫正確的手機號碼';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val('email'))) return '請填寫正確的 Email';
    if (!st.diet) return '請選擇飲食需求';
    if (calc().total > 0 && !/^\d{5}$/.test(val('formLast5'))) return '請先匯款，並填寫匯款帳號後 5 碼（5 位數字）';
    return '';
  }

  $('submitBtn').addEventListener('click', function () {
    var m = validate(); if (m) { err(m); return; }
    var c = calc();
    var data = { type: st.type, season: st.type === 'member' ? st.season : '', klass: st.type === 'member' && st.season === 'cur' ? st.klass : '', vendor: val('vendor'), name: val('name'), phone: val('phone'), email: val('email'),
      guests: c.g, diet: st.diet, vegGuests: c.g ? st.vegGuests : 0, note: val('note'), ref: ref, last5: c.total > 0 ? val('formLast5') : '' };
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
    var lines = ['【NID 尾牙報名】', '報名編號：' + res.code, '身分：' + TYPE_LABEL[d.type] + (d.type === 'member' ? (d.season === 'off' ? '（非當季）' : '（當季）') : '')];
    if (d.type === 'member' && d.season === 'cur') lines.push('班級：' + d.klass);
    if (d.type === 'vendor') lines.push('廠商名稱：' + d.vendor);
    lines.push((d.type === 'vendor' ? '出席人：' : '姓名：') + d.name, '手機：' + d.phone, 'Email：' + d.email,
      '攜伴：' + (c.g ? c.g + ' 位' : '無'), '飲食：' + dietText);
    if (d.note) lines.push('備註：' + d.note);
    lines.push(pay ? '匯款金額：NT$' + fmt(c.total) : '費用：免費');
    if (pay) lines.push('匯款帳號後五碼：' + d.last5);
    var summary = lines.join('\n');

    $('sentTitle').textContent = pay ? '報名送出！' : '報名完成！';
    $('sentSub').textContent = pay ? '報名和匯款資料都收到了！我們對完帳會寄確認信到你的 Email，名額才算保留。' : '12/27 見！報名資料已寄到你的 Email。';
    show($('mailBox'), !pay);
    show($('copyBox'), pay);
    show($('payBox'), false);
    show($('reportBox'), false);
    $('breakdown2').textContent = c.text; $('total2').textContent = fmt(c.total);
    $('copyStep').textContent = '你的報名資料';
    $('copyHint').textContent = '需要修改資料或有任何問題，可以複製下面的內容私訊 NID 官方帳號。';
    $('summary').textContent = summary;
    $('copySummary').onclick = function () { copy(summary, '已複製報名資料', $('copySummary'), $('summary')); };
    var isMember = d.type === 'member';
    show($('refBox'), isMember);
    if (isMember) {
      var link = location.origin + location.pathname + '?ref=' + res.code;
      $('refLink').textContent = link;
      $('copyRef').onclick = function () { copy(link, '已複製揪人連結，貼給朋友吧！', $('copyRef'), $('refLink')); };
      $('lineShare').href = 'https://line.me/R/share?text=' + encodeURIComponent('12/27 NID 高雄尾牙，一起來！從我的連結報名：' + link);
      $('recordLink').href = location.origin + location.pathname + '?record=' + encodeURIComponent(res.code);
    }
    $('dressTitle').textContent = d.type === 'coach' ? '教練穿著提醒' : '穿著小提醒';
    $('dress').textContent = d.type === 'coach' ? '當天請穿襯衫出席，大合照要帥一點！' : '這天換下跑衣，穿得帥帥、美美的來吧！教練們都會穿襯衫出席，一起拍一張好看的大合照。';
    show($('step1'), false); show($('step2'), true);
    $('form').scrollIntoView({ block: 'start' });
    setTimeout(loadSeats, 800);
  }


  // 名額看板（含攜伴，上限 60）
  var SEAT_MAX = 60, seatShown = 0, seatFull = false;
  (function () { var h = ''; for (var i = 0; i < SEAT_MAX; i++) h += '<i></i>'; $('seatDots').innerHTML = h; })();
  function renderSeats(n) {
    n = Math.max(0, Math.min(SEAT_MAX, Number(n) || 0));
    var left = SEAT_MAX - n, num = $('seatNum'), tag = $('seatTag'), dots = $('seatDots').children;
    var from = seatShown, start = null, dur = Math.min(1400, 40 * Math.abs(n - from) + 300);
    function step(t) {
      if (start === null) start = t;
      var k = Math.min(1, (t - start) / dur), v = Math.round(from + (n - from) * (1 - Math.pow(1 - k, 3)));
      num.textContent = v;
      for (var i = 0; i < SEAT_MAX; i++) {
        var on = i < v;
        if (on && !dots[i].classList.contains('on')) dots[i].classList.add('on', 'pop');
        if (!on) dots[i].classList.remove('on', 'pop');
      }
      if (k < 1) requestAnimationFrame(step); else { seatShown = n; num.classList.add('live'); }
    }
    requestAnimationFrame(step);
    setTimeout(function () { if (seatShown !== n) { start = -1e9; step(0); } }, dur + 400);   // 動畫沒跑（背景分頁、部分 App 內瀏覽器）時直接顯示結果
    seatFull = left <= 0;
    show(tag, left <= 20);
    tag.textContent = seatFull ? '已額滿' : '剩 ' + left + ' 位・即將額滿';
    $('seatMsg').textContent = seatFull ? '名額已滿，報名截止。想候補請私訊 NID 官方帳號。' : left <= 20 ? '場地最多只能容納 60 位（含攜伴），額滿就截止，要來的快報名！' : '場地最多只能容納 60 位（含攜伴），額滿就截止報名';
    $('seatGo').textContent = seatFull ? '查看活動資訊 →' : '我要報名 →';
    var btn = $('submitBtn');
    if (seatFull && btn && !btn.disabled) { btn.disabled = true; btn.textContent = '名額已滿'; }
  }
  function loadSeats() {
    fetch(SCRIPT_URL + '?action=count').then(function (r) { return r.json(); }).then(function (o) {
      if (o && typeof o.count === 'number') renderSeats(o.count);
    }).catch(function () { $('seatNum').textContent = '--'; });
  }
  loadSeats();

  // 回報匯款帳號後五碼
  function setupReport(code, done5) {
    var inp = $('last5'), btn = $('last5Btn'), msg = $('last5Msg');
    inp.value = done5 || ''; msg.textContent = done5 ? '已收到你回報的後五碼 ' + done5 + '，填錯的話可以改了再送出一次。' : '';
    btn.disabled = false; btn.textContent = '送出後五碼';
    inp.oninput = function () { inp.value = inp.value.replace(/\D/g, '').slice(0, 5); msg.textContent = ''; };
    btn.onclick = function () {
      var v = inp.value.trim();
      if (!/^\d{5}$/.test(v)) { msg.textContent = '請填 5 位數字，是你「轉出的帳號」最後 5 碼'; inp.focus(); return; }
      btn.disabled = true; btn.textContent = '送出中…'; msg.textContent = '';
      fetch(SCRIPT_URL, { method: 'POST', body: JSON.stringify({ action: 'paid', code: code, last5: v }) }).then(function (r) { return r.json(); }).then(function (res) {
        if (!res || !res.ok) throw new Error((res && res.error) || '送出失敗');
        msg.textContent = res.confirmed ? '你的匯款已經確認過了，確認信已寄到你的 Email。' : '收到了！我們對完帳會寄確認信到你的 Email。';
        btn.textContent = '已送出';
      }).catch(function (e) {
        msg.textContent = (e && e.message && e.message !== 'Failed to fetch' ? e.message : '送出失敗') + '，請再按一次，或私訊 NID 官方帳號。';
        btn.disabled = false; btn.textContent = '送出後五碼';
      });
    };
  }

  // 匯款回報頁（?pay=報名編號，連結在匯款提醒信裡）
  var payCode = '';
  try { payCode = (new URLSearchParams(location.search).get('pay') || '').trim().toUpperCase(); } catch (e) {}
  if (/^NID[A-Z0-9]{5}$/.test(payCode)) {
    show($('step1'), false); show($('step2'), true);
    ['mailBox', 'copyBox', 'refBox', 'payBox', 'reportBox', 'dressBox'].forEach(function (id) { show($(id), false); });
    $('sentTitle').textContent = '讀取中…'; $('sentSub').textContent = '';
    setTimeout(function () { $('form').scrollIntoView({ block: 'start' }); }, 0);
    fetch(SCRIPT_URL + '?action=order&code=' + encodeURIComponent(payCode)).then(function (r) { return r.json(); }).then(function (o) {
      if (!o || !o.ok) { $('sentTitle').textContent = '找不到這筆報名'; $('sentSub').textContent = '請確認連結是否完整，或私訊 NID 官方帳號。'; return; }
      if (o.confirmed) { $('sentTitle').textContent = o.name + '，你的匯款已經確認了！'; $('sentSub').textContent = '確認信已寄到你的 Email，12/27 見！'; return; }
      $('sentTitle').textContent = o.name + '，完成匯款後填上後五碼';
      $('sentSub').textContent = '報名編號 ' + payCode + '。我們對完帳會寄確認信到你的 Email。';
      $('breakdown2').textContent = '報名編號 ' + payCode; $('total2').textContent = fmt(Number(o.total) || 0);
      show($('payBox'), true); show($('reportBox'), true);
      setupReport(payCode, o.last5 || '');
    }).catch(function () { $('sentTitle').textContent = '讀取失敗，請稍後再試'; });
  }

  // 商品圖放大
  var zoom = $('zoom');
  $('merchBtn').addEventListener('click', function () { show(zoom, true); });
  $('zoomClose').addEventListener('click', function () { show(zoom, false); });
  zoom.addEventListener('click', function (e) { if (e.target === zoom) show(zoom, false); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') show(zoom, false); });

  // 揪人紀錄頁（?record=報名編號）
  var rec = '';
  try { rec = (new URLSearchParams(location.search).get('record') || '').trim().toUpperCase(); } catch (e) {}
  if (/^NID[A-Z0-9]{5}$/.test(rec)) {
    show($('recordView'), true);
    document.body.style.overflow = 'hidden';
    fetch(SCRIPT_URL + '?action=record&code=' + encodeURIComponent(rec)).then(function (r) { return r.json(); }).then(function (d) {
      if (!d || !d.ok) { $('recTitle').textContent = '找不到這個揪人紀錄'; show($('recBody'), false); return; }
      $('recTitle').textContent = d.name + ' 的揪人紀錄';
      $('recTotal').textContent = d.total;
      var ul = $('recList'); ul.innerHTML = '';
      if (!d.friends.length) { var li0 = document.createElement('li'); li0.textContent = '還沒有朋友完成報名，快把連結傳出去吧！'; ul.appendChild(li0); }
      d.friends.forEach(function (f) { var li = document.createElement('li'); li.textContent = f.name + (f.guests ? '（＋攜伴 ' + f.guests + ' 位）' : ''); ul.appendChild(li); });
      var link = location.origin + location.pathname + '?ref=' + rec;
      $('recLink').textContent = link;
      $('recCopy').onclick = function () { copy(link, '已複製揪人連結，貼給朋友吧！', $('recCopy'), $('recLink')); };
      $('recShare').href = 'https://line.me/R/share?text=' + encodeURIComponent('12/27 NID 高雄尾牙，一起來！從我的連結報名：' + link);
    }).catch(function () { $('recTitle').textContent = '讀取失敗，請稍後再試'; show($('recBody'), false); });
  }

  render();
})();
