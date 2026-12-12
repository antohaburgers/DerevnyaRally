// Geometry in vehicle space (+Z forward). Build once, batch by material.
// Animated lights, wheels, removable accessories and bumpers remain separate.
export function nivaDetail(mesh, cube, radius) {
 const groups = {};
 function vertex(key, p, n) {
  const b = groups[key] ??= {v:[],n:[]};
  b.v.push(...p);
  b.n.push(...n);
 }
 function box(key,x,y,z,w,h,d,angle=0) {
  const c=Math.cos(angle),s=Math.sin(angle);
  for(let i=0;i<cube.rawV.length;i+=3){
   const u=cube.rawV[i+1]*h,v=cube.rawV[i+2]*d;
   const a=cube.rawN[i+1],b=cube.rawN[i+2];
   vertex(key,[x+w*cube.rawV[i],y+c*u-s*v,z+s*u+c*v],[cube.rawN[i],c*a-s*b,s*a+c*b]);
  }
 }
 // Revolve a cross-section around the wheel axle. Both faces are modelled
 // because the same wheel mesh is used on the left and right.
 function lathe(key,profile,side=1,cy=0,cz=0,segments=32){
  for(let i=1;i<profile.length;i++){
   const [x0,r0]=profile[i-1],[x1,r1]=profile[i];
   const length=Math.hypot(x1-x0,r1-r0);
   for(let j=0;j<segments;j++){
    for(const [a,b] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){
     const theta=(j+b)*Math.PI*2/segments,c=Math.cos(theta),s=Math.sin(theta);
     const r=a?r1:r0;
     vertex(key,[side*(a?x1:x0),cy+c*r,cz+s*r],
       [side*(r0-r1)/length,(x1-x0)*c/length,(x1-x0)*s/length]);
    }
   }
  }
 }
 for(const side of [-1,1]){
  lathe('tyre',[[0,radius-.009],[.076,radius-.009],[.105,radius-.022],
   [.12,radius-.059],[.124,.303],[.119,.247],[.106,.215]],side);
  lathe('steel',[[.10,.236],[.128,.237],[.13,.221],[.097,.203],
   [.104,.157],[.135,.109],[.132,.063],[.136,0]],side);
  lathe('insert',[[.132,.067],[.161,.057],[.163,0]],side,0,0,16);
  for(let i=0;i<10;i++){
   const a=i*Math.PI/5;
   lathe('insert',[[.111,.032],[.114,0]],side,.172*Math.cos(a),.172*Math.sin(a),10);
   if(i%2===0)lathe('insert',[[.134,.014],[.151,.014],[.151,0]],side,.089*Math.cos(a),.089*Math.sin(a),6);
  }
  for(const offroad of [false,true]){
   const count=offroad?24:36;
   for(let i=0;i<count;i++){
    const a=2*Math.PI*(i+(side>0?.38:0))/count;
    const r=radius-(offroad?.015:.012);
    box(offroad?'lug':'rib',side*(offroad?.069:.056),Math.cos(a)*r,Math.sin(a)*r,
     offroad?.124:.099,offroad?.047:.026,offroad?.065:.048,a);
   }
  }
  // Folded wheel arch lip, with a return towards the inner wing.
  for(const center of [-1.1,1.1]){
   const profile=[[.833,.544],[.867,.521],[.876,.498],[.807,.498]];
   for(let k=1;k<profile.length;k++){
    const [x0,r0]=profile[k-1],[x1,r1]=profile[k],len=Math.hypot(x1-x0,r1-r0);
    for(let i=0;i<20;i++)for(const [a,b] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){
     const ang=.18+(i+b)*(Math.PI-.36)/20,c=Math.cos(ang),s=Math.sin(ang),r=a?r1:r0;
     vertex('lip',[side*(a?x1:x0),.44+r*s,center+r*c],
      [side*(r0-r1)/len,(x1-x0)*s/len,(x1-x0)*c/len]);
    }
   }
  }
  box('trim',side*.806,.418,-1.62,.26,.337,.027,.12);
  box('trim',side*.846,.548,0,.033,.06,1.17);
  box('trim',side*.846,1.098,-.04,.014,.017,3.54);
  box('trim',side*.846,.815,-.46,.014,.515,.013);
  box('trim',side*.846,.809,.575,.014,.51,.013);
  box('trim',side*.853,1.004,-.276,.025,.054,.184);
  box('metal',side*.869,1.015,-.276,.023,.024,.164);
  box('trim',side*.85,1.2,.505,.15,.046,.066);
  box('trim',side*.938,1.263,.51,.182,.148,.085);
  box('mirror',side*.938,1.263,.464,.154,.118,.012);
  // Rear corner stacks, separate lenses for brakes and reversing.
  const x=side*.716;
  box('trim',x,.898,-1.839,.168,.406,.045);
  box('amber',x,1.041,-1.868,.137,.077,.022);
  box('stop',x,.942,-1.868,.137,.102,.022);
  box('reverse',x,.853,-1.868,.137,.057,.022);
  box('red',x,.763,-1.868,.137,.097,.022);
  box('trim',side*.598,.904,-1.839,.014,.398,.018);
  box('trim',side*.655,1.113,1.839,.298,.092,.032);
  box('amber',side*.725,1.115,1.861,.137,.065,.021);
  box('white',side*.582,1.115,1.861,.135,.065,.021);
  box('amber',side*.849,1.059,1.03,.026,.05,.106);
 }
 // The hatch heater strips share a single draw and are omitted on cargo cabs.
 for(let i=0;i<6;i++){
  const y=1.285+i*.052;
  box('heater',0,y,-1.81+(y-1.085)*.38/.615-.019,1.255,.004,.004);
 }
 box('trim',0,.72,-1.841,1.2,.014,.02);
 box('trim',0,1.012,-1.851,.47,.062,.047);
 box('metal',0,1.022,-1.88,.30,.015,.013);
 box('trim',0,.871,-1.852,.554,.14,.026);
 box('white',0,.871,-1.872,.527,.114,.014);
 // Raised registration digits, seen from behind.
 const digits=['111001111100111','010110010010111','111001111100111','010110010010111','101101111001001'];
 for(let i=0;i<digits.length;i++)for(let j=0;j<15;j++)if(digits[i][j]==='1')
  for(const front of [false,true]){
   const x=.144-i*.072-(j%3-1)*.015;
   box('trim',front?-x:x,(front?.68:.903)-Math.floor(j/3)*.016,front?2.002:-1.882,.015,.016,.005);
  }
 box('trim',0,.913,1.849,1.597,.324,.033);
 for(let i=0;i<6;i++)box('slats',0,.789+i*.047,1.88,.938,.023,.045);
 for(let i=-3;i<=3;i++)box('trim',i*.123,.906,1.87,.018,.275,.018);
 box('metal',0,.922,1.91,.083,.115,.025);
 box('trim',0,.922,1.926,.056,.091,.012);
 box('metal',0,.909,1.935,.038,.016,.008);
 return Object.fromEntries(Object.entries(groups).map(([k,b])=>[k,mesh(b.v,b.n)]));
}
