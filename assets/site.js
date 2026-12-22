// The menu on small screens, and the library's search and filters (the list itself is in the page, so it works without this).
(function () {
  var nav = document.getElementById("nav"), btn = nav && nav.querySelector(".menu-btn");
  if (btn) btn.addEventListener("click", function () { var o = nav.classList.toggle("open"); btn.setAttribute("aria-expanded", String(o)); });
  var form = document.getElementById("filters"); if (!form) return;
  form.hidden = false;
  var rows = [].slice.call(document.querySelectorAll("#pieces li")), count = document.getElementById("count"), el = form.elements;
  var q0 = new URLSearchParams(location.search);
  ["q", "topic", "type"].forEach(function (k) { if (q0.get(k)) el[k].value = q0.get(k); });
  function draw() {
    var q = el.q.value.trim().toLowerCase(), t = el.topic.value, k = el.type.value, n = 0;
    rows.forEach(function (r) {
      var on = (!q || r.textContent.toLowerCase().indexOf(q) >= 0) && (!t || (" " + r.dataset.topics + " ").indexOf(" " + t + " ") >= 0) && (!k || r.dataset.type === k);
      r.hidden = !on; if (on) n++;
    });
    count.textContent = n ? n + (n === 1 ? " piece" : " pieces") : "Nothing matches. Try fewer words or another topic.";
    var p = new URLSearchParams(); ["q", "topic", "type"].forEach(function (x) { if (el[x].value) p.set(x, el[x].value); });
    history.replaceState(null, "", location.pathname + (String(p) ? "?" + p : ""));
  }
  form.addEventListener("input", draw); form.addEventListener("submit", function (e) { e.preventDefault(); }); draw();
})();
