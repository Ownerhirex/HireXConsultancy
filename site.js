/* HireX Consultancy: menu, phone action bar and enquiry forms. */
(function () {
  var WHATSAPP = '918200438098';
  var EMAIL = 'sales@hirexconsultant.com';

  /* Form delivery. Leave empty to use FormSubmit. To switch to Web3Forms, get an access key
     for EMAIL at web3forms.com and paste it between the quotes. The key is safe to publish. */
  var WEB3FORMS_KEY = '';

  /* Menu */
  var btn = document.querySelector('.menu-btn');
  var nav = document.getElementById('site-nav');
  function setMenu(open) {
    nav.classList.toggle('is-open', open);
    btn.setAttribute('aria-expanded', String(open));
    btn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  }
  btn.addEventListener('click', function () { setMenu(!nav.classList.contains('is-open')); });
  nav.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && nav.classList.contains('is-open')) { setMenu(false); btn.focus(); }
  });
  document.addEventListener('click', function (e) { if (!e.target.closest('.site-header')) setMenu(false); });

  /* Phone action bar: hidden while the hero or the contact form is on screen */
  var bar = document.querySelector('.action-bar');
  if (bar && 'IntersectionObserver' in window) {
    var seen = new Set();
    var watch = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { seen[e.isIntersecting ? 'add' : 'delete'](e.target); });
      bar.classList.toggle('is-on', seen.size === 0);
    });
    document.querySelectorAll('.hero, #contact').forEach(function (el) { watch.observe(el); });
  }

  /* Counters: run once from 0 to data-count when they come into view.
     The final number is already in the HTML, so it shows even without JavaScript. */
  var counters = document.querySelectorAll('[data-count]');
  if (counters.length && 'IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    var show = function (el, n) { el.firstChild.textContent = n.toLocaleString('en-IN') + el.dataset.suffix; };
    var run = function (el) {
      var end = Number(el.dataset.count), start = null, length = 1800;
      requestAnimationFrame(function tick(now) {
        if (start === null) start = now;
        var t = Math.min((now - start) / length, 1);
        show(el, Math.round(end * (1 - Math.pow(1 - t, 3))));
        if (t < 1) requestAnimationFrame(tick);
      });
    };
    var inView = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { inView.unobserve(e.target); run(e.target); } });
    }, { threshold: 0.6 });
    counters.forEach(function (el) {
      /* Screen readers get the final number once, not every step */
      var moving = document.createElement('span'), fixed = document.createElement('span');
      moving.setAttribute('aria-hidden', 'true');
      fixed.className = 'visually-hidden';
      fixed.textContent = el.textContent;
      el.replaceChildren(moving, fixed);
      show(el, 0);
      inView.observe(el);
    });
  }

  function waLink(text) { return 'https://wa.me/' + WHATSAPP + '?text=' + encodeURIComponent(text); }

  /* Hero form: the role label follows the "I'm hiring / I want a job" switch */
  var quick = document.getElementById('quick');
  if (quick) {
    var setSide = function () {
      var hiring = quick.elements['Enquiry type'].value.indexOf('Employer') === 0;
      document.getElementById('role-label').textContent = hiring ? 'Role to fill' : 'Role you want';
    };
    quick.querySelectorAll('[type=radio]').forEach(function (r) { r.addEventListener('change', setSide); });
    setSide();
  }

  /* Both forms are emailed to EMAIL. With FormSubmit, the address must be activated once:
     send a test enquiry from the live site, then click the link emailed to that inbox. */
  var MESSAGES = {
    Role: 'Enter a role.', Name: 'Enter your name.', Phone: 'Enter a 10-digit phone number.',
    email: 'Enter a full email address.', 'Enquiry type': 'Choose one so we know how to help.',
    Message: 'Tell us about the role in a line or two.'
  };
  function valid(field) {
    var v = field.value.trim();
    if (!v) return false;
    if (field.type === 'tel') return /^[+\d\s()-]+$/.test(v) && v.replace(/\D/g, '').length >= 10;
    if (field.type === 'email') return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
    return true;
  }
  function check(field) {
    var ok = valid(field);
    document.getElementById(field.id + '-error').textContent = ok ? '' : MESSAGES[field.name];
    field.setAttribute('aria-invalid', String(!ok));
    return ok;
  }

  function subjectFor(d) {
    var type = d['Enquiry type'];
    var kind = type.indexOf('Employer') === 0 ? 'Hiring enquiry' : type.indexOf('Candidate') === 0 ? 'Job seeker' : 'General enquiry';
    var about = d.Role ? d.Role + (d.City ? ', ' + d.City : '') : d.Industry;
    return kind + ': ' + d.Name + (about ? ' (' + about + ')' : '');
  }

  document.querySelectorAll('#quick, #enquiry').forEach(function (form) {
    form.noValidate = true;
    var required = Array.prototype.filter.call(form.elements, function (el) { return el.required; });
    var button = form.querySelector('[type=submit]');
    var status = form.querySelector('.status');
    required.forEach(function (el) {
      el.addEventListener('input', function () { if (el.getAttribute('aria-invalid') === 'true') check(el); });
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (button.disabled) return;
      var bad = required.filter(function (el) { return !check(el); });
      if (bad.length) { bad[0].focus(); return; }

      var data = {};
      new FormData(form).forEach(function (v, k) { v = String(v).trim(); if (v) data[k] = v; });
      var text = Object.keys(data).filter(function (k) { return k[0] !== '_'; })
        .map(function (k) { return (k === 'email' ? 'Email' : k) + ': ' + data[k]; }).join('\n');
      data._subject = subjectFor(data);
      if (data.email) data._replyto = data.email;
      data['Received'] = new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short' }) + ' IST';

      status.textContent = '';
      status.classList.remove('failed');
      button.disabled = true;
      button.textContent = 'Sending…';

      var note = function (before, linkText, failed) {
        var link = document.createElement('a');
        link.href = waLink('Hi HireX, I have an enquiry from your website.\n\n' + text);
        link.target = '_blank';
        link.rel = 'noopener';
        link.textContent = linkText;
        status.classList.toggle('failed', failed);
        status.replaceChildren(before + ' ', link, '.');
      };
      var slow = setTimeout(function () {
        note('Still sending. This can take up to a minute. In a hurry?', 'Send it on WhatsApp', false);
      }, 5000);
      var stop = new AbortController();
      var timer = setTimeout(function () { stop.abort(); }, 90000);

      var url = 'https://formsubmit.co/ajax/' + EMAIL, body = data;
      if (WEB3FORMS_KEY) {
        url = 'https://api.web3forms.com/submit';
        body = { access_key: WEB3FORMS_KEY, subject: data._subject, from_name: 'HireX website' };
        if (data.email) body.replyto = data.email;
        if (data._honey) body.botcheck = true;
        Object.keys(data).forEach(function (k) { if (k[0] !== '_') body[k] = data[k]; });
      }

      fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(body),
        signal: stop.signal
      }).then(function (res) {
        return res.json().then(function (out) {
          if (!res.ok || String(out.success) !== 'true') throw new Error(out.message || 'Not delivered');
        });
      }).then(function () {
        clearTimeout(slow);
        form.classList.add('is-sent');
        status.classList.remove('failed');
        status.textContent = 'Enquiry sent. Thank you, ' + data.Name + '. We’ll reply within one business day.';
        form.scrollIntoView({ block: 'center' });
      }).catch(function (err) {
        clearTimeout(slow);
        console.warn('Enquiry not delivered:', err.message);
        if (/activ/i.test(err.message)) note('Email enquiries are not switched on yet.', 'Send it on WhatsApp', true);
        else if (err.name === 'AbortError') note('We could not confirm that your enquiry was sent. To be sure,', 'send it on WhatsApp', true);
        else note('Your enquiry was not sent. Try again, or', 'send it on WhatsApp', true);
      }).finally(function () {
        clearTimeout(timer);
        button.disabled = false;
        button.textContent = 'Send enquiry';
      });
    });
  });
})();
