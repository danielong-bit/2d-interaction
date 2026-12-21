(function(root){
 'use strict';
 // Independent wide inspection plates; no scene canvas or panorama crop is involved.
 const common=`<defs>
 <linearGradient id="os-wood" x1=".2" y1="0" x2=".8" y2="1" gradientUnits="objectBoundingBox"><stop stop-color="#231810"/><stop offset=".45" stop-color="#584130"/><stop offset=".74" stop-color="#29211c"/><stop offset="1" stop-color="#130c0b"/></linearGradient>
 <radialGradient id="os-gold"><stop stop-color="#a17a44"/><stop offset=".57" stop-color="#765333"/><stop offset="1" stop-color="#392820"/></radialGradient>
 <radialGradient id="os-shadow"><stop stop-color="#050404" stop-opacity=".86"/><stop offset="1" stop-color="#050404" stop-opacity="0"/></radialGradient>
 <radialGradient id="os-vignette"><stop offset=".37" stop-color="#0a0807" stop-opacity="0"/><stop offset=".72" stop-color="#0a0807" stop-opacity=".27"/><stop offset="1" stop-color="#05060a" stop-opacity=".80"/></radialGradient>
 <linearGradient id="os-flagstone" x1="0" y1="0" x2="0.88" y2="1"><stop stop-color="#655848"/><stop offset=".45" stop-color="#504236"/><stop offset=".64" stop-color="#372e28"/><stop offset="1" stop-color="#241d1c"/></linearGradient>
 <radialGradient id="os-spill"><stop stop-color="#e4a558" stop-opacity=".31"/><stop offset=".39" stop-color="#b77836" stop-opacity=".12"/><stop offset="1" stop-color="#9b612f" stop-opacity="0"/></radialGradient>
 <filter id="os-grain" width="100%" height="100%" x="0" y="0"><feTurbulence type="fractalNoise" baseFrequency=".69 .43" numOctaves="3" seed="4"/><feColorMatrix values="0 0 0 0 .12  0 0 0 0 .083  0 0 0 0 .054  0 0 0 .85 -.15"/></filter>
 <filter id="os-ink"><feTurbulence type="fractalNoise" baseFrequency=".06" numOctaves="2" seed="8"/><feDisplacementMap in="SourceGraphic" scale="3.2" xChannelSelector="R" yChannelSelector="G"/></filter>
 <pattern id="os-timber" width="225" height="50" patternUnits="userSpaceOnUse"><path fill="none" stroke="#dab186" stroke-opacity=".12" d="M0 4q44 3 87-1t138 2M0 10q26 5 57 0t78 2t90 0M0 19q63 4 87-3t138 1M0 32q52 3 81-2t144 0M0 41q47 6 98 0t127 1"/><path stroke="#090607" stroke-opacity=".55" fill="none" d="M0 8q34 2 51-3t85 1M24 22q78 5 140-4m-45 20q59-4 106-2M0 47h225"/></pattern>
 <pattern id="os-straw" width="13" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(-8)"><path d="M-3 4 4 0 11 3l7-4M-3 9l9-4 8 3 7-5" fill="none" stroke="#b89d64" stroke-width="1.8" stroke-opacity=".68"/><path d="M-1 6l6-1m3-3 6 2M3 1l1 2m8 2 3 2" stroke="#35221b" fill="none" stroke-width="1" opacity=".75"/></pattern>
 <pattern id="os-cloth" width="10" height="10" patternUnits="userSpaceOnUse"><path d="M0 2h10M0 6h10M2 0v10m4-10v10" stroke="#d6a088" fill="none" opacity=".24" stroke-width=".72"/><path d="M0 9h10M9 0v10" opacity=".48" stroke="#150c11" fill="none"/></pattern>
 <g id="os-paper"><path d="M0 6 10 1 24 4 37 0 95 3l5 9-4 13 3 43-15 5-48-4-19 3-7-6L0 67l3-23Z" fill="#b2915b" stroke="#815833" stroke-width="2"/><path d="M9 18h79M13 32h66M13 46h69m-63 9h50" fill="none" stroke="#632f22" stroke-width="1.7" opacity=".81"/><path d="M56 6 53 27l5 17-4 23" fill="none" stroke="#f2d08d" stroke-width="2" opacity=".44"/></g>
 <g id="os-key" fill="none" stroke="#ad7343" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="17" cy="17" rx="13" ry="11"/><path d="m28 22 54 22 5 10-8 9-7-12-9 4-4-10"/><path d="M33 24l44 19" stroke="#dec381" stroke-width="2" opacity=".7"/></g>
 </defs>`;
 const frames={
 cushion:`
 <path fill="#211a19" d="M0 0h1120v700H0Z"/>
 <path fill="url(#os-wood)" d="M0 0h1120v233L836 275H281L0 230Z"/>
 <path fill="url(#os-timber)" d="M0 0h1120v225l-268 44H270L0 226Z"/>
 <path fill="#706251" fill-opacity=".23" d="M20 247 323 178l568 3 229 160v359H0Z"/>
 <path fill="url(#os-flagstone)" stroke="#191617" stroke-width="7" d="M0 407 314 222h515l291 177v301H0ZM0 552h1120m-983 148 207-477m645 477L808 218m-486 482 76-477m389 477-56-477"/>
 <path fill="none" stroke="#a08660" stroke-opacity=".45" stroke-width="3" d="M0 405q430-17 1120 0M0 560l508-8 612 6M323 224 124 690m676-462 179 463m-252-467 62 472M12 683l210-114m824 109-420-124"/>
 <path d="M0 460q80-27 140-16t172 4m507 30q70-28 158-12l152-17M0 612q230-58 372-35m492 54 230 15" fill="none" stroke="#958368" stroke-width="3" opacity=".37"/>
 <g fill="none" stroke-linecap="round">
 <path d="M20 279l108 30 24 31 41 0 25-6 31 12m-94 1-11 28 9 26m729-80-6 24 23 22-8 8 35 11m14 62q22 14 58 15l27 31m-792 68 59-1 29 16 47-2 15 28m-88-27-7 24 10 19m445 4 49-35h51l18-15 72-6" stroke="#1c1816" stroke-width="2.7" opacity=".65"/>
 <path d="M104 434q51 13 172 2m-148-13 79 3m590-144q36 12 127 8m-105 20 35 6m-89 242 80 4m-645 38 56 1m601-49q81 8 174-13" stroke="#a88964" stroke-width="1.7" opacity=".33"/>
 </g>
 <ellipse cx="558" cy="511" rx="396" ry="156" fill="url(#os-shadow)"/>
 <g class="os-reward"><ellipse cx="580" cy="490" rx="115" ry="48" fill="url(#os-shadow)"/><use href="#os-paper" transform="translate(528 419) rotate(8) scale(1.12 .76)"/></g>
 <g class="os-cover">
  <path d="M381 315Q532 255 716 309c76 24 123 54 141 100l14 68q-8 56-128 88-196 43-374-18-94-32-112-84l9-63q22-60 115-85Z" fill="#493225" stroke="#241a14" stroke-width="9"/>
  <path d="M384 313Q536 262 708 309c82 25 122 49 144 91 27 49-37 91-116 112-166 43-333 11-428-32-79-35-64-82-32-112q31-28 108-55Z" fill="url(#os-gold)" stroke="#947649" stroke-width="5"/>
  <path d="M384 313Q536 262 708 309c82 25 122 49 144 91 27 49-37 91-116 112-166 43-333 11-428-32-79-35-64-82-32-112q31-28 108-55Z" fill="url(#os-straw)" opacity=".78"/>
  <g fill="none" stroke-linecap="round">
   <path d="M321 454c-132-99 244-188 425-98 112 57 59 141-143 141-163 1-300-41-254-100 42-54 238-80 370-28 76 30 60 78-38 104-110 27-279-19-269-54 9-41 159-71 241-33q78 39-33 58c-89 14-183-31-125-49q39-9 83 2" stroke="#cfb073" stroke-width="4" stroke-opacity=".59"/>
   <path d="M297 479q94 55 270 69 133 10 243-38m-469 14 36 22m15-9 44 14m302-13 47-21m-502-24-46-4m553 32 34-13m-520-178-19-13m49-4 17-11" stroke="#ae8f57" stroke-width="3" opacity=".67"/>
   <path d="M398 351q75-29 186-29m19 150q85-4 134-35m-270 13 59 23m-104-80 23-19" stroke="#42271d" stroke-width="3" opacity=".65"/>
  </g>
 </g>`,
 drawer:`
 <rect width="1120" height="700" fill="#201813"/>
 <path fill="url(#os-wood)" d="M76 90 1045 78l75 94v528H0V177Z"/>
 <path fill="url(#os-timber)" d="M76 90 1045 78l75 94v528H0V177Z"/>
 <path d="M55 184 1057 179l-33 120H100L55 184Z" fill="#392820" stroke="#886447" stroke-width="5"/>
 <path d="M110 294h923l-53 432H138Z" fill="#100b0c" stroke="#4e3428" stroke-width="20"/>
 <path d="M151 364h827v233H145Z" fill="#3c2b22"/><path d="M151 364h827v233H145Z" fill="url(#os-timber)"/>
 <path d="M139 591h851m-823-185h796m-799 19h791" stroke="#97714a" stroke-opacity=".40" stroke-width="4"/>
 <g class="os-reward"><ellipse cx="582" cy="490" rx="172" ry="48" fill="url(#os-shadow)"/><use href="#os-paper" transform="translate(576 465) rotate(5) scale(1.4 .8)"/><use href="#os-key" transform="translate(478 457) rotate(-10) scale(1.18 .87)"/><circle class="os-coin" cx="502" cy="477" r="22" fill="#997342" stroke="#c09c5b" stroke-width="3"/><path class="os-coin" d="M496 471h12v11h-12Z" fill="#402c24"/></g>
 <text class="os-hidden-ink" x="779" y="416" fill="#782c25" filter="url(#os-ink)" font-family="KaiTi, serif" font-size="30" transform="rotate(-5 779 416)">放學後　後鐵門見</text>
 <g class="os-cover">
  <path d="M116 305h892l-20 188-28 39H148l-23-35Z" fill="url(#os-wood)" stroke="#2a1b16" stroke-width="9"/>
  <path d="M120 311h885l-32 207H149Z" fill="url(#os-timber)"/>
  <path d="M153 335h817l-16 153H167Z" fill="none" stroke="#95714b" stroke-width="4"/>
  <path d="M191 459q27-87 168-83c54 1 47 42 3 37-22-3-7-20 9-16m50 76q62-56 125-76 32-13 66 2 77 29 98 61m29-64q77-50 177 40m-53 16q-57-26-111-11" fill="none" stroke="#a1764a" stroke-width="4" opacity=".53"/>
  <ellipse cx="558" cy="404" rx="57" ry="30" fill="#291f17" stroke="#9f7746" stroke-width="6"/><path d="M516 406q40 62 79 0" fill="none" stroke="#c39962" stroke-width="9"/>
 </g>
 <path d="M0 78H1120M23 197l44 408m1028-408-39 408M0 694h1120" fill="none" stroke="#a4784b" stroke-width="5" opacity=".32"/>`,
 bed:`
 <path fill="#1a1717" d="M0 0h1120v700H0Z"/>
 <path d="M0 45h1120v179L842 275H296L0 194Z" fill="#42322e" stroke="#2a2421" stroke-width="5"/>
 <path d="M46 40v224m112-213v222m777-206v215m110-243v227" stroke="#1e1617" stroke-width="18"/>
 <path d="M319 146h492l58 240H231Z" fill="url(#os-wood)" stroke="#725038" stroke-width="8"/>
 <path d="M319 156h492l60 240H232Z" fill="url(#os-timber)"/>
 <g class="os-bed-under"><path d="M163 388h801l78 289H87Z" fill="#120c10"/><path d="M173 420h788l24 155H139Z" fill="#352625"/><path d="M149 581l839 2 117 120H0Z" fill="#625446"/>
 <path d="M398 587 334 700m397-120 68 120m-769-63 1080 6" stroke="#332b28" stroke-width="4" fill="none"/>
 <ellipse cx="547" cy="521" rx="372" ry="134" fill="url(#os-shadow)"/>
 <text x="454" y="546" fill="#87453b" filter="url(#os-ink)" font-family="KaiTi, serif" font-size="35" letter-spacing="7">雨先濕瓦</text>
 <path d="M138 393 118 677l18 16 39-211 4-85m764-9 45 289-25 16-66-219-7-80" fill="url(#os-wood)" stroke="#80563b" stroke-width="4"/></g>
 <g class="os-bed-top">
  <path d="M323 187 784 176l168 388-91 67H196l-66-56Z" fill="#2b1b1c" stroke="#231619" stroke-width="8"/>
  <path d="M322 207 775 196l134 323-90 51H233l-78-48Z" fill="#634139" stroke="#8d6651" stroke-width="5"/>
  <path d="M322 207 775 196l134 323-90 51H233l-78-48Z" fill="url(#os-cloth)"/>
  <path d="M263 410q91-31 152-14l57-19 81 28q77-34 172-1l108-20 61 144-88 56H221l-66-53Z" fill="#573031" stroke="#784940" stroke-width="4"/>
  <path d="M263 410q91-31 152-14l57-19 81 28q77-34 172-1l108-20 61 144-88 56H221l-66-53Z" fill="url(#os-cloth)" opacity=".77"/>
  <path d="M270 443q81-18 164 13m-198 54q181-31 285-17m-257 40q233 19 517-22m-118-65q106-30 184-33" fill="none" stroke="#b08166" stroke-width="5" opacity=".36"/>
  <g class="os-reward"><ellipse cx="545" cy="320" rx="108" ry="34" fill="url(#os-shadow)"/><use href="#os-paper" transform="translate(506 285) rotate(-7) scale(.79 .58)"/></g>
  <g class="os-cover">
   <path d="M386 256Q412 204 499 221l139-10 74 30q24 21 2 59l-32 31q-66 22-126-4l-144 9q-54-23-39-56Z" fill="#9a7d62" stroke="#352720" stroke-width="7"/>
   <path d="M386 256Q412 204 499 221l139-10 74 30q24 21 2 59l-32 31q-66 22-126-4l-144 9q-54-23-39-56Z" fill="url(#os-cloth)"/>
   <path d="M399 259q18-27 86-21l175-4 39 25q8 25-21 49l-60 8" fill="none" stroke="#c8a47b" stroke-width="2.6" stroke-dasharray="5 5"/>
   <path d="M426 277q40-24 142-22m-104 54q94-35 199-22" fill="none" stroke="#3b211d" stroke-width="6" opacity=".57"/>
  </g>
 </g>`
 };
 function draw(kind){
  let body=frames[kind];if(!body)return '';
  const box={cushion:[248,291,614,283],drawer:[116,301,892,225],bed:[385,220,336,115]}[kind];
  const cover=(name,xy,cls)=>`<image href="./art/lantern-visuals/${name}.webp" x="${xy[0]}" y="${xy[1]}" width="${xy[2]}" height="${xy[3]}" class="${cls}" preserveAspectRatio="none"/>`;
  if(box)body=body.replace('<g class="os-cover">','<g class="os-cover os-picture-cover">'+cover('cover-'+kind,box,'os-prop-image'));
  if(kind!=='drawer'){
   const prize=kind==='bed'?[513,281,78,48]:[528,417,108,73];
   body=body.replace('<g class="os-reward">','<g class="os-reward os-picture-reward">'+cover('sealed-parcel',prize,'os-prop-image'));
  }
  return `<svg viewBox="0 0 1120 700" class="os-plate" aria-hidden="true" preserveAspectRatio="none">${common}<image class="os-photo os-photo-main" href="./art/lantern-visuals/${kind}.webp" width="1120" height="700" preserveAspectRatio="none"/>${kind==="bed"?'<image class="os-photo os-photo-under" href="./art/lantern-visuals/under.webp" width="1120" height="700" preserveAspectRatio="none"/>':""}<g class="os-geometry" data-kind="${kind}">${body}</g><ellipse cx="523" cy="383" rx="513" ry="423" fill="url(#os-spill)"/><rect width="1120" height="700" fill="url(#os-vignette)"/><rect width="1120" height="700" opacity=".67" filter="url(#os-grain)"/></svg>`;
 }
 root.LingfoObjectArt={draw};
 if(typeof module==='object')module.exports=root.LingfoObjectArt;
})(typeof globalThis==='object'?globalThis:this);
