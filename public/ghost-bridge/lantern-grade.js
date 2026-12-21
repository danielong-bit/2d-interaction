/* Visual-only palette atlas. No story state, save, controls or position writes. */
(function(){
 'use strict';
 const game=document.getElementById('game'),view=document.getElementById('view'),marks=document.getElementById('markers');
 const grade=document.createElement('div');grade.id='lanternGrade';grade.setAttribute('aria-hidden','true');view.insertBefore(grade,marks);
 grade.innerHTML='<i class="lg-practical"></i><i class="lg-depth"></i><i class="lg-vignette"></i>';
 const rooms={
  gate:[.91,.44,'gate'],street:[.71,.45,'market'],street_north:[.68,.44,'market'],alley:[.31,.55,'alley'],
  doctor:[.20,.42,'apothecary'],lin:[.72,.46,'house'],lin_hall:[.62,.46,'house'],lin_bedroom:[.20,.45,'house'],lin_altar:[.53,.43,'altar'],
  shop_gate:[.76,.46,'shop'],shop:[.72,.48,'shop'],shop_counter:[.28,.48,'shop'],shop_aisle:[.31,.42,'shop'],shop_work:[.24,.42,'shop'],shop_loft:[.33,.45,'shop'],shop_shrine:[.56,.51,'altar'],
  pier:[.32,.43,'water'],pier_booth:[.19,.51,'water'],school:[.29,.45,'school'],school_class:[.23,.39,'school'],school_archive:[.26,.43,'school'],
  house:[.68,.45,'house'],house_hall:[.62,.41,'house'],house_sutra:[.32,.46,'altar'],house_study:[.30,.43,'altar'],
  bridge:[.70,.49,'water'],grave:[.29,.55,'grave'],grave_lanterns:[.62,.55,'grave'],grave_mortuary:[.26,.48,'grave'],
  temple:[.65,.46,'altar'],temple_side:[.29,.47,'altar'],temple_censer:[.54,.46,'altar'],temple_well:[.59,.39,'water'],hall:[.59,.42,'hall']
 };
 function apply(){
  const [x,y,look]=rooms[game.dataset.room]||[.66,.46,'gate'];
  grade.dataset.look=look;game.dataset.lanternLook=look;
  grade.style.setProperty('--lx',100*x+'%');grade.style.setProperty('--ly',100*y+'%');
 }
 new MutationObserver(apply).observe(game,{attributes:true,attributeFilter:['data-room']});apply();
 document.documentElement.dataset.edition='red-lantern';
})();
