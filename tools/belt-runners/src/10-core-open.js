<script>
/* CrazyGames: only load their SDK when we are served from their domains (or on localhost with ?cg=1 for testing) */
var CGHOST=/(^|\.)crazygames\.com$/.test(location.hostname)||(/^(localhost|127\.0\.0\.1)$/.test(location.hostname)&&/[?&]cg=1\b/.test(location.search));
if(CGHOST){document.documentElement.className='cg';document.title='{{TITLE}}';}
/* loaded alongside the game, never in front of it: a slow or missing SDK must not hold up play */
var CGLOAD={ok:false,cb:null};
if(CGHOST)(function(){var e=document.createElement('script');e.src='https://sdk.crazygames.com/crazygames-sdk-v3.js';e.async=true;e.onload=function(){CGLOAD.ok=true;if(CGLOAD.cb)CGLOAD.cb();};e.onerror=function(){if(CGLOAD.cb)CGLOAD.cb();};document.head.appendChild(e);})();
</script>
<script src="three.min.js"></script>
<script src="GLTFLoader.js"></script>
<script src="SkeletonUtils.js"></script>
<script>
(function(){
'use strict';
var $=function(id){return document.getElementById(id)};
var V=function(x,z){return {x:x,z:z}};
var rnd=Math.random;
var NET={role:'solo',me:0,ws:null,code:'',max:1,tag:'',hostId:null,joined:false,tries:0,rel:{}};
var RR=6,RANGE=20,LOST=40,GRAV=1.6,DGRAV=0.5;

