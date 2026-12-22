/* Shared Meta Pixel helper for wannaplai.com.
   Paste the Pixel ID on the META_PIXEL_ID line below, or set
   window.PLAIGROUND_META_PIXEL_ID before this file loads.
   An empty ID no-ops with no console errors and no network pixel calls. */
(function (root) {
  'use strict';
  if (root.PlaigroundMetaPixel) return;

  // PASTE META PIXEL ID HERE. Digits only. Leave empty to keep the pixel off.
  var META_PIXEL_ID = '';

  var STANDARD = {
    PageView: 1,
    CompleteRegistration: 1,
    Lead: 1,
    SubmitApplication: 1,
    InitiateCheckout: 1,
    Purchase: 1
  };

  function digits(value) {
    var id = String(value || '').trim();
    return /^\d{5,20}$/.test(id) ? id : '';
  }

  function pixelId() {
    return digits(root.PLAIGROUND_META_PIXEL_ID) || digits(META_PIXEL_ID);
  }

  function consentDenied() {
    var raw = '';
    try {
      var parts = String((root.document && root.document.cookie) || '').split(';');
      for (var i = 0; i < parts.length; i += 1) {
        var bit = parts[i].replace(/^\s+/, '');
        if (bit.indexOf('plaiground_consent=') === 0) raw = decodeURIComponent(bit.slice(19));
      }
    } catch (err) {}
    if (!raw) {
      try {
        raw = root.localStorage ? String(root.localStorage.getItem('plaiground.consent') || '') : '';
      } catch (err2) {}
    }
    var value = String(raw || '').trim().toLowerCase();
    return value === 'denied' || value === '0' || value === 'no';
  }

  function ensureFbq() {
    if (root.fbq) return;
    (function (f, b, e, v, n, t, s) {
      if (f.fbq) return;
      n = f.fbq = function () {
        n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments);
      };
      if (!f._fbq) f._fbq = n;
      n.push = n;
      n.loaded = !0;
      n.version = '2.0';
      n.queue = [];
      t = b.createElement(e);
      t.async = !0;
      t.src = v;
      s = b.getElementsByTagName(e)[0];
      if (s && s.parentNode) s.parentNode.insertBefore(t, s);
      else if (b.head) b.head.appendChild(t);
    })(root, root.document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
  }

  function init() {
    var id = pixelId();
    if (!id || consentDenied() || !root.document) return '';
    try {
      ensureFbq();
      if (root._plaigroundMetaPixelId !== id) {
        root.fbq('init', id);
        root._plaigroundMetaPixelId = id;
      }
      if (root.PlaigroundPixel) {
        root.PlaigroundPixel.meta = id;
        root.PlaigroundPixel.id = id;
      }
    } catch (err) {
      return '';
    }
    return id;
  }

  var sentOnce = {};

  function track(name) {
    var eventName = String(name || '').trim();
    if (!STANDARD[eventName]) return;
    if ((eventName === 'PageView' || eventName === 'CompleteRegistration') && sentOnce[eventName]) return;
    try {
      if (!init()) return;
      root.fbq('track', eventName);
      if (eventName === 'PageView' || eventName === 'CompleteRegistration') sentOnce[eventName] = 1;
    } catch (err) {}
  }

  function pageView() {
    track('PageView');
  }

  function onLeadClick(event) {
    var node = event && event.target;
    if (node && node.nodeType === 3) node = node.parentElement;
    if (!node || !node.closest) return;
    var marked = node.closest('[data-meta-lead]');
    if (!marked) return;
    track('Lead');
  }

  root.PlaigroundMetaPixel = {
    pixelId: pixelId,
    track: track,
    pageView: pageView,
    ready: function () { return !!pixelId() && !consentDenied(); }
  };

  if (root.document) {
    if (root.document.addEventListener) {
      root.document.addEventListener('click', onLeadClick, true);
    }
    if (root.document.readyState === 'loading') {
      root.document.addEventListener('DOMContentLoaded', pageView);
    } else {
      pageView();
    }
  }
})(typeof window !== 'undefined' ? window : globalThis);
