/* The binary search stepper on /learn/binary-search/ and /es/learn/binary-search/.
 * Plain script, no dependencies. The search itself is the pure `step` function (tested in
 * src/seo/binarySearchPage.test.ts); the rest draws it. Text comes from #demo-text, so both
 * languages share this file. */
(function () {
  "use strict";
  var VALUES = [3, 8, 12, 17, 21, 26, 30, 35, 41, 47, 52, 58, 63, 69, 74];

  /** The state before the first probe: the whole array is in play. */
  function start(values) {
    return { low: 0, high: values.length - 1, mid: -1, probes: 0, done: false, found: -1, outcome: "start", from: null };
  }

  /** One probe: look at the middle of low..high and discard the half that can't hold the target. */
  function step(s, values, target) {
    if (s.done) return s;
    var mid = s.low + Math.floor((s.high - s.low) / 2);
    var probes = s.probes + 1;
    var from = { low: s.low, high: s.high };
    var value = values[mid];
    if (value === target) return { low: s.low, high: s.high, mid: mid, probes: probes, done: true, found: mid, outcome: "found", from: from };
    var less = value < target;
    var low = less ? mid + 1 : s.low;
    var high = less ? s.high : mid - 1;
    return { low: low, high: high, mid: mid, probes: probes, done: low > high, found: -1, outcome: less ? "less" : "greater", from: from };
  }

  /** The most probes binary search makes on n sorted values: the number of bits in n. */
  function maxProbes(n) {
    return n.toString(2).length;
  }

  /** What linear search spends on the same target: its position, or every value if it isn't there. */
  function linearProbes(values, target) {
    var i = values.indexOf(target);
    return i < 0 ? values.length : i + 1;
  }

  var api = { VALUES: VALUES, start: start, step: step, maxProbes: maxProbes, linearProbes: linearProbes };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (typeof document === "undefined") return;

  var root = document.getElementById("demo");
  if (!root) return;
  var text = JSON.parse(document.getElementById("demo-text").textContent);
  var cells = document.getElementById("cells");
  var status = document.getElementById("status");
  var stepButton = document.getElementById("step");
  var runButton = document.getElementById("run");
  var resetButton = document.getElementById("reset");
  var binCount = document.getElementById("bin-count");
  var linCount = document.getElementById("lin-count");
  var chips = Array.prototype.slice.call(root.querySelectorAll("[data-target]"));

  var target = Number(chips[0].getAttribute("data-target"));
  var state = start(VALUES);

  var fill = function (template, values) {
    return template.replace(/\{(\w+)\}/g, function (_, key) {
      return String(values[key]);
    });
  };

  var sentence = function () {
    if (state.outcome === "start") return fill(text.start, { t: target, n: VALUES.length });
    var vars = { t: target, v: VALUES[state.mid], mid: state.mid, low: state.from.low, high: state.from.high, k: state.probes, newLow: state.low, newHigh: state.high };
    if (state.outcome === "found") return fill(text.found, vars);
    var move = state.outcome === "less" ? fill(text.less, vars) : fill(text.greater, vars);
    return move + " " + fill(state.done ? text.absent : text.search, vars);
  };

  var draw = function () {
    cells.textContent = "";
    VALUES.forEach(function (value, i) {
      var li = document.createElement("li");
      var inRange = i >= state.low && i <= state.high && !state.done;
      var kind = state.found === i ? "found" : i === state.mid && !state.done ? "mid" : inRange || state.outcome === "start" ? "in" : "out";
      li.className = "cell cell-" + kind;
      var tags = [];
      if (!state.done && i === state.low && inRange) tags.push(text.low);
      if (!state.done && i === state.high && inRange) tags.push(text.high);
      if (state.found === i) tags.push(text.foundTag);
      var name = document.createElement("span");
      name.className = "cell-value";
      name.textContent = String(value);
      var tag = document.createElement("span");
      tag.className = "cell-tag";
      tag.textContent = tags.join(" · ") || " ";
      li.append(name, tag);
      li.setAttribute("aria-label", fill(text.cell, { i: i, v: value, state: text[kind + "State"] }));
      cells.append(li);
    });
    status.textContent = sentence();
    status.setAttribute("data-outcome", state.done ? (state.found >= 0 ? "found" : "absent") : state.outcome);
    binCount.textContent = String(state.probes);
    linCount.textContent = String(linearProbes(VALUES, target));
    stepButton.disabled = state.done;
    runButton.disabled = state.done;
    chips.forEach(function (chip) {
      chip.setAttribute("aria-pressed", String(Number(chip.getAttribute("data-target")) === target));
    });
  };

  stepButton.addEventListener("click", function () {
    state = step(state, VALUES, target);
    draw();
  });
  runButton.addEventListener("click", function () {
    while (!state.done) state = step(state, VALUES, target);
    draw();
  });
  resetButton.addEventListener("click", function () {
    state = start(VALUES);
    draw();
  });
  chips.forEach(function (chip) {
    chip.addEventListener("click", function () {
      target = Number(chip.getAttribute("data-target"));
      state = start(VALUES);
      draw();
    });
  });
  draw();
})();
