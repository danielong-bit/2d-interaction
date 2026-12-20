// Continuous first-person track from the seat to the paving stones.
// World distances are metres. The door, grip and steps share the same projection
// through the aisle/step edit. No physics or callbacks run outside the film clock.
(function(root){
 'use strict';
 const {sin,cos,PI,exp,min,max,abs}=Math;
 const smooth=(x,a=0,b=1)=>{const u=max(0,min(1,(x-a)/(b-a)));return u*u*(3-2*u)};
 const mix=(a,b,t)=>a+(b-a)*t;
 // Foot plants are matched to the Foley offsets in render-nightbus-mix.py.
 const plants=[1.02,1.76,2.44,3.21,3.80,4.68,5.74];
 function pose(t){
  const rise=smooth(t,.18,1.07), bend=smooth(t,2.63,4.26), last=smooth(t,5.62,6.88);
  const sway=sin((t-.34)*4.21)*rise*(1-last);
  const impact=plants.reduce((n,u,i)=>n+(i===6?.095:.038)*exp(-(((t-u-.052)/.099)**2)),0);
  const h=1.19-.075*sin(PI*smooth(t,0,.62))+.43*rise-.20*smooth(t,3.42,3.83)
      -.22*smooth(t,4.18,4.7)-.27*smooth(t,5.13,5.78)-impact;
  const z=.12*rise+.91*max(0,t-.55)*smooth(t,.35,1.27)-.34*max(0,t-3.19)
     -.57*max(0,t-5.63)+.19*smooth(t,5.7,6.3);
  const x=-.49+.54*smooth(t,.3,1.40)+.031*sway+.105*smooth(t,2.66,3.97);
  const pitch=.09+.18*sin(PI*rise)-.05*rise+.965*bend-.985*last+.038*impact/.095+.056*smooth(t,4.91,5.39)*(1-last);
  return {x,z,h,pitch,reach:smooth(t,2.52,3.19)*(1-smooth(t,3.91,4.33)),impact};
 }
 function create(doc,stage,plates,load,reduced){
  const canvas=doc.createElement('canvas');canvas.className='nb-track';canvas.setAttribute('aria-hidden','true');
  const c=canvas.getContext('2d',{alpha:true});
  if(!c)return null;
  const bus=plates[0].querySelector('.rc-shot-art'),gate=plates[4].querySelector('.rc-shot-art');
  const grip=load(doc.createDocumentFragment(),'hand-carry.webp','nb-hold-source');
  const weave=load(doc.createDocumentFragment(),'portraits.webp','nb-cloth-source');
  let W,H,F,short,lastTime=-1;
  function grad(x,y,X,Y,...cols){
   const g=c.createLinearGradient(x,y,X,Y);cols.forEach((v,j)=>g.addColorStop(j/(cols.length-1),v));return g;
  }
  function path(shape,fill,edge,width=1){
   const p=new Path2D(shape);
   if(fill){c.fillStyle=fill;c.fill(p)}
   if(edge){c.lineWidth=width;c.strokeStyle=edge;c.stroke(p)}
  }
  function beam(x,y,X,Y,w,col){
   c.lineWidth=w;c.strokeStyle=col;c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke();
  }
  function pool(x,y,rx,ry,col){
   c.save();c.translate(x,y);c.scale(rx,ry);
   const g=c.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,col);g.addColorStop(1,'rgba(9,12,14,0)');
   c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
  }
  function photo(img,x,y,w,h){
   if(img?.naturalWidth)c.drawImage(img,x,y,w,h);
  }
  function rain(t,k){
   c.beginPath();
   for(let j=0;j<135;j++){
    const x=((j*811.1+t*17)%(W+80))-40,y=((j*353+t*(301+j%9*36))%(H+70))-40;
    c.moveTo(x,y);c.lineTo(x-1.38,y+6+j%12);
   }
   c.strokeStyle='rgba(188,206,213,'+k+')';c.lineWidth=1;c.stroke();
  }
  function outside(t,angle,scale,drift,offset){
   // Follow the downward line of sight into the paving at the bottom
   // of the gate plate. Always keep the source rectangle inside the photograph.
   const d=smooth(angle,.10,1.03),bh=max(W*.57,H)*scale/(1-.688*d),bw=2*bh;
   const left=max(W-bw,min(0,(W-bw)*.5+drift));
   const top=max(H-bh,min(0,(H-bh)*(.5+.5*d)+offset));
   photo(gate,left,top,bw,bh);
   const threshold=root.LingfoThreshold;
   if(threshold){
    c.drawImage(threshold.door,left,top,bw,bh);
    if(t>34.85){
     c.save();c.globalAlpha*=smooth(t,34.85,35.58);
     c.drawImage(threshold.puddle,left,top,bw,bh);c.restore();
    }
   }
   c.fillStyle=grad(0,0,0,H,'#08101725','#19232914','#05090b72');c.fillRect(0,0,W,H);
   rain(t,.14);
  }
  // The threshold is framed by the same metal stanchions as the seats.
  function cab(t){
   const {x:seatX,z,h,pitch,reach,impact}=pose(t),x=seatX+.08*reach*(1-short), cp=cos(pitch),sp=sin(pitch);
   const project=(a,b,d)=>{
    const depth=max(.07,(d-z)*cp+(h-b)*sp);
    return [W*.5+F*(a-x)/depth,H*.5+F*((h-b)*cp-(d-z)*sp)/depth,F/depth];
   };
   function plane(points,fill,line,w=1){
    c.beginPath();points.forEach(([a,b],i)=>i?c.lineTo(a,b):c.moveTo(a,b));c.closePath();
    c.fillStyle=fill;c.fill();if(line){c.strokeStyle=line;c.lineWidth=w;c.stroke()}
   }
   function post(a,d,top,bottom,r,lit){
    const [u,v,s]=project(a,top,d),[U,V,S]=project(a,bottom,d);
    if(d<z+.035)return;
    const dx=U-u,dy=V-v,length=Math.hypot(dx,dy);
    if(!length||V<0||v>H)return;
    // Continuous highlights all the way down the pole, even when pitched.
    const nx=dy/length,ny=-dx/length;
    const w=max(1,min(s,S)*r);
    const metal=grad(U-w*nx,V-w*ny,U+w*nx,V+w*ny,'#0b1012','#645841',lit?'#c4a775':'#74654f','#3f3526','#151814');
    plane([[u-s*r,v],[u+s*r,v],[U+S*r,V],[U-S*r,V]],metal);
   }
   const door=3.27,L=project(-.51,0,door),R=project(.73,0,door);
   const look=smooth(t,3.95,5.8),lift=smooth(t,5.7,6.95);
   const bw=max(W,H*1.78)*1.12;
   if(z<door){
    photo(bus,(W-bw)*.5-x*F*.22,H*.49-bw*.315-pitch*H*.40,bw,bw*.5625);
    c.fillStyle='#030b1088';c.fillRect(0,0,W,H);
    c.fillStyle=grad(0,0,0,H,'#080e1391','#0a141626','#0a1013a8');c.fillRect(0,0,W,H);
   }
   c.save();
   if(z<door){
    const tl=project(-.51,2.25,door),tr=project(.73,2.25,door);
    c.beginPath();c.moveTo(tl[0],tl[1]);c.lineTo(tr[0],tr[1]);c.lineTo(R[0],R[1]);c.lineTo(L[0],L[1]);c.clip();
   }
   outside(t,pitch,1+look*.11-lift*.11, (1-lift)*(-x*H*.18- .025*H*t),-H*impact*.24);
   if(t>5.93)keeper(t-7,W*.5-.048*max(W*.57,H),H*(1.046-.281*lift),H*.565,0,smooth(t,5.93,6.08));
   c.restore();
   if(z<door){
    for(const [a,sign] of [[-.51,-1],[.73,1]]){
     const [u,v]=project(a,2.25,door),[U,V,K]=project(a,0,door);
     beam(u,v,U,V,K*.116,'#090e10');beam(u,v,U,V,K*.038,'#353a39');
     post(a-sign*.066,door-.083,2.11,.03,.019,true);
    }
    // The two door leaves fold behind the jamb. Keep glass inside the frame.
    const open=smooth(t,1.34,2.96);
    for(const side of [-1,1]){
     const a=.11+side*.62,b=.11+side*.62*open;
     const pts=[project(a,2.22,door),project(b,2.22,door),project(b,0,door),project(a,0,door)];
     plane(pts,'#0a161d78','#151d20',L[2]*.045);
     plane([project(a,.83,door),project(b,.83,door),pts[2],pts[3]],'#151a1a','#343432',L[2]*.017);
    }
   }
   const levels=[[-.42,3.64,4.04],[-.2,3.27,3.64],[0,-.12,3.27]];
   for(const [b,near,far] of levels){
    if(z>far+.01)continue;
    const l=b===0?-1.44:-.52,r=b===0?1.44:.74;
    const [a,f,k]=project(l,b,far),[A,G]=project(r,b,far),front=project(l,b,near);
    if(f>H+10)continue;
    plane([[a,f],[A,G],project(r,b,near),front],grad(0,f,0,max(f+14,front[1]),'#363937','#20272a','#11191c','#0a1013'));
    for(let j=-18;j<19;j++){
     const xx=.11+j*.043;if(xx>r||xx<l)continue;
     const s=project(xx,b,far),e=project(xx,b,near);
     beam(s[0],s[1],e[0],e[1],max(.6,k*.002),'#75818130');
    }
    const edge=project(l,b,far-.031);
    c.fillStyle=grad(0,f,0,edge[1]+2,'#b2a170','#766442','#242527');
    c.fillRect(a,f,A-a,max(2,edge[1]-f+2));
    beam(a,f+1,A,f+1,1.4,'#c3b488');
    for(let j=0;j<9;j++)beam(a+(A-a)*(j+.45)/9,f+1,a+(A-a)*(j+.45)/9,f+3,2,'#3d3423');
   }
   for(const d of [2.47,1.62,.81]){
    if(z+.09>d)continue;
    for(const sign of [-1,1]){
     const inner=.06+sign*.39;
     const [a,v,k]=project(inner,1.075,d),[u,w]=project(inner,.02,d);
     if(sign>0?a>W+40&&u>W:a<-40&&u<0)continue;
     c.save();c.translate(a,v);c.scale(k*sign,k);
     c.beginPath();c.roundRect(0,0,1.02,1.04,.075);
     c.fillStyle=grad(0,0,.27,.42,'#343531','#171e20','#0c1015','#080d11');c.fill();
     c.lineWidth=.009;c.strokeStyle='#4f4c41';c.stroke();
     c.beginPath();c.roundRect(.035,.044,.84,.62,.036);c.lineWidth=.003;c.strokeStyle='#42413b';c.stroke();
     c.beginPath();c.moveTo(.034,.025);c.quadraticCurveTo(.04,-.135,.137,-.131);c.lineTo(.8,-.13);
     c.lineWidth=.032;c.strokeStyle='#131718';c.stroke();c.lineWidth=.008;c.strokeStyle='#786b50';c.stroke();
     c.restore();post(inner+sign*.05,d+.17,2.28,1.02,.016,false);
    }
   }
   // Fixed location in the bus, with the wrist settling onto the rail before the cut.
   const rail=.46,depth=3.24;
   post(rail,depth,2.18,-.11,.021,true);
   const [px,py,k]=project(rail,1.224-.17*smooth(t,3.56,4.11),depth);
   if(reach>0&&grip.naturalWidth){
    const size=min(1.23*H,k*.74),cx=px+(1-reach)*.53*W,cy=py+(1-reach)*.32*H;
    c.save();c.translate(cx,cy);c.rotate(.12-.22*smooth(t,3.24,4.05));
    pool(0,.074*size,.068*size,.084*size,'#07090bd9');
    photo(grip,-.136*size,-.158*size,size,size*2/3);
    c.restore();
   }
   // Right toe reaches the wet stone, compresses at the 27.64 s contact, then leaves the frame.
   const foot=smooth(t,5.16,5.72)*(1-smooth(t,5.8,6.31));
   if(foot>0){
    const X=W*.5+.066*H,Y=H*(1.06-.31*foot)+H*impact*.44;
    c.save();c.translate(X,Y);c.scale(H/750,H/750);c.rotate(-.119);
    pool(-7,80,120,137,'rgba(3,6,9,'+(.72*smooth(t,5.48,5.74))+')');
    path('M-58 287L-46 98Q-61 7-13 1Q47-7 51 62L42 313Z',grad(-41,10,55,122,'#626159','#282d2f','#161a1b','#080a0c'),'#403f38',3);
    path('M-43 61Q-10 37 47 61M-38 72Q4 55 43 76M-36 88L36 96M-32 106L34 111',null,'#090d11',6);
    for(let j=0;j<3;j++){
     const v=65+j*17;
     beam(-30,v,29,v+12,3,'#474440');beam(-28,v+12,27,v,3,'#323435');
     for(const side of [-1,1])pool(side*31,v+3,4,5,'#070a0bef');
    }
    path('M-40 34Q-35 1 -1 5Q33 8 39 29',null,'#98979488',2);
    path('M-60 273L-62 126Q-20 100 56 123L89 320Z',grad(-55,144,48,154,'#0e1216','#313637','#111517'));
    c.restore();
    const pulse=smooth(t,5.74,6.06);
    if(pulse>0&&pulse<1){c.beginPath();c.ellipse(X,Y+28,H*.16*pulse,H*.037*pulse,-.05,0,2*PI);c.strokeStyle='rgba(173,183,183,'+(1-pulse)*.55+')';c.stroke()}
   }
  }
  // Local coordinates (0..1000 from canopy to soles). One figure in front,
  // profile and back views. The gaze initiates the turn before her shoulders.
  function keeper(t,x,y,size,turn,alpha){
   if(alpha<=0)return;
   const stride=max(0,t-6),steps=[0,.4,1.08,1.77,2.45];
   let count=0;
   for(let i=1;i<steps.length;i++)count+=smooth(stride,steps[i-1],steps[i]);
   const phase=PI*count,walk=smooth(stride,0,.16)*(1-smooth(stride,2.36,2.58));
   const side=sin(turn*PI),away=smooth(turn,.39,.82),face=smooth(t,5.23,6.27);
   const swing=sin(phase)*walk,tilt=cos(phase)*walk;
   c.save();c.globalAlpha*=alpha;c.translate(x,y);c.scale(size/1000,size/1000);
   pool(-8,3,272,37,'#020405d9');pool(-95,28,283,62,'#03060979');
   for(const s of [-1,1]){
    const dx=s*(37+12*side)+s*16*swing-20*side;
    const lift=max(0,s*swing)*45;
    pool(dx,2,72,9,'#030504eb');
    c.save();c.translate(dx,-lift);
    path('M-31-185L37-186L19-25Q24-22 29-3Q16 5-40 0Q-59-8-32-23L-21-30Z','#101517','#25292a',2);
    beam(-39,-4,22,-4,2,'#443d32');c.restore();
   }
   c.translate(10*tilt-15*side,-9*abs(swing)-2*sin(t*2.8));
   // Cloak hem trails the hips. Keep both shoes below it through the walk.
   const shoulder=140-49*side,hem=136-33*side,wind=20*tilt+6*sin(t*2);
   const coat=grad(-shoulder,-640,shoulder,-570,'#374042','#1b2326','#141a1e','#111718','#343330');
   const body='M-43-733Q-'+shoulder+'-710 -'+shoulder+'-612L-'+(hem+9)+' -400L-'+(hem-wind)+' -86Q'+wind+' -45 '+(hem+wind)+' -90L'+shoulder+' -578Q'+(shoulder+7)+' -715 46 -735Z';
   path(body,coat,'#525044',1.7);
   c.save();c.clip(new Path2D(body));
   for(let i=-4;i<=4;i++){
    const a=shoulder*i*.21;
    path('M'+a+' -670Q'+(a*.98+7)+' -386 '+(i*37+wind)+' -64',null,i%2?'#64737221':'#06090c3b',i%2?2:9);
   }
   c.restore();
   c.save();c.clip(new Path2D(body));
   if(weave.naturalWidth){
    c.globalAlpha*=.46;
    // Only the folds, well below the neck of the source garment.
    c.drawImage(weave,.738*weave.naturalWidth,.557*weave.naturalHeight,.131*weave.naturalWidth,.098*weave.naturalHeight,-172,-727,345,675);
   }
   c.restore();
   c.save();c.clip(new Path2D(body));
   for(let i=0;i<78;i++){
    const x=sin(i*113)*151,y=-708+((i*617)%523);
    beam(x,y,x+.4,y+1+(i%9),1,'#b8cad129');
   }
   path('M-145-392Q-116-411-47-408L-117-397L-77-219L-110-358L-128-113L-141-310','#060c1155');
   path('M-109-461Q-100-346-115-258M-76-561Q-82-401-116-406M8-416Q4-262 42-109',null,'#87929149',1.8);
   c.restore();
   const hand=77*cos(turn*PI)-68*side;
   const palmY=-503+tilt*8;
   path('M-36-765L-40-716L-9-680L34-714L33-772Z',grad(-30,-732,28,-719,'#282625','#64554b','#211d1a'));
   c.save();c.translate(-13*side,-741+2*sin(t*3.34));c.rotate(.035*sin(t*1.4)-.06*side);
   path('M-52-80Q-63-146-3-154Q55-151 54-89Q56-48 34-30L25-18Q4-10-25-23Q-54-32-52-80Z','#101517','#413c31',2);
   if(face>.15){
    c.beginPath();c.ellipse(40,-82,34*smooth(face,.15,.64),37,0,0,2*PI);c.fillStyle='#101519';c.fill();
   }
   if(face<.77){
    c.save();c.translate(-51*sin(face*PI),0);c.scale(1-.84*face,1);
    path('M-44-70C-63-85-54-41-39-44M41-69Q60-80 43-43Z','#69564a','#9c7a66',1);
    const contour='M-46-110Q-51-90-41-51Q-35-22-16-8Q-7 2 6-3Q28-12 40-45L47-93L16-124Z';
    const skin=grad(-44,-94,37,-28,'#5c5b59','#97887b','#b3a394','#756056','#342b28');
    path(contour,skin,'#5a4a3e',1);
    c.save();c.clip(new Path2D(contour));
    pool(-26,-51,26,33,'#d9b3a16b');pool(20,-55,23,24,'#ad837072');
    pool(-16,-29,14,16,'#d5bfa849');pool(-5,-10,13,10,'#d2bcab67');
    const peek=smooth(t,.1,.75),shift=-4.2*(1-peek)-5*smooth(t,4.73,5.19);
    const blink=1-.91*Math.exp(-(((t-.61)/.057)**2))-.87*Math.exp(-(((t-4.97)/.066)**2));
    for(const sign of [-1,1]){
     c.save();c.translate(sign*20,-67+sign*.56);
     pool(0,2,20,13,'#4e3a34ae');
     path('M-13-9Q-2-15 13-11Q0-12-13-7','#392e2b');
     path('M-12 6Q0 12 10 6M-10 8Q-4 13 6 10',null,'#46332e80',1.2);
     c.scale(1,blink);
     const eye='M-11 0Q-1-5 10 0Q-2 5-11 0';
     path(eye,'#b4aaa0','#241d1d',1.2);c.clip(new Path2D(eye));
     pool(shift,-1,6,6,'#181519');
     c.fillStyle='#221e1d';c.beginPath();c.arc(shift,-.3,3.5,0,2*PI);c.fill();
     c.fillStyle='#dad9cf';c.fillRect(shift-1.4,-1.6,1.4,1.4);c.restore();
    }
    path('M-1-65L-8-42L-2-39L5-41L1-44Z','#8a7163');
    path('M-1-62L-5-45L-2-43',null,'#edd3b979',1.65);
    path('M-10-41Q-6-44-4-41M0-40Q5-43 7-42M13-44Q22-39 22-24M-15-42Q-24-35-23-23',null,'#4936318a',1.2);
    const smile=smooth(t,.14,.83);
    const envelope=root.LingfoNightBusMouth||[],frame=(t-.67)*30;
    const ix=Math.floor(frame),v=i=>envelope[i]||0;
    const talk=7.8*mix(v(ix),v(ix+1),frame-ix);
    const corner=-25-3.4*smile;
    path('M-18 '+corner+'Q-7 -29 -2 -26Q3 -29 16 '+corner+'Q-3 '+(-17+talk)+' -18 '+corner,'#753f39');
    path('M-17 '+corner+'Q-4 -23 16 '+corner+'Q1 '+(-23+talk*1.37)+' -17 '+corner,'#251517','#40201c',1);
    beam(-7,-21+talk*.48,2,-21+talk*.48,1.3,'#d7978280');
    c.fillStyle=grad(0,-114,0,-46,'#070a0dc9','#1d1d215e','#26171005');c.fillRect(-60,-130,120,89);
    c.restore();
    path('M-48-105Q-48-73-38-47Q-49-81-34-109M38-120Q42-90 34-55Q55-94 54-103','#191918');
    path('M-44-105Q-48-72-39-42M-40-116Q-34-121-21-126',null,'#a99b836b',1.2);
    path('M-46-67Q-63-120-14-140L46-128L44-77Q39-102 11-106Q-8-99-36-96Z',grad(-51,-112,42,-90,'#272727','#141518','#292823'));
    path('M-45-62Q-42-105-3-112M-44-82Q-43-110-6-116M34-111Q43-99 40-77M1-110Q-8-99-37-92',null,'#9b938055',1.3);
    c.restore();
   }
   if(face>.67){
    c.save();c.globalAlpha*=smooth(face,.67,.89);
    path('M-51-116Q-58-56-38-25Q0-5 35-24Q57-55 51-111Z',grad(-53,-84,46,-45,'#292a29','#121719','#242323'));
    path('M-46-72Q-40-40-18-28M-36-65Q-32-42-15-31M39-70Q36-42 16-32',null,'#a3998054',1.3);c.restore()
   }
   c.restore();
   if(away<1){
    c.save();c.globalAlpha*=1-away;
    path('M-57-735L-26-730Q-12-712 22-707L55-735L65-703Q20-675-16-674Z',grad(-53,-736,13,-681,'#4a4844','#2c2927','#14181a'),'#504a3e',1.5);
    path('M45-740Q12-714-51-706L-46-681Q29-691 61-715L57-738Z',grad(-50,-700,55,-708,'#292b2a','#46413b','#1c2022'),'#575043',1.6);
    path('M-45-697Q6-707 44-731M-36-689Q-4-693 21-704',null,'#8b806961',1.4);
    path('M-10-660Q-50-587-85-552M-26-642l23 11m-49 30 21 10',null,'#4c4335',2);c.restore();
   }
   if(away>0){
    c.save();c.globalAlpha*=away;
    path('M-60-728Q-3-693 57-731L76-701Q8-650-73-701Z',grad(-54,-735,44,-684,'#24282a','#34342f','#181c1d'),'#504d42',1.5);c.restore()
   }
   const slope=.012*sin(t*1.55)+.035*swing+.061*side-.092;
   const poleX=hand+9, poleTop=poleX+385*slope;
   if(away>.5){
    beam(poleX,-694,poleTop,-960,6,'#181812');beam(poleX-1,-702,poleTop-1,-960,1.3,'#70583e');
   }
   if(away<.8){
    beam(poleX,-445,poleTop,-963,8,'#100f0c');beam(poleX+3,-445,poleTop+3,-963,1.7,'#967658');
    const arm=grad(hand,-577,hand+39,-463,'#242a29','#151a1e','#090e12');
    c.save();c.globalAlpha*=1-away;
    path('M'+(shoulder-24)+' -656Q'+(shoulder+33)+' -582 '+(shoulder+18)+' -439Q'+(hand+17)+' -413 '+(hand-13)+' -480L'+(hand+11)+' -523L'+(shoulder-29)+' -540Z',arm,'#383730',2);
    path('M'+(hand-16)+' -470l42 -26 12 20-47 24Z','#403f39','#80735e',1.5);
    c.translate(hand,palmY);path('M-18 6Q-20-29-8-25L13-20L25-6L20 17L-6 18Z','#543f32','#73614d',2);
    for(let i=0;i<4;i++){
     c.save();c.translate(1,-14+i*7);c.rotate(.12);
     path('M-12 0Q-10-6 10-4Q24-4 20 1L13 4H-9Z',grad(0,-4,0,4,'#b1947c','#776050','#46382e'),'#37291f',.74);c.restore();
    }
    path('M-17-5Q-21-13-15-17L-2-27Q5-26 2-21L-4-13Q2-7-9 6Z','#8d7360','#604d40',1.1);
    c.restore();
   }
   // Underside shades the eyes. Separate ribs rotate with the canopy, not the coat.
   c.save();c.translate(poleTop*.42,-932-39*smooth(t,-.04,.69)+10*away+2*sin(t*2.1));c.rotate(slope);
   const rim=grad(0,36,0,176,'#0b0e12','#0c1013','#252323');
   path('M-336 101Q-28 195 336 101Q102-63-146-4Z',rim,'#51483b',2);
   for(let j=-5;j<=5;j++)beam(poleTop*.58,34,j*63,136-.92*j*j,2,'#5d504044');
   const shade=grad(-58,-71,43,125,'#586165','#303937','#1c282a','#111818');
   for(let i=0;i<10;i++){
    const a=PI*(i/10),b=PI*((i+1)/10);
    const rimX=u=>-336*cos(u),rimY=u=>98+31*sin(u)-12*away;
    const X=rimX(a),Y=rimY(a),A=rimX(b),B=rimY(b);
    const panel='M0-67Q'+(X*.82)+' -23 '+X+' '+Y+'Q'+((X+A)/2)+' '+((Y+B)/2-15)+' '+A+' '+B+'Q'+(A*.82)+' -23 0 -67';
    path(panel,shade,'#475151',1.1);
    path(panel,'rgba(2,7,9,'+(.1+.065*sin(i*1.3+turn*4))+')');
    beam(X,Y,X+1,Y+5,2,'#847053');
    c.save();c.clip(new Path2D(panel));
    for(let k=0;k<12;k++){
     const q=.3+.69*((k*.618+i*.11)%1);
     const px=mix(X,A,.16+.67*((k*.42+i*.61)%1))*q,py=-60+q*(Y+50);
     beam(px,py,px+px*.028,py+3.2,.94,'#acbfbb49');
    }
    c.restore();
    const drip=(t*2.6+i*1.715)%1;
    if(drip>0&&drip<.25)beam(X,Y+6+drip*120,X-.5,Y+10+drip*120,1.23,'#adc3cf80');
   }
   beam(0,-67,0,-78,5,'#161715');
   path('M-333 95Q-252-30 0-67Q226-36 334 96',null,'#95857388',2.3);
   c.restore();
   c.restore();
  }
  function paint(t,live){
   const w=stage.clientWidth,h=stage.clientHeight;
   if(!w||!h)return;
   const ratio=min(1.2,1280/max(w,h),root.devicePixelRatio||1);
   const a=Math.round(w*ratio),b=Math.round(h*ratio);
   if(lastTime===t&&a===W&&b===H)return;
   lastTime=t;
   if(a!==W||b!==H){canvas.width=W=a;canvas.height=H=b;short=min(1,W/H);F=min(H*.84,W*.59)}
   if(!canvas.parentNode)stage.append(canvas);
   c.clearRect(0,0,W,H);c.save();
   const fade=live?smooth(t,37.25,39.11):0;
   canvas.style.opacity=String(1-fade);
   c.fillStyle='#080d12';c.fillRect(0,0,W,H);
   if(t<28.9)cab(t-21.9);
   else {
    const u=t-28.9,p=max(0,u-6),depth=1/(1+.22*min(p,2.52));
    const turn=smooth(u,5.56,6.64),wide=u>=6;
    const drift=wide?max(W*.57,H)*(-.048+.041*smooth(p,0,2.58)):.045*short*W;
    const ground=wide?H*(.765-.073*smooth(p,0,2.66)):H*1.765;
    const height=wide?H*.582*depth:min(H*1.665,W*2.52);
    outside(t,0,wide?1:1.19,wide?0:-.037*W,wide?0:.04*H);
    const y=wide?ground:min(ground,H*.098+height);
    pool(W*.5+drift,y-height*.57,height*.59,height*.56,'#b4b0a446');
    keeper(u,W*.5+drift,y,height,turn,1-smooth(p,1.79,3.03));
    if(wide){
     const mist=smooth(p,.21,3.4);
     pool(W*(.54-.023*p),H*.585,H*.53,H*.207,'rgba(140,154,159,'+(.61*mist)+')');
     pool(W*.51,H*.69,H*.4,H*.091,'rgba(166,178,179,'+(.55*mist)+')');
    }
    rain(t,.11);
   }
   const vignette=c.createRadialGradient(W*.5,H*.48,min(W,H)*.24,W*.5,H*.46,Math.hypot(W,H)*.53);
   vignette.addColorStop(0,'transparent');vignette.addColorStop(1,'#05090bb8');
   c.fillStyle=vignette;c.fillRect(0,0,W,H);c.restore();
  }
  return {paint};
 }
 root.LingfoBusStage={create,pose};
})(globalThis);
