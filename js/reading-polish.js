// Keeps a tapped word's underline visible after the tap (css/parchment-calm.css
// shows underlines faintly until a word is hovered, focused or tapped).
(function(){
  document.addEventListener('click', function(e){
    var w = e.target.closest && e.target.closest('.definable'); if(!w) return;
    document.querySelectorAll('.definable.swrv-tapped').forEach(function(x){ if(x !== w) x.classList.remove('swrv-tapped'); });
    w.classList.add('swrv-tapped');
  }, true);
})();
