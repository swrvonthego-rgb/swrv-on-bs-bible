// SWRV Kingdom Bible — Tap to define in 1 Enoch and Jubilees
// Additive module. It leaves the original readers and woven.js untouched:
// it wraps each word of 1 Enoch and Jubilees text in a tappable span, then
// opens the app's existing dictionary card (showDef, with showAutoTermCard
// as the fallback for any word that has no full card yet).
(function(){
  'use strict';

  var WORD_RE = /[A-Za-z][A-Za-z'\u2019-]*[A-Za-z]|[A-Za-z]/g;
  var SKIP = { SUP:1, SUB:1, SCRIPT:1, STYLE:1, BUTTON:1, A:1, INPUT:1, TEXTAREA:1, SELECT:1 };

  function modalIsTarget(){
    var t = document.getElementById('modalTitle');
    return !!(t && /1 Enoch|Book of Jubilees/i.test(t.textContent || ''));
  }

  function targetContainer(el){
    if(!el || el.nodeType !== 1) return null;
    var v = el.closest && el.closest('.woven-verses');
    if(v && v.closest('.woven-enoch, .woven-jubilees')) return v;
    var mb = el.closest && el.closest('#modalBody');
    if(mb && modalIsTarget()) return mb;
    return null;
  }

  // Pick the best lookup form for a word: exact, or without a possessive 's.
  function pickWord(raw){
    var w = String(raw || '').replace(/^['\u2019-]+|['\u2019-]+$/g, '');
    if(!w) return '';
    var noPoss = w.replace(/['\u2019]s$/i, '');
    var cands = [w];
    if(noPoss && noPoss !== w) cands.push(noPoss);
    for(var i = 0; i < cands.length; i++){
      var c = cands[i], lc = c.toLowerCase();
      try{
        if((window.DEFINITIONS && (window.DEFINITIONS[c] || window.DEFINITIONS[lc])) ||
           (window.ENGLISH_BIBLE_DICT && (window.ENGLISH_BIBLE_DICT[c] || window.ENGLISH_BIBLE_DICT[lc])) ||
           (typeof window.SWRV_RESOLVE_HEADWORD === 'function' && window.SWRV_RESOLVE_HEADWORD(c))) return c;
      }catch(e){}
    }
    return noPoss || w;
  }

  function openDefine(word){
    if(!word) return;
    if(typeof window.showDef === 'function') window.showDef(word);
    else if(typeof window.showAutoTermCard === 'function') window.showAutoTermCard(word);
  }

  function wrapTextNode(node){
    var text = node.nodeValue || '';
    if(!/[A-Za-z]/.test(text)) return;
    var frag = document.createDocumentFragment();
    var last = 0, m, changed = false;
    WORD_RE.lastIndex = 0;
    while((m = WORD_RE.exec(text))){
      changed = true;
      if(m.index > last) frag.appendChild(document.createTextNode(text.slice(last, m.index)));
      var span = document.createElement('span');
      span.className = 'td-word';
      span.setAttribute('data-w', pickWord(m[0]));
      span.textContent = m[0];
      frag.appendChild(span);
      last = m.index + m[0].length;
    }
    if(!changed) return;
    if(last < text.length) frag.appendChild(document.createTextNode(text.slice(last)));
    if(node.parentNode) node.parentNode.replaceChild(frag, node);
  }

  function scan(container){
    if(!container) return;
    var walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT, {
      acceptNode: function(n){
        var p = n.parentNode;
        if(!p || p.nodeType !== 1) return NodeFilter.FILTER_REJECT;
        if(SKIP[p.nodeName]) return NodeFilter.FILTER_REJECT;
        if(p.closest && p.closest('.definable, .person-name, .td-word, .woven-ref, .woven-chip')) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    var nodes = [], n;
    while((n = walker.nextNode())) nodes.push(n);
    for(var i = 0; i < nodes.length; i++) wrapTextNode(nodes[i]);
    if(container.id === 'modalBody') container.classList.add('td-on');
  }

  function handleNode(node){
    if(!node) return;
    if(node.nodeType === 3){ node = node.parentNode; }
    if(!node || node.nodeType !== 1) return;
    var c = targetContainer(node);
    if(c) scan(c);
  }

  document.addEventListener('click', function(e){
    var t = e.target && e.target.closest ? e.target.closest('.td-word') : null;
    if(!t) return;
    e.preventDefault();
    e.stopPropagation();
    openDefine(t.getAttribute('data-w') || t.textContent);
  }, true);

  function init(){
    // Initial pass for any already-rendered target text.
    document.querySelectorAll('.woven-enoch .woven-verses, .woven-jubilees .woven-verses').forEach(scan);
    if(modalIsTarget()){
      var mb = document.getElementById('modalBody');
      if(mb) scan(mb);
    }
    // Readers and woven cards write their text after this loads, and the modal
    // re-renders on every chapter change. Watch for new nodes and wrap them.
    var queued = false, pending = [];
    var mo = new MutationObserver(function(muts){
      for(var i = 0; i < muts.length; i++){
        var added = muts[i].addedNodes;
        for(var j = 0; j < added.length; j++){
          var a = added[j];
          if(a.nodeType === 1 || a.nodeType === 3) pending.push(a);
        }
      }
      if(!pending.length || queued) return;
      queued = true;
      requestAnimationFrame(function(){
        queued = false;
        var list = pending; pending = [];
        // New nodes can sit inside one container; dedupe scans by container.
        var seen = [];
        for(var k = 0; k < list.length; k++){
          var el = list[k].nodeType === 3 ? list[k].parentNode : list[k];
          if(!el || el.nodeType !== 1) continue;
          var c = targetContainer(el);
          if(c && seen.indexOf(c) === -1){ seen.push(c); scan(c); }
        }
        var mb = document.getElementById('modalBody');
        if(mb && modalIsTarget() && seen.indexOf(mb) === -1){
          // Title often changes in the same pass as the body (switching from
          // Enoch to another book). Re-check the modal's current state.
          var hasUnwrapped = false;
          var w = document.createTreeWalker(mb, NodeFilter.SHOW_TEXT, null);
          var tn;
          while((tn = w.nextNode())){
            var p = tn.parentNode;
            if(p && p.nodeType === 1 && !SKIP[p.nodeName] && !(p.closest && p.closest('.definable, .person-name, .td-word')) && /[A-Za-z]{2}/.test(tn.nodeValue || '')){ hasUnwrapped = true; break; }
          }
          if(hasUnwrapped) scan(mb);
        }
      });
    });
    mo.observe(document.body, { childList: true, subtree: true });
  }

  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  window.swrvTapDefineOpen = openDefine;
})();
