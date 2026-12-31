/* The Projects menu is a native <details>, so it opens by click, touch, Enter and Space without this file.
   This only closes it again: on Escape, on a choice, and when focus or a click goes elsewhere. */
document.querySelectorAll('.sitenav details').forEach(function (d) {
  var s = d.querySelector('summary');
  d.addEventListener('keydown', function (e) { if (e.key === 'Escape' && d.open) { d.open = false; s.focus(); } });
  d.addEventListener('click', function (e) { if (e.target.closest('a')) d.open = false; });
  d.addEventListener('focusout', function (e) { if (e.relatedTarget && !d.contains(e.relatedTarget)) d.open = false; });
  document.addEventListener('pointerdown', function (e) { if (!d.contains(e.target)) d.open = false; });
});
