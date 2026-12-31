/* Resume request form. The resume is sent by hand, so this only posts the address to a form service. */
(function () {
  var form = document.getElementById('reqform'); if (!form) return;
  var status = form.querySelector('[role=status]'), send = form.querySelector('button');
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (form._gotcha.value) return; // bots fill hidden fields
    send.disabled = true; status.textContent = 'Sending...';
    fetch('https://formspree.io/f/mjywnyge', { method: 'POST', headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify({ email: form.email.value, message: form.message.value, _subject: 'Resume request' }) })
      .then(function (r) { if (!r.ok) throw new Error(r.status); form.reset(); status.textContent = 'Thank you. The resume will arrive by email.'; })
      .catch(function () { status.textContent = 'That did not send. Please try again later.'; })
      .then(function () { send.disabled = false; });
  });
})();
