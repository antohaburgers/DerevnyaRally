import {wheelTrails} from './wheel-trails.js?v=074';
import {nivaDetail} from './niva-detail.js?v=074';
import {StadiumWorld,CowStadium,STADIUM_CONFIG} from './cow-stadium.js?v=067';
import {ExpeditionWorld} from './expedition-world.js?v=061';
import {ExpeditionSession,drawExpeditionMap} from './expedition-session.js?v=061';
import {LabelLayout} from './race-labels.js?v=028';
import {bindDynamicSteering,GamepadInput} from './qol-controls.js?v=068';
import {GameplayClock,RenderScale,Profiler} from './performance.js?v=028';
let boundShape=null;
const profiler=new Profiler((globalThis.location?.search||'').includes('debug')),renderScale=new RenderScale(),gameplayClock=new GameplayClock(),environmentClock=new GameplayClock(25);
import {buildSprint} from './sprint-world.js?v=070';
import {RaceDecor,RACE_DECOR_CONFIG} from './race-decor.js?v=062';
import {buildCircuit,CIRCUIT_CONFIG} from './circuit-world.js?v=028';
import {GAME_MODE,VillageCup,isRaceMode,isOffroadSprint,RACE_CONFIG} from './race.js?v=073';
import {Environment,RainField,ENVIRONMENT_CONFIG} from './environment.js?v=028';
import {Farmers} from './farmers.js?v=028';
import {Animals} from './animals.js?v=063';
import {MusicPlayer} from './music.js?v=064';
import {SafeCheckpoints,CHECKPOINT_CONFIG} from './checkpoints.js?v=028';
import {randomSeed,initialSeed} from './random-seed.js?v=028';
import {fuelRate,RunState} from './run-state.js?v=073';
import {Pickups,PICKUP_CONFIG} from './pickups.js?v=028';
import {EventAudio} from './event-audio.js?v=055';
import {Traffic} from './traffic.js?v=028';
import {npcGeometry,NPC_COLORS} from './npc-models.js?v=028';
import {fieldTone,BIOME_CONFIG} from './biomes.js?v=028';
import {PropCollisions} from './props.js?v=028';
import {VehicleFeedback} from './feedback.js?v=074';
import {TreeCollisions,TREE_CONFIG} from './trees.js?v=028';
import {bindThrottle} from './controls.js?v=028';
import {HoodCamera,CAMERA_CONFIG} from './cameras.js?v=028';
import {RoadWorld,ROAD_CONFIG,asphaltBlend} from './road-world.js?v=068';
import {VisualCar} from './visual-car.js?v=028';
import {PAINTS,STOCK_BUILD,SUSPENSION_KITS,SPRING_TUNES,suspensionConfig,loadBuild,saveBuild,tireSurface,boostLevel} from './garage.js?v=073';
import {createLiveryRenderer} from './livery-renderer.js?v=033';
import {LIVERY_CATALOG,liveryAsset} from './livery-system.js?v=033';
import {OffroadVehicle,CAR_CONFIG,rotate} from './physics.js?v=072';
import {EngineAudio} from './engine-audio.js?v=037';
const canvas=document.querySelector('canvas'),canvasHome=canvas.parentNode,canvasAnchor=canvas.nextSibling,gl=canvas.getContext('webgl',{antialias:true,alpha:false});if(!gl){document.querySelector('#error').hidden=false;document.querySelector('#error').textContent='WebGL недоступен. Открой сайт в Safari или Chrome.';throw Error('WebGL unavailable');}
function shader(type,src){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s;}
const fragmentPrecision=gl.getShaderPrecisionFormat?.(gl.FRAGMENT_SHADER,gl.HIGH_FLOAT)?.precision>0?'highp':'mediump';
const program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,`attribute vec3 p;attribute vec3 n;attribute vec4 t;varying vec3 ground;varying vec4 roadUV;uniform mat4 mvp;uniform mat4 model;uniform vec3 eye;varying float light;varying float fog;varying vec3 worldPosition;varying vec3 faceNormal;varying vec3 viewRay;void main(){worldPosition=(model*vec4(p,1.)).xyz;ground=p;roadUV=t;viewRay=eye-worldPosition;faceNormal=normalize(mat3(model)*n);light=.63+.42*max(dot(normalize(mat3(model)*n),normalize(vec3(-.5,1.,.3))),0.);gl_Position=mvp*vec4(p,1.);fog=distance((model*vec4(p,1.)).xyz,eye);}`));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,`precision ${fragmentPrecision} float;uniform vec3 color;uniform float style;uniform vec3 mudZones;uniform vec4 redZones;varying vec3 ground;varying vec4 roadUV;varying float light;varying float fog;varying vec3 worldPosition;varying vec3 faceNormal;varying vec3 viewRay;uniform vec3 skyFog;uniform vec3 daylightColor;uniform vec3 headOrigin;uniform vec3 headDirection;uniform float ambientLevel;uniform float wetness;uniform float headlights;uniform float emissive;uniform float headRange;uniform vec2 fogLimits;uniform vec4 npcHead0;uniform vec4 npcHead1;uniform vec3 npcDirection0;uniform vec3 npcDirection1;
uniform sampler2D noiseTile;
uniform vec4 shadowPose;
uniform float phase;
float noise(vec2 p){return texture2D(noiseTile,(p+.5)/256.).r;}
float npcBeam(vec4 head,vec3 direction){vec3 delta=worldPosition-head.xyz;float ahead=dot(delta,direction);vec3 off=delta-direction*ahead;float spread=1.+max(0.,ahead)*.38;return head.w*smoothstep(0.,2.,ahead)*(1.-smoothstep(42.,75.,ahead))*(1.-smoothstep(spread*.6,spread,length(off.xz)))*(1.-smoothstep(3.,9.,abs(off.y)));}
void main(){vec3 c=color;float dirtOpacity=1.;
vec3 viewDir=normalize(viewRay);
if(style< -.5&&style> -1.5){
 float side=abs(roadUV.x);
 float block=smoothstep(.22,.37,abs(fract(roadUV.y*6.+side*.34)-.5));
 float fade=1.-smoothstep(4.,8.,phase-roadUV.z);
 dirtOpacity=fade*roadUV.w*(1.-smoothstep(.72,1.,side))*(.64+.36*block);
}
if(style< -2.5){
 vec3 N=normalize(faceNormal);
 vec3 refl=reflect(-viewDir,N);
 float incidence=1.-min(1.,abs(dot(viewDir,N)));
 float fres=incidence*incidence;
 float ridge=.04+.12*noise(refl.xz*12.);
 float altitude=smoothstep(ridge-.06,ridge+.05,refl.y);
 vec3 env=mix(vec3(.09,.135,.105),mix(vec3(.82,.88,.90),vec3(.23,.40,.56),max(refl.y,0.)),altitude);
 float glint=pow(max(0.,dot(refl,normalize(vec3(-.5,1.,.3)))),45.);
 if(style> -3.5){
  c=mix(c,env,.10+.29*fres)+vec3(1.,.96,.81)*glint*.32;
  c*=.78+.22*smoothstep(.46,1.15,ground.y);
 }else if(style> -4.5){
  c=mix(vec3(.045,.088,.10),env,.22+.38*fres+.14*smoothstep(1.18,1.68,ground.y));
  c+=.5*glint;
 }else c=mix(color,env,.47)+.48*glint;
}
if(style< -1.5&&style> -2.5){
 // Body-local UV: stable muddy spatter independent of camera, wheel spin and world shift.
 // Three separate levels — sills, doors, roof — supplied by current wet-terrain exposure.
 float lower=mix(mudZones.x,mudZones.y,smoothstep(.58,1.29,ground.y));
 float level=mix(lower,mudZones.z,smoothstep(1.28,1.76,ground.y));
 vec2 uv=ground.xz+vec2(ground.y*.91,ground.y*.38);
 float clouds=noise(uv*7.2+vec2(5.1,13.7));
 float freckles=noise(uv*27.0+vec2(17.1,4.3));
 float runoff=noise(vec2(ground.x*12.+ground.z*8.,ground.y*1.6));
 float vertical=1.-smoothstep(.52,1.75,ground.y);
 float splash=smoothstep(.34,.67,clouds*.68+freckles*.32);
 float wheelSpray=(1.-smoothstep(.18,.84,abs(abs(ground.z)-1.12)))*vertical;
 float dots=smoothstep(.72,.87,noise(uv*83.));
 splash+=wheelSpray*(.29+.51*dots)+.42*dots;
 float streak=smoothstep(.48,.72,runoff)*vertical;
 dirtOpacity=clamp(sqrt(max(0.,level))*(.13+.73*splash+.20*streak),0.,.88);
 c=mix(color,vec3(.23,.20,.13),smoothstep(.50,.90,clouds)*.58);
 float longitudinal=smoothstep(.35,1.25,abs(ground.z));
 float redLevel=mix(ground.x<0.?redZones.z:redZones.w,ground.z>0.?redZones.x:redZones.y,longitudinal);
 vec2 redUV=uv*vec2(1.17,.91)+vec2(23.,9.);
 float redCloud=noise(redUV*8.5),redFreckle=noise(redUV*34.);
 float redSplash=smoothstep(.43,.76,redCloud*.76+redFreckle*.24);
 float redAlpha=clamp(redLevel*(redSplash*.78+smoothstep(.79,.93,redFreckle)*.35),0.,.93);
 c=mix(c,mix(vec3(.64,.035,.018),vec3(.91,.09,.035),redCloud),redAlpha/max(.001,redAlpha+dirtOpacity*(1.-redAlpha)));
 dirtOpacity=redAlpha+dirtOpacity*(1.-redAlpha);
 if(dirtOpacity<.018)discard;
}
if(style>0.){
 vec2 uv=roadUV.xy;
 float broad=noise(uv*.1875),grain=noise(uv*2.);
 c*=.84+.19*broad+.12*grain;
 if(style<2.5|| (style>5.5&&style<6.5)){
  float mud=step(1.5,style)*(1.-step(5.5,style));
  float tar=step(5.5,style)*roadUV.w;
  float speck=noise(uv*46.);
  float sand=noise(uv*13.);
  float drag=noise(uv*vec2(.625,6.));
  float grit=.52*sand+.48*speck;
  float offset=abs(uv.y+.21*(broad-.5)+.07*(grain-.5));
  float lane=abs(offset-.86);
  float track=1.-smoothstep(.085,.245,lane+.085*(grit-.5));
  float twin=(1.-smoothstep(.07,.24,abs(offset-1.6)))*smoothstep(.36,.8,broad);
  float bank=smoothstep(.15,.23,lane)*(1.-smoothstep(.23,.36,lane));
  float edge=smoothstep(.76,1.04,abs(roadUV.z)+.19*(grain-.5)+.28*(grit-.5));
  float imprint=(1.-smoothstep(.05,.4,abs(fract(uv.x*6.+abs(offset-.86)*2.8)-.5)))*(1.-smoothstep(5.,21.,fog));
  vec3 soil=mix(vec3(.64,.53,.395),color,mud);
  soil*=.58+.29*broad+.24*grain+.16*drag+.19*(sand-.5)+.26*(speck-.5);
  soil*=1.-(track+.54*twin)*(.28+.14*mud+.12*imprint)+.13*bank;
  soil+=vec3(.11,.092,.068)*smoothstep(.72,.93,grit);
  float damp=clamp(wetness+.73*mud,0.,1.);
  float puddle=smoothstep(.49,.67,broad*.55+drag*.24+track*.3+grain*.12)*damp;
  vec3 asphalt=color*(.71+.20*broad+.11*grain+.16*sand+.10*speck-.06*track);
  asphalt*=1.-.24*(1.-smoothstep(.0,.034,abs(noise(uv*.625)+.095*(sand-.5)-.50)));
  c=mix(soil,asphalt,tar);
  c=mix(c,vec3(.38,.39,.215)*(.61+.66*grain+.17*sand),edge*(1.-.5*tar));
  float grazing=1.-clamp(abs(viewDir.y),0.,1.);
  c=mix(c,skyFog,puddle*(.08+.54*grazing*grazing));
 }else if(style<3.5)c*=.92+.08*sin(uv.x*13.);
 else if(style<4.5){
  float waves=noise(uv*vec2(4.,.75)+vec2(phase*.42,0.))-.5;
  float ripple=noise(uv*vec2(14.,2.)-vec2(phase*.23,0.))-.5;
  float fres=1.-abs(viewDir.y);
  c=mix(vec3(.25,.235,.17),skyFog,.17+.62*fres*fres+.18*waves+.12*ripple);
  vec3 reflected=reflect(-viewDir,normalize(vec3(waves*.19,1.,ripple*.17)));
  c+=vec3(.72,.61,.41)*pow(max(0.,dot(reflected,normalize(vec3(-.5,1.,.3)))),52.);
 }else if(style<5.5){
  float patch=noise(uv*vec2(.0625,.125))*.65+noise(uv*vec2(.25,.1875))*.35;
  vec3 forest=mix(vec3(.22,.31,.16),vec3(.45,.48,.26),patch);
  vec3 field=mix(vec3(.42,.49,.25),vec3(.71,.61,.35),patch);
  c=mix(forest,field,roadUV.w)*(.69+.31*grain+.29*noise(uv*9.));
  float verge=1.-smoothstep(1.,1.45,abs(roadUV.z)+.19*(grain-.5));
  c=mix(c,vec3(.38,.39,.215)*(.61+.66*grain),verge);
 }
if(style>6.5)c=color*(.74+.20*broad);if(style>7.5&&style<8.5){
 // Hand-painted, low-poly woodland stone: facets, slate seams, olive moss.
 float strata=noise(uv*vec2(.34,.61)+vec2(7.,3.));
 float face=smoothstep(.34,.69,strata);
 vec3 lightRock=color*vec3(1.13,1.09,1.00);
 vec3 darkRock=color*vec3(.77,.80,.78);
 c=mix(darkRock,lightRock,face);
 float chisel=noise(uv*vec2(1.25,.88)+vec2(4.,1.));
 c*=.89+.17*chisel;
 float seam=1.-smoothstep(.035,.14,abs(noise(uv*.39+vec2(17.,5.))-.50));
 c*=1.-.19*seam;
 float moss=smoothstep(.70,.92,noise(uv*.24+vec2(11.,8.)))*.18;
 c=mix(c,vec3(.32,.39,.29),moss);
}
 vec2 d=worldPosition.xz-shadowPose.xy;
 vec2 local=mat2(shadowPose.z,shadowPose.w,-shadowPose.w,shadowPose.z)*d;
 vec2 outside=max(abs(local-vec2(.16,-.1))-vec2(.68,1.54),vec2(0.));
 c*=.40+.60*smoothstep(0.,.49,dot(outside,outside));
}float ahead=dot(worldPosition-headOrigin,headDirection);vec3 off=worldPosition-headOrigin-headDirection*ahead;float spread=1.0+max(0.,ahead)*.40;float beam=headlights*smoothstep(0.,1.5,ahead)*(1.-smoothstep(headRange*.724,headRange,ahead))*(1.-smoothstep(spread*.72,spread,length(off.xz)))*(1.-smoothstep(3.,11.,abs(off.y)));if(style>0.&&(style<7.5||(style>7.5&&style<8.5)))c*=1.-wetness*.32;vec3 lit=c*light*daylightColor*ambientLevel+vec3(1.,.91,.69)*c*beam*(.9-.55*ambientLevel);lit+=vec3(1.,.92,.73)*c*(npcBeam(npcHead0,npcDirection0)+npcBeam(npcHead1,npcDirection1))*.36;lit=max(lit,c*emissive);gl_FragColor=vec4(mix(lit,skyFog,smoothstep(fogLimits.x,fogLimits.y,fog)),dirtOpacity);}`));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));gl.useProgram(program);boundShape=null;const bodyLivery=createLiveryRenderer(gl,shader);const loc={};for(const k of ['mvp','model','noiseTile','shadowPose','phase','color','eye','style','mudZones','redZones','skyFog','daylightColor','headOrigin','headDirection','ambientLevel','wetness','headlights','emissive','headRange','fogLimits','npcHead0','npcHead1','npcDirection0','npcDirection1'])loc[k]=gl.getUniformLocation(program,k);for(const k of ['p','n','t'])loc[k]=gl.getAttribLocation(program,k);
// A single 64 KiB repeatable noise field. Mipmaps filter gravel at distance.
const field=gl.createTexture(),samples=new Uint8Array(256*256);
let fieldSeed=21214;
for(let i=0;i<samples.length;i++){
 fieldSeed=(Math.imul(fieldSeed,1664525)+1013904223)>>>0;
 samples[i]=fieldSeed>>>24;
}
gl.activeTexture(gl.TEXTURE1);
gl.bindTexture(gl.TEXTURE_2D,field);
gl.texImage2D(gl.TEXTURE_2D,0,gl.LUMINANCE,256,256,0,gl.LUMINANCE,gl.UNSIGNED_BYTE,samples);
gl.generateMipmap(gl.TEXTURE_2D);
gl.uniform1i(loc.noiseTile,1);
gl.activeTexture(gl.TEXTURE0);
function mul(a,b,o=new Float32Array(16)){o.fill(0);for(let c=0;c<4;c++)for(let r=0;r<4;r++)for(let k=0;k<4;k++)o[c*4+r]+=a[k*4+r]*b[c*4+k];return o;}
function matrix(x,y,z,sx,sy,sz,a=0){const c=Math.cos(a),s=Math.sin(a);return new Float32Array([c*sx,0,-s*sx,0,0,sy,0,0,s*sz,0,c*sz,0,x,y,z,1]);}
function norm(v){const d=Math.hypot(...v)||1;return v.map(x=>x/d);}function cross(a,b){return[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];}function dot(a,b){return a.reduce((s,v,i)=>s+v*b[i],0);}function view(e,t,up=[0,1,0]){const z=norm(e.map((v,i)=>v-t[i])),x=norm(cross(up,z)),y=cross(z,x);return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,e),-dot(y,e),-dot(z,e),1]);}
function mesh(v,n,t=new Array(v.length/3*4).fill(0)){function buf(data){const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STATIC_DRAW);return b;}return{p:buf(v),n:buf(n),t:buf(t),count:v.length/3,rawV:v,rawN:n};}
const v=[],n=[];for(let axis=0;axis<3;axis++)for(const sign of [-1,1]){const corners=[];for(const [u,w] of [[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5]]){const p=[0,0,0];p[axis]=sign*.5;p[(axis+1)%3]=u;p[(axis+2)%3]=w;corners.push(p);}const normal=[0,0,0];normal[axis]=sign;for(const i of [0,1,2,0,2,3]){v.push(...corners[i]);n.push(...normal);}}const cube=mesh(v,n);
const rv=[],rn=[];for(let i=0;i<12;i++){const a=i*Math.PI/6,b=(i+1)*Math.PI/6;const points=[[Math.cos(a)*.5,-.5,Math.sin(a)*.5],[Math.cos(b)*.5,-.5,Math.sin(b)*.5],[Math.cos(b)*.5,.5,Math.sin(b)*.5],[Math.cos(a)*.5,.5,Math.sin(a)*.5]];for(const j of [0,1,2,0,2,3]){rv.push(...points[j]);rn.push(Math.cos((a+b)/2),0,Math.sin((a+b)/2));}for(const y of [-.5,.5])for(const p of [[0,y,0],[Math.cos(a)*.5,y,Math.sin(a)*.5],[Math.cos(b)*.5,y,Math.sin(b)*.5]]){rv.push(...p);rn.push(0,Math.sign(y),0);}}const cylinder=mesh(rv,rn);
const drawMVP=new Float32Array(16);let lampEmission=0;let pv;function draw(shape,m,col,style=0,emissive=0){gl.uniform1f(loc.emissive,Math.max(emissive,lampEmission));gl.uniform1f(loc.style,style);if(boundShape!==shape){boundShape=shape;for(const k of ['p','n','t']){gl.bindBuffer(gl.ARRAY_BUFFER,shape[k]);gl.vertexAttribPointer(loc[k],k==='t'?4:3,gl.FLOAT,false,0,0);gl.enableVertexAttribArray(loc[k]);}}gl.uniformMatrix4fv(loc.model,false,m);gl.uniformMatrix4fv(loc.mvp,false,mul(pv,m,drawMVP));gl.uniform3fv(loc.color,col);profiler.drawCalls++;gl.drawArrays(gl.TRIANGLES,0,shape.count);}
// A bounded rolling corridor replaces the finite polygon.
const parameters=new URLSearchParams(globalThis.location?.search||''),debug=parameters.has('debug'),seed=initialSeed(parameters),environment=new Environment(seed),rain=new RainField(seed),originalWorld=new RoadWorld(seed,environment);let world=originalWorld,expeditionSession=null,savedGarageBuild=null;
const height=(x,z)=>world.height(x,z),groundNormal=(x,z)=>world.normal(x,z),sampleSurface=(x,z)=>tireSurface(world.surface(x,z),(!isRaceMode(gameMode)||isOffroadSprint(gameMode))?garageBuild:null),grip=(x,z)=>sampleSurface(x,z).longitudinalGrip;
let stadium=null;let feedback,collisions,props,traffic,run,pickups,eventAudio,animals,farmers,cup,raceDecor;
let gameMode=GAME_MODE.ENDLESS,menuOpen=true,garageOpen=false,garageMode=GAME_MODE.ENDLESS,garageBuild={...STOCK_BUILD};
function tickGameplay(elapsed,b){if(world.arena){animals.tick(elapsed,b);run.tick(elapsed,b);return;}if(world.openWorld){run?.tick(elapsed,b);expeditionSession?.tick(elapsed);animals?.tick(elapsed,b);farmers?.tick(elapsed,b);return;}if(gameMode===GAME_MODE.ENDLESS)traffic?.tick(elapsed,b);animals?.tick(elapsed,b);farmers?.tick(elapsed,b);if(isRaceMode(gameMode))raceDecor?.tick(elapsed,b);run?.tick(elapsed,b);pickups?.tick(elapsed,b);}
function tickEnvironment(elapsed){environment.update(elapsed);}
const physics=new OffroadVehicle({height,normal:groundNormal,grip,surface:sampleSurface,afterStep:(dt,body)=>{const collisionStamp=profiler.now();collisions?.tick(dt,body);props?.tick(dt,body);profiler.record("collisions",collisionStamp);feedback?.physicsTick(dt,body);gameplayClock.step(dt,body,tickGameplay);environmentClock.step(dt,body,tickEnvironment);}},{...CAR_CONFIG,mapLimit:Infinity}),sound=new EngineAudio(document.querySelector('#sound'),false);sound.button.textContent='ЗВУК ON';const spawn=world.point(world.sections[0],18/world.sections[0].length);physics.reset(spawn.x,spawn.z,spawn.yaw);const visual=new VisualCar(physics);feedback=new VehicleFeedback(world.seed,540);collisions=new TreeCollisions(world,feedback);props=new PropCollisions(world,feedback);traffic=new Traffic(world,feedback);animals=new Animals(world,feedback,traffic);farmers=new Farmers(world,feedback,traffic);let localStore;try{localStore=globalThis.localStorage;}catch{}run=new RunState(feedback,localStore);garageBuild=loadBuild(localStore);run.body=physics;run.mechanical.bind(physics,world.seed);run.expedition.bind(physics,world);run.applyEngine(physics);pickups=new Pickups(world,run,traffic);eventAudio=new EventAudio(sound,feedback);const checkpoints=new SafeCheckpoints(world);checkpoints.reset();let cameraKick=0;feedback.onEvent(e=>{
 if(e.type==='COW_HIT')cameraKick=Math.min(.8,(e.impulse||0)/35000);
 if(e.type==='FOG_LIGHT_BROKEN'&&e.position)feedback.burst(e.position,physics.v,12,'spark');
 if(e.type==='BUMPER_DETACHED'&&e.position)feedback.burst(e.position,physics.v,8,'dust');
});cup=new VillageCup(world,physics,run,feedback,localStore);cup.profiler=profiler;raceDecor=new RaceDecor(world,feedback);const music=new MusicPlayer(sound,[]);music.suspended=true;feedback.onEvent(e=>music.event(e));function unlockAudio(){const ready=sound.start();music.unlock();ready.then(()=>{eventAudio.init();eventAudio.update();music.update();});}document.addEventListener('pointerdown',unlockAudio,{capture:true});document.addEventListener('keydown',unlockAudio,{capture:true});
const chunkSlots=new Map(),freeSlots=[];
function uploadGeometry(vertices,normals,old,uv=new Array(vertices.length/3*4).fill(0)){if(!old)return mesh(vertices,normals,uv);for(const [key,data] of [['p',vertices],['n',normals],['t',uv]]){gl.bindBuffer(gl.ARRAY_BUFFER,old[key]);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STATIC_DRAW);}old.count=vertices.length/3;return old;}
export const VIEW_CONFIG={nearTrees:130,midTrees:260,drawDistance:550,fogStart:300,fogEnd:540};
function sectionDistance(section,pos){if(world.openWorld){const t=section.openTile;return Math.max(0,Math.hypot(t.x0+64-physics.p[0],t.z0+64-physics.p[2])-91);}if(!world.circular)return Math.max(0,section.startDistance-pos,pos-section.startDistance-section.length);const p=world.atDistance(pos),mid=section.nodes[Math.floor(section.nodes.length/2)];return Math.max(0,Math.hypot(mid.x-p.x,mid.z-p.z)-section.length/2);}
function chunkLOD(section,pos){const dist=sectionDistance(section,pos);return dist<VIEW_CONFIG.nearTrees?0:dist<VIEW_CONFIG.midTrees?1:2;}

function buildChunk(section,slot={},lod=0,decorOnly=false){const batches={};function triangle(key,a,b,c){const batch=batches[key]??={v:[],n:[],uv:[]},raw=norm(cross(b.map((x,i)=>x-a[i]),c.map((x,i)=>x-a[i]))),normal=raw[1]<0?raw.map(v=>-v):raw;batch.uv??=new Array(batch.v.length/3*4).fill(0);for(const point of [a,b,c]){batch.v.push(...point);batch.n.push(...normal);batch.uv.push(...(point.uv||[0,0,0,0]));}}
 function at(node,lateral,water=false){const edge=Math.max(0,Math.abs(lateral)-node.width/2),y=node.y+.025*edge+.12*Math.sin(lateral*.2)**2*Math.min(1,edge/5)+world.localHeight(section,node.u,lateral)+(water?world.surfaceAt({section,u:node.u,lateral,width:node.width}).waterDepth-world.submergedRockHeight(section,node.u,lateral):0);const point=[node.x+Math.cos(node.yaw)*lateral-section.entryTransform.x,y+(water?.02:0),node.z-Math.sin(node.yaw)*lateral-section.entryTransform.z];point.uv=[node.s-Math.floor(section.startDistance/4096)*4096,lateral,lateral/(node.width/2),Math.abs(lateral)<=node.width/2&&section.asphalt?(asphaltBlend(section,node.u)):fieldTone(section.biomeProfile,node.s)];return point;}
 if(!decorOnly&&(world.openWorld||world.arena))world.terrainTriangles(section,triangle);
 if(!decorOnly&&!world.openWorld&&!world.arena)for(let i=0;i<section.nodes.length-1;i++){const a=section.nodes[i],b=section.nodes[i+1],fractions=[-1,-.8,-.5,-.3,-.2,0,.2,.3,.5,.8,1],half=(a.width+b.width)/4;
  const rutU=(a.u+b.u)*.5;
  for(const o of section.localFeatures)if(o.shape==='long_rut'&&rutU>=o.startU-.045&&rutU<=o.endU+.045){
   const shift=(o.pathShift||0)+(o.pathWander||0)*(Math.sin(rutU*9+(o.pathPhase||0))-Math.sin(o.pathPhase||0));
   for(const delta of [-.62,-.36,0,.36,.62])fractions.push(Math.max(-.985,Math.min(.985,(o.lateral+shift+delta)/half)));
  }
 for(const o of section.localFeatures)if(o.shape!=='long_rut'&&o.shape!=='river'&&Math.abs((a.u+b.u)/2-o.u)*section.length<o.longRadius*3+1.5)for(const f of [-2,-1,-.5,0,.5,1,2])fractions.push(Math.max(-.99,Math.min(.99,(o.lateral+f*o.radius)/half)));
 const fs=[...new Set(fractions)].sort((x,y)=>x-y),offsets=node=>[...(world.circular||world.finiteRace?[]:[-650]),-96,-48,-20,...(section.type==='FOREST_FORD'?[-18,-16,-14,-12,-10,-8,-7]:[-12,-7]),...fs.map(f=>f*node.width/2),...(section.type==='FOREST_FORD'?[7,8,10,12,14,16,18]:[7,12]),20,48,96,...(world.circular||world.finiteRace?[]:[650])],aa=offsets(a),bb=offsets(b);
 for(let j=0;j<aa.length-1;j++){const lateral=(aa[j]+aa[j+1])/2,inside=Math.abs(lateral)<=a.width/2+.001,key=inside?world.visualMaterial(section,(a.u+b.u)/2,lateral):section.type==='FOREST_FORD'&&world.surfaceAt({section,u:(a.u+b.u)/2,lateral,width:a.width}).waterDepth>.016?'WATER':'GRASS',p=at(a,aa[j]),q=at(a,aa[j+1]),r=at(b,bb[j]),t=at(b,bb[j+1]);triangle(key,p,q,r);triangle(key,q,t,r);if((inside||section.type==='FOREST_FORD')&&world.surfaceAt({section,u:(a.u+b.u)/2,lateral,width:a.width}).waterDepth>.016){triangle('WATER_TOP',at(a,aa[j],true),at(a,aa[j+1],true),at(b,bb[j],true));triangle('WATER_TOP',at(a,aa[j+1],true),at(b,bb[j+1],true),at(b,bb[j],true));}}
 if(section.asphalt&&a.u*section.length>6&&(1-b.u)*section.length>6&&a.s%12<6){const p=at(a,-.07),q=at(a,.07),r=at(b,-.07),t=at(b,.07);for(const pt of [p,q,r,t])pt[1]+=.022;triangle('MARKING',p,q,r);triangle('MARKING',q,t,r);}
 }
 function boxPiece(key,x,y,z,sx,sy,sz,angle=0){const m=matrix(x-section.entryTransform.x,y,z-section.entryTransform.z,sx,sy,sz,angle),batch=batches[key]??={v:[],n:[]};for(let i=0;i<v.length;i+=3){batch.v.push(m[0]*v[i]+m[4]*v[i+1]+m[8]*v[i+2]+m[12],m[1]*v[i]+m[5]*v[i+1]+m[9]*v[i+2]+m[13],m[2]*v[i]+m[6]*v[i+1]+m[10]*v[i+2]+m[14]);batch.n.push(Math.cos(angle)*n[i]+Math.sin(angle)*n[i+2],n[i+1],-Math.sin(angle)*n[i]+Math.cos(angle)*n[i+2]);if(batch.uv)batch.uv.push(0,0,0,0);}}
 function roof(d){const c=Math.cos(d.rotation),s=Math.sin(d.rotation),pt=(x,y,z)=>[d.x+c*x+s*z-section.entryTransform.x,d.y+y,d.z-s*x+c*z-section.entryTransform.z],w=d.width/2+.3,z=d.depth/2+.3,y=d.height,peak=y+1.45;const a=pt(-w,y,-z),b=pt(-w,y,z),c1=pt(0,peak,-z),e=pt(0,peak,z),f=pt(w,y,-z),g=pt(w,y,z);triangle('ROOF'+(d.variant%2),a,b,c1);triangle('ROOF'+(d.variant%2),b,e,c1);triangle('ROOF'+(d.variant%2),c1,e,f);triangle('ROOF'+(d.variant%2),e,g,f);triangle('HOUSE'+(d.variant%2),a,c1,f);triangle('HOUSE'+(d.variant%2),b,g,e);}
 function hay(d){if(d.variant==='square'){boxPiece('HAY',d.x,d.y+d.height/2,d.z,d.width,d.height,d.depth,d.rotation);return;}const c=Math.cos(d.rotation),s=Math.sin(d.rotation),pt=(p)=>[d.x+c*p[0]*d.width+s*p[1]*d.depth-section.entryTransform.x,d.y+d.height/2+p[2]*d.height,d.z-s*p[0]*d.width+c*p[1]*d.depth-section.entryTransform.z];for(let i=0;i<rv.length;i+=9)triangle('HAY',pt(rv.slice(i,i+3)),pt(rv.slice(i+3,i+6)),pt(rv.slice(i+6,i+9)));}
 for(const d of section.decorations){if(d.broken)continue;if(d.kind==='hay'){hay(d);}else if(d.kind==='parked'){continue;}else if(d.kind==='house'){boxPiece('HOUSE'+(d.variant%2),d.x,d.y+d.height/2,d.z,d.width,d.height,d.depth,d.rotation);roof(d);if(lod<2){const c=Math.cos(d.rotation),s=Math.sin(d.rotation);for(const x of [-d.width*.26,d.width*.26])boxPiece('WINDOW',d.x+c*(-d.side)*(d.width/2+.025)+s*x,d.y+1.45,d.z-s*(-d.side)*(d.width/2+.025)+c*x,.06,.80,.68,d.rotation);}}else if(d.kind==='fence'){boxPiece('FENCE',d.x,d.y+.40,d.z,.10,.13,d.width,d.rotation);boxPiece('FENCE',d.x,d.y+.85,d.z,.10,.13,d.width,d.rotation);for(let i=0;i<5;i++){const off=-d.width/2+i*d.width/4;boxPiece('FENCE',d.x+Math.sin(d.rotation)*off,d.y+.56,d.z+Math.cos(d.rotation)*off,.12,1.12,.16,d.rotation);}}else if(d.kind==='sign'){boxPiece('SIGN_POST',d.x,d.y+1.05,d.z,.10,2.1,.10,d.rotation);}else if(d.kind==='tree'){const h=d.scale,key=d.variant===1?'LEAVES_LIGHT':'LEAVES';if(lod===2){const x=d.x-section.entryTransform.x,z=d.z-section.entryTransform.z,base=d.y,top=base+h*1.5;triangle('FOREST_FAR',[x-h*.35,base+h*.35,z],[x,top,z],[x+h*.35,base+h*.35,z]);triangle('FOREST_FAR',[x,base+h*.35,z-h*.35],[x,top,z],[x,base+h*.35,z+h*.35]);}else{boxPiece('TRUNK',d.x,d.y+h/2,d.z,(d.radius||.125)*2,h,(d.radius||.125)*2,d.rotation);canopy(key,d,h);}}else if(lod===0)boxPiece(d.kind==='stone'?'STONE':'LEAVES_LIGHT',d.x,d.y+d.scale*.4,d.z,d.scale,d.scale*.8,d.scale,d.rotation);}


 // All static scenery shares material batches and the existing reusable chunk buffers.
 function canopy(key,d,h){
  const x=d.x-section.entryTransform.x,z=d.z-section.entryTransform.z;
  const sides=lod===0?7:5,tiers=lod===0?3:2;
  for(let j=0;j<tiers;j++){
   const f=j/tiers,y=d.y+h*(.37+.82*f),r=h*(d.variant===1?.4:.34)*(1-.68*f);
   const tip=[x,y+h*(.55+.21/tiers),z],base=[x,y-h*.09,z];
   function edge(i){
    const a=d.rotation+j*.72+i*2*Math.PI/sides;
    const radius=r*(1+.14*Math.sin(3*a));
    return [x+radius*Math.cos(a),y+.036*h*Math.sin(4*a),z+radius*Math.sin(a)];
   }
   let last=edge(0);
   for(let i=1;i<=sides;i++){
    const next=edge(i);
    triangle(key,last,tip,next);
    if(!lod)triangle(key,next,base,last);
    last=next;
   }
  }
 }
 function crown(key,d,h,w){const x=d.x-section.entryTransform.x,z=d.z-section.entryTransform.z,y=d.y;for(const angle of [d.rotation,d.rotation+Math.PI/2]){const c=Math.cos(angle),sn=Math.sin(angle),pt=(u,v)=>[x+c*u,y+v,z-sn*u];triangle(key,pt(-w,.35*h),pt(0,h),pt(w,.35*h));triangle(key,pt(-w*.8,.2*h),pt(0,h*.78),pt(w*.8,.2*h));}}
 for(const d of section.visualDecor||[]){if(d.broken)continue;
  if(d.kind==='raceStake'){boxPiece('RACE_STAKE',d.x,d.y+.65,d.z,.12,1.3,.12);}else if(d.kind==='raceStripe'){boxPiece(d.red?'RACE_RED':'RACE_WHITE',d.x,d.y+1.03,d.z,.12,.30,d.length,d.rotation);}else if(d.kind==='grass'){if(lod>0)continue;const key=['GRASS_LOW','GRASS_FIELD','GRASS_DRY'][d.variant],h=[.20,.48,.85][d.variant]*d.scale,x=d.x-section.entryTransform.x,z=d.z-section.entryTransform.z;for(let j=0;j<3;j++){const a=d.rotation+j*2.1,c=Math.cos(a),sn=Math.sin(a),shift=(j-1)*.13;triangle(key,[x-c*.16+sn*shift,d.y,z+sn*.16+c*shift],[x+sn*.10,d.y+h,z+c*.10],[x+c*.16+sn*shift,d.y,z-sn*.16+c*shift]);}}
  else if(d.kind==='treeFar')crown('FOREST_FAR',d,d.scale*1.6,d.scale*.43);
  else if(d.kind==='treeMiddle'){if(lod===2)crown('FOREST_FAR',d,d.scale*1.5,d.scale*.43);else{boxPiece('TRUNK',d.x,d.y+d.scale*.5,d.z,.25,d.scale,.25,d.rotation);if(d.variant===0)crown('FOREST_MID',d,d.scale*1.6,d.scale*.43);else canopy('FOREST_MID',d,d.scale);}}
  else if(d.kind==='horizon'){const x=d.x-section.entryTransform.x,z=d.z-section.entryTransform.z,w=d.scale*1.7,h=d.scale*.24;for(let j=0;j<12;j++){const left=x-w+j*w/6,right=left+w/6,curve=k=>d.y+h*Math.sin(k*Math.PI/12)**2*(.9+.1*Math.sin(k*.5+d.rotation));triangle('HILLS',[left,d.y,z],[left,curve(j),z],[right,curve(j+1),z]);triangle('HILLS',[left,d.y,z],[right,curve(j+1),z],[right,d.y,z]);}for(let j=0;j<5;j++){const q={...d,x:d.x+(j-2)*d.scale*.46,y:d.y+h*.42,z:d.z+Math.sin(j+d.rotation)*5,rotation:d.rotation};crown('FOREST_FAR',q,5+d.scale*.15,2+d.scale*.06);}}
  else if(lod===2)continue;
  else if(d.kind==='scrub'){boxPiece('SCRUB',d.x,d.y+.25*d.scale,d.z,1.25*d.scale,.55*d.scale,.9*d.scale,d.rotation);if(lod===0)boxPiece('GRASS_DRY',d.x+.25,d.y+.48*d.scale,d.z,.6*d.scale,.4*d.scale,.55*d.scale,d.rotation+.4);}
  else if(lod>0)continue;
  else if(d.kind==='stump'){boxPiece('DEADWOOD',d.x,d.y+.18,d.z,.48,.36,.48,d.rotation);boxPiece('HAY',d.x,d.y+.365,d.z,.40,.015,.4,d.rotation);}
  else if(d.kind==='deadwood'){boxPiece('DEADWOOD',d.x,d.y+.17,d.z,.25,.25,2.5*d.scale,d.rotation);boxPiece('DEADWOOD',d.x+.35,d.y+.1,d.z,.09,.09,1.1,d.rotation+.6);}
  else if(d.kind==='pole'){boxPiece('SCENERY_WOOD',d.x,d.y+2.7,d.z,.18,5.4,.18);boxPiece('SCENERY_METAL',d.x,d.y+4.7,d.z,1.5,.12,.12,d.rotation);}
  else if(d.kind==='gate'){for(const side of [-1,1])boxPiece('SCENERY_WOOD',d.x+Math.sin(d.rotation)*side*1.1,d.y+.7,d.z+Math.cos(d.rotation)*side*1.1,.18,1.4,.18,d.rotation);for(const h of [.4,1.0])boxPiece('SCENERY_WOOD',d.x,d.y+h,d.z,.12,.13,2.1,d.rotation+.045);}
  else if(d.kind==='well'){for(const side of [-1,1]){boxPiece('SCENERY_WOOD',d.x+side*.55,d.y+.45,d.z,.16,.9,1.2);boxPiece('SCENERY_WOOD',d.x,d.y+.45,d.z+side*.55,1.2,.9,.16);}for(const side of [-1,1])boxPiece('SCENERY_WOOD',d.x+side*.62,d.y+1.2,d.z,.10,2.4,.10);boxPiece('SCENERY_ROOF',d.x,d.y+2.35,d.z,1.6,.18,1.5,d.rotation);}
  else if(d.kind==='busStop'){const c=Math.cos(d.rotation),sn=Math.sin(d.rotation),piece=(key,x,y,z,sx,sy,sz)=>boxPiece(key,d.x+c*x+sn*z,d.y+y,d.z-sn*x+c*z,sx,sy,sz,d.rotation);piece('SCENERY_ROOF',0,2.2,0,3.7,.15,1.8);piece('SCENERY_WOOD',0,1.1,.7,3.4,2.2,.12);for(const side of [-1,1])piece('SCENERY_METAL',side*1.55,1.1,-.5,.12,2.2,.12);piece('SCENERY_WOOD',0,.55,0,2.9,.12,.4);}
  else if(d.kind==='canopy'){boxPiece('SCENERY_ROOF',d.x,d.y+2.6,d.z,3.2,.14,3.4,d.rotation);for(const x of [-1.4,1.4])for(const z of [-1.5,1.5])boxPiece('SCENERY_WOOD',d.x+Math.cos(d.rotation)*x+Math.sin(d.rotation)*z,d.y+1.3,d.z-Math.sin(d.rotation)*x+Math.cos(d.rotation)*z,.14,2.6,.14,d.rotation);}
  else if(d.kind==='shed'){boxPiece('SCENERY_WOOD',d.x,d.y+1.1,d.z,3,2.2,3.8,d.rotation);boxPiece('SCENERY_ROOF',d.x,d.y+2.3,d.z,3.3,.23,4.1,d.rotation);}
 }
 const keys=new Set([...Object.keys(terrainColors),...Object.keys(slot),...Object.keys(batches)]);for(const key of keys){if(decorOnly&&!['GRASS_LOW','GRASS_FIELD','GRASS_DRY','SCRUB','DEADWOOD','SCENERY_WOOD','SCENERY_ROOF','SCENERY_METAL','HILLS','FOREST_MID','TRUNK','LEAVES','LEAVES_LIGHT','STONE','FOREST_FAR','HOUSE0','HOUSE1','ROOF0','ROOF1','WINDOW','FENCE','SIGN_POST','HAY','RACE_RED','RACE_WHITE','RACE_STAKE'].includes(key))continue;if(!terrainColors[key]||(world.openWorld&&!slot[key]&&!batches[key]))continue;const data=batches[key]||{v:[],n:[]};slot[key]=uploadGeometry(data.v,data.n,slot[key],data.uv);}slot._section=section;slot._lod=lod;slot._revision=section.decorationRevision;return slot;
}
let meshElapsed=0,meshPosition=-Infinity,meshRevision=-1;function syncWorldMeshes(pos=world.locate(physics.p[0],physics.p[2]).s,force=true,dt=0){meshElapsed+=dt;let dirty=meshRevision!==world.revision||(world.openWorld&&chunkSlots.size!==world.sections.length);for(const slot of chunkSlots.values())if(slot._revision!==slot._section.decorationRevision){dirty=true;break;}if(!force&&!dirty&&Math.abs(pos-meshPosition)<12&&meshElapsed<.15)return;const stamp=profiler.now();meshElapsed=0;meshPosition=pos;meshRevision=world.revision;const visible=world.sections.filter(q=>(!world.circular&&!world.finiteRace)||sectionDistance(q,pos)<VIEW_CONFIG.drawDistance+40);if(profiler.enabled){profiler.staticObjects=0;for(const section of visible){for(const d of section.decorations)if(!d.broken)profiler.staticObjects++;for(const d of section.visualDecor||[])if(!d.broken)profiler.staticObjects++;}}for(const [id,slot] of chunkSlots)if(!visible.some(q=>q.id===id)){chunkSlots.delete(id);freeSlots.push(slot);}if(world.openWorld)visible.sort((a,b)=>sectionDistance(a,pos)-sectionDistance(b,pos));let terrainBudget=world.openWorld?(force?9:1):Infinity;for(const section of visible){const lod=chunkLOD(section,pos);if(world.openWorld&&(!chunkSlots.has(section.id)||chunkSlots.get(section.id)._section!==section)){if(terrainBudget--<=0)continue;}if(!chunkSlots.has(section.id))chunkSlots.set(section.id,buildChunk(section,freeSlots.pop(),lod));else{const slot=chunkSlots.get(section.id);if(slot._section!==section)buildChunk(section,slot,lod);else if(slot._lod!==lod||slot._revision!==section.decorationRevision)buildChunk(section,slot,lod,true);}}profiler.record("world",stamp);}

const terrainColors={RACE_RED:[1,.045,.025],RACE_WHITE:[1,.99,.95],RACE_STAKE:[.61,.52,.34],GRASS_LOW:[.48,.46,.31],GRASS_FIELD:[.49,.55,.34],GRASS_DRY:[.69,.63,.41],SCRUB:[.37,.45,.28],DEADWOOD:[.40,.33,.23],SCENERY_WOOD:[.61,.51,.36],SCENERY_ROOF:[.33,.40,.38],SCENERY_METAL:[.51,.54,.51],HILLS:[.52,.58,.47],FOREST_MID:[.30,.40,.28],ASPHALT:[.39,.40,.39],MARKING:[.76,.75,.64],HAY:[.71,.60,.32],HOUSE0:[.62,.48,.33],HOUSE1:[.59,.69,.61],ROOF0:[.46,.22,.17],ROOF1:[.30,.40,.40],WINDOW:[.22,.37,.44],FENCE:[.65,.54,.37],SIGN_POST:[.57,.58,.55],WOOD:[.47,.34,.20],PIT:[.34,.29,.22],HAZARD_ROCK:[.53,.52,.44],EARTH_BUMP:[.72,.57,.36],FOREST_FAR:[.38,.46,.37],ROCK:[.47,.50,.45],GRASS:[.43,.53,.36],DIRT:[.64,.59,.44],SOFT_DIRT:[.55,.44,.30],MUD:[.31,.27,.19],PEAT:[.29,.32,.24],WATER:[.37,.35,.26],WATER_TOP:[.37,.53,.53],TRUNK:[.34,.27,.20],LEAVES:[.22,.36,.25],LEAVES_LIGHT:[.30,.43,.28],STONE:[.48,.50,.44]};syncWorldMeshes();
let exitPaused=false,menuSelection=0,controllerNoticeUntil=0;
const exitDialog=document.querySelector('#exit-dialog');
const controllerHelp=document.querySelector('#controller-help'),controllerHelpOpen=document.querySelector('#controller-help-open'),controllerHelpClose=document.querySelector('#controller-help-close');
function openControllerHelp(){controllerHelp.hidden=false;menuSelection=0;controllerHelpClose.focus?.();}
function closeControllerHelp(){controllerHelp.hidden=true;menuSelection=0;controllerHelpOpen.focus?.();}
controllerHelpOpen.addEventListener('click',openControllerHelp);
controllerHelpClose.addEventListener('click',closeControllerHelp);
document.addEventListener('keydown',e=>{if(!controllerHelp.hidden&&(e.key==='Escape'||e.key==='Backspace')){e.preventDefault();closeControllerHelp();}});
function openExit(){if(menuOpen||run.ended)return;exitPaused=true;menuSelection=0;clear();music.suspended=true;exitDialog.hidden=false;document.querySelector('#stay-run').focus?.();music.audio?.pause();}
function closeExit(){exitPaused=false;exitDialog.hidden=true;}
function stayRun(){closeExit();clear();music.suspended=false;music.unlock();}
function menuButtons(){if(!controllerHelp.hidden)return [controllerHelpClose];if(exitPaused)return [document.querySelector('#stay-run'),document.querySelector('#exit-run')];if(run.ended&&!menuOpen)return stadium||night?['#restart-run','#result-garage','#back-menu'].map(id=>document.querySelector(id)):[document.querySelector('#restart-run'),document.querySelector('#back-menu')];if(garageOpen)return [...document.querySelectorAll('#garage-screen [data-tune],#garage-livery-prev,#garage-livery-next'),document.querySelector('#garage-back'),document.querySelector('#garage-start')];if(!document.querySelector('#arena-choices').hidden)return ['#arena-slaughter','#arena-back'].map(id=>document.querySelector(id));if(!document.querySelector('#offroad-sprint-choices').hidden)return ['#offroad-sprint5','#offroad-sprint10','#offroad-sprint-back'].map(id=>document.querySelector(id));return document.querySelector('#cup-choices').hidden?[document.querySelector('#mode-expedition-preview'),document.querySelector('#mode-offroad'),document.querySelector('#mode-endless'),document.querySelector('#mode-circuit'),document.querySelector('#mode-stadium'),document.querySelector('#mode-night'),document.querySelector('#mode-offroad-sprint'),controllerHelpOpen,document.querySelector('#refresh-game')]:(document.querySelector('#sprint-choices').hidden?['#cup-ring','#cup-sprint','#cup-back']:['#cup-sprint5','#cup-sprint10','#cup-back']).map(id=>document.querySelector(id));}
const controllerGasFill=document.querySelector('#controller-gas-fill'),controllerBrakeFill=document.querySelector('#controller-brake-fill');let controllerMode=false;const playerInput={drive:0,steer:0,throttle:0,brake:0,handbrake:false,analog:false};
function setControllerMode(active){if(controllerMode===active)return;controllerMode=active;clear();document.body.classList?.toggle('controller-mode',active);}
const gamepad=new GamepadInput(action=>{if(expeditionSession?.mapOpen){if(action==='back'||action==='menu'||action==='confirm')closeExpeditionMap();return;}if(menuOpen||exitPaused||run.ended){const buttons=menuButtons();if(action==='previous'||action==='next'){menuSelection=(menuSelection+(action==='next'?1:-1)+buttons.length)%buttons.length;buttons[menuSelection].focus?.();}else if(action==='confirm')buttons[menuSelection%buttons.length].click();else if(action==='back'){if(!controllerHelp.hidden)closeControllerHelp();else if(exitPaused)stayRun();else if(garageOpen)document.querySelector('#garage-back').click();else if(!document.querySelector('#arena-choices').hidden)document.querySelector('#arena-back').click();else if(!document.querySelector('#cup-choices').hidden)document.querySelector('#cup-back').click();else if(!document.querySelector('#offroad-sprint-choices').hidden)document.querySelector('#offroad-sprint-back').click();}return;}const ids={camera:'#cam',menu:'#menu-button',range:'#range',center:'#center-lock',rear:'#rear-lock',front:'#front-lock',winch:'#winch-toggle'};if(action==='rescue')rescue();else if(action==='beer'){if(run.beer&&!run.ended)runHUD.beer?.click();}else if(action==='map'){if(world.openWorld)toggleExpeditionMap();}else if(action==='pressureUp'||action==='pressureDown'){if(!isRaceMode(gameMode)||isOffroadSprint(gameMode)){const button=document.querySelector(action==='pressureUp'?'#pressure-plus':'#pressure-minus');if(!button.disabled)button.click();}}else if(ids[action])document.querySelector(ids[action])?.click();},()=>{run.notify('КОНТРОЛЛЕР ПОДКЛЮЧЁН',2);controllerNoticeUntil=Date.now()+2000;document.querySelector('#controller-notice').hidden=false;},setControllerMode);
document.addEventListener('pointerdown',()=>setControllerMode(false),{capture:true});document.addEventListener('keydown',()=>setControllerMode(false),{capture:true});
const car={x:spawn.x,z:spawn.z,a:spawn.yaw,v:0,steer:0,y:spawn.y+.15},keys=new Set(),joy={x:0,y:0,id:null},look={x:0,y:0,id:null},orbit={yaw:0,elevation:CAMERA_CONFIG.chaseElevation,distance:CAMERA_CONFIG.chaseDistance,idle:0},pedals={gas:0,brake:false};
const release=bindDynamicSteering(canvas,document.querySelector('#stick'),document.querySelector('#knob'),joy,()=>!menuOpen&&!exitPaused&&!run.ended),lookRelease=()=>{look.id=null;look.x=look.y=0;};
const gasReset=bindThrottle(document.querySelector('#gas'),value=>pedals.gas=value),gasDebug=gasReset.state;const pedalResets=[gasReset];const brakeButton=document.querySelector('#brake');let brakePointer=null;pedalResets.push(()=>{const id=brakePointer;brakePointer=null;pedals.brake=false;if(id!==null)try{brakeButton.releasePointerCapture?.(id);}catch{}brakeButton.classList.remove('active');});brakeButton.addEventListener('pointerdown',e=>{if(brakePointer!==null)return;brakePointer=e.pointerId;pedals.brake=true;brakeButton.setPointerCapture(e.pointerId);brakeButton.classList.add('active');e.preventDefault();});for(const event of ['pointerup','pointercancel','lostpointercapture'])brakeButton.addEventListener(event,e=>{if(e.pointerId===brakePointer){const id=brakePointer;brakePointer=null;pedals.brake=false;if(id!==null)try{brakeButton.releasePointerCapture?.(id);}catch{}brakeButton.classList.remove('active');}});
let cameraMode='CHASE',cameraSnap=false;const hood=new HoodCamera(visual);document.querySelector('#cam').addEventListener('click',()=>{cameraMode=cameraMode==='CHASE'?'HOOD':'CHASE';document.querySelector('#cam').classList.toggle('active',cameraMode==='HOOD');document.querySelector('#cam').setAttribute('aria-pressed',String(cameraMode==='HOOD'));run.notify(cameraMode,1);releaseFloating();drag=null;hood.reset(visual);cameraSnap=true;});
// Invisible floating camera control, independent from steering and pedals.
let cameraTouch=null;function releaseFloating(){if(!cameraTouch)return;cameraTouch=null;lookRelease();}canvas.addEventListener('pointerdown',e=>{if(!menuOpen&&!exitPaused&&!run.ended&&cameraMode==='CHASE'&&e.pointerType==='touch'&&e.clientX>=innerWidth/2&&look.id===null){look.id=e.pointerId;cameraTouch={id:e.pointerId,x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId);e.preventDefault();}});canvas.addEventListener('pointermove',e=>{if(cameraTouch?.id===e.pointerId){let x=e.clientX-cameraTouch.x,y=e.clientY-cameraTouch.y,d=Math.hypot(x,y);if(d>40){x*=40/d;y*=40/d;}look.x=-x/40;look.y=y/40;e.preventDefault();}});for(const type of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(type,e=>{if(cameraTouch?.id===e.pointerId)releaseFloating();});
let drag=null;canvas.addEventListener('pointerdown',e=>{if(!menuOpen&&!exitPaused&&!run.ended&&cameraMode==='CHASE'&&e.pointerType==='mouse'&&e.clientX>=innerWidth/2){drag={id:e.pointerId,x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId);}});canvas.addEventListener('pointermove',e=>{if(drag&&drag.id===e.pointerId){orbit.yaw-=(e.clientX-drag.x)*.008;orbit.elevation=Math.max(.12,Math.min(1.12,orbit.elevation-(drag.y-e.clientY)*.006));orbit.idle=0;drag.x=e.clientX;drag.y=e.clientY;}});for(const event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,e=>{if(drag?.id===e.pointerId)drag=null;});
let focus=[spawn.x,spawn.y+1.2,spawn.z];function orbitTarget(dt){const padLook=controllerMode&&!menuOpen&&!exitPaused&&!run.ended,px=padLook?gamepad.state.lookX:0,py=padLook?gamepad.state.lookY:0;const active=look.id!==null||drag!==null||px!==0||py!==0;if(active)orbit.idle=0;else orbit.idle+=dt;orbit.yaw+=((Math.abs(look.x)>.08?look.x:0)-px)*1.9*dt;orbit.yaw=Math.atan2(Math.sin(orbit.yaw),Math.cos(orbit.yaw));orbit.elevation=Math.max(.12,Math.min(1.12,orbit.elevation+((Math.abs(look.y)>.08?look.y:0)-py)*1.05*dt));if(orbit.idle>1.6){const blend=1-Math.exp(-1.6*dt);orbit.yaw*=1-blend;orbit.elevation+=(CAMERA_CONFIG.chaseElevation-orbit.elevation)*blend;}focus=focus.map((v,i)=>v+([car.x,car.y+1.05,car.z][i]-v)*(1-Math.exp(-(i===1?3:8)*dt)));const angle=car.a+orbit.yaw,r=(orbit.distance+Math.max(-.15,Math.min(.30,physics.state.longitudinalAcceleration*CAMERA_CONFIG.accelerationOffset)))*Math.cos(orbit.elevation),x=focus[0]-Math.sin(angle)*r,z=focus[2]-Math.cos(angle)*r;return[x,Math.max(focus[1]+orbit.distance*Math.sin(orbit.elevation),height(x,z)+.9),z];}
const allowed=['KeyW','KeyS','KeyA','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'];window.addEventListener('keydown',e=>{if(allowed.includes(e.code)){keys.add(e.code);e.preventDefault();}});window.addEventListener('keyup',e=>keys.delete(e.code));function clear(){Object.assign(playerInput,{drive:0,steer:0,throttle:0,brake:0,handbrake:false});gamepad.reset();keys.clear();releaseFloating();release();lookRelease();drag=null;handHeld=false;physics.state.throttle=physics.state.throttleInput=physics.state.brake=physics.state.steeringInput=0;physics.state.handbrake=false;physics.steer=0;pedalResets.forEach(reset=>reset());for(const id of ['#gas','#brake','#handbrake'])document.querySelector(id).classList.remove('active');}window.addEventListener('blur',clear);document.addEventListener('visibilitychange',clear);document.addEventListener('touchcancel',clear);document.addEventListener('pointercancel',clear);
let handHeld=false,hudTime=0;function updatePlayerInput(){const p=playerInput;p.analog=controllerMode;if(controllerMode){p.throttle=gamepad.state.gas;p.brake=gamepad.state.brake;p.steer=gamepad.state.steer;p.handbrake=gamepad.state.handbrake;}else{p.throttle=keys.has('KeyW')||keys.has('ArrowUp')?1:gasDebug.pointerActive?pedals.gas:0;p.brake=pedals.brake||keys.has('KeyS')||keys.has('ArrowDown')?1:0;p.steer=joy.id!==null?joy.x:keys.has('KeyD')||keys.has('ArrowRight')?1:keys.has('KeyA')||keys.has('ArrowLeft')?-1:0;p.handbrake=handHeld||keys.has('Space');}p.drive=p.brake>0?-p.brake:p.throttle;return p;}
const OFFROAD_LAYER_LABELS={BANK:'КОСОГОР',WASHOUT:'ПРОМОИНА',CHESS:'ДИАГОНАЛКА',HILL:'ПОДЪЁМ',PEAT:'ТОРФ',ROCKS:'КАМНИ',RUTS:'КОЛЕИ'};
const OFFROAD_WARNINGS={CHESS_AXLE:'ШАХМАТНАЯ ДИАГОНАЛКА · БЛОКИРОВКИ',MOUNTAIN_PASS:'ГОРНЫЙ ПЕРЕВАЛ · НЕ СЯДЬ НА ГРЕБЕНЬ',PEAT_BOG:'ТОРФЯНОЕ БОЛОТО · ПЛАВНЫЙ ГАЗ',ROCK_CRAWL:'КАМЕНИСТЫЙ ПОДЪЁМ · LOW + БЛОКИРОВКИ',CROSS_AXLE:'ПОДЪЁМ И ДИАГОНАЛКА · БЛОКИРОВКИ',ROCK_STEPS:'СКАЛЬНЫЕ СТУПЕНИ · LOW',SIDE_SLOPE:'КОСОГОР С ПРОМОИНАМИ · КРЕН',RUT_MAZE:'ГРЯЗНЫЕ КОЛЕИ · БЛОКИРОВКИ',EROSION_GULLY:'ДИАГОНАЛЬНЫЕ ПРОМОИНЫ · LOW',FOREST_FORD:'БРОД · КАМНИ НА ДНЕ / ГРЯЗЬ'};
let offroadNoticeSection=-1;
function step(dt){if(stadium&&!stadium.before(dt,playerInput.drive||0)){visual.update(dt);car.x=visual.matrix[12];car.y=visual.matrix[13];car.z=visual.matrix[14];car.a=visual.yaw;car.v=0;updateStadiumHUD();return;}if(stadium)dt=Math.min(dt,stadium.remaining);const input=updatePlayerInput(),drive=input.drive,steer=input.steer;if(isRaceMode(gameMode)&&cup.rescueHold>0){cup.rescueHold-=dt;physics.v=[0,0,0];cup.before(dt);cup.update(dt,animals,farmers);return;}if(cup.countdown>0&&!cup.before(dt,drive)){environment.update(dt);sound.update(physics.state,physics.wheels);if(cup.countdown===0)music.setPool(isRaceMode(gameMode)?'CIRCUIT':'ENDLESS');updateRaceHUD();return;}if(isRaceMode(gameMode)||cup.solo)cup.before(dt,drive);if(cup.solo)updateRaceHUD();const playerStamp=profiler.now();if(night)night.elapsed+=dt;physics.advance(dt,input);if(stadium)stadium.tick(dt);profiler.record("player",playerStamp);if(isRaceMode(gameMode)){const oldLap=cup.racers[0]?.laps||0;cup.update(dt,animals,farmers);if(cup.racers[0]?.laps>oldLap){animals.clear();farmers.clear();for(const section of world.sections)for(const e of [...(section.animalEvents||[]),...(section.farmerEvents||[])]){e.activated=false;e.completed=false;}}cup.safePlayer();updateRaceHUD();}if(world.openWorld){for(const [axis,limit] of [[0,world.config.width/2-3],[2,world.config.length/2-3]])if(Math.abs(physics.p[axis])>limit){physics.p[axis]=Math.sign(physics.p[axis])*limit;physics.v[axis]=0;}}const roadPoint=world.update(physics.p[0],physics.p[2]);if(night)nightTick(roadPoint.s);if((gameMode===GAME_MODE.OFFROAD||isOffroadSprint(gameMode))&&roadPoint.section.id!==offroadNoticeSection){offroadNoticeSection=roadPoint.section.id;const warning=OFFROAD_WARNINGS[roadPoint.section.type];if(warning){const layers=roadPoint.section.comboLayers;const label=layers?.length?warning.split(' · ')[0]+' + '+layers.map(k=>OFFROAD_LAYER_LABELS[k]).join(' + '):warning;run.notify(label,3.1);}}if(!world.openWorld&&!world.arena)checkpoints.tick(physics,traffic);if(!world.openWorld&&!world.arena&&Math.abs(roadPoint.lateral)>34){const side=Math.sign(roadPoint.lateral);physics.p[0]=roadPoint.x+Math.cos(roadPoint.yaw)*34*side;physics.p[2]=roadPoint.z-Math.sin(roadPoint.yaw)*34*side;physics.v[0]*=.9;physics.v[2]*=.9;}if(!world.openWorld&&!world.arena&&!world.circular&&!world.finiteRace&&Math.abs(physics.p[2])>1000){const dx=physics.p[0],dz=physics.p[2];world.shift(dx,dz);run.expedition.shift(dx,dz);physics.p[0]-=dx;physics.p[2]-=dz;physics.previousPose=null;visual.reset();hood.p[0]-=dx;hood.p[2]-=dz;focus[0]-=dx;focus[2]-=dz;camera[0]-=dx;camera[2]-=dz;tracks.clear();feedback.shift(dx,dz);run.mechanical.shift(dx,dz);props.shift(dx,dz);traffic.shift(dx,dz);pickups.shift(dx,dz);animals.shift(dx,dz);farmers.shift(dx,dz);}tracks.sample(physics.wheels,environment.time);syncWorldMeshes(roadPoint.s,false,dt);visual.update(dt);feedback.update(dt,physics);const origin=visual.matrix;car.x=origin[12];car.y=origin[13];car.z=origin[14];car.a=visual.yaw;car.steer=physics.steer;car.v=physics.state.vehicleSpeed/3.6;sound.update(physics.state,physics.wheels);hudTime+=dt;if(hudTime>=.1){updateHUD();hudTime=0;}}
function rotateX(a){const c=Math.cos(a),s=Math.sin(a);return new Float32Array([1,0,0,0,0,c,s,0,0,-s,c,0,0,0,0,1]);}function rotateZ(a){const c=Math.cos(a),s=Math.sin(a);return new Float32Array([c,s,0,0,-s,c,0,0,0,0,1,0,0,0,0,1]);}
// Reference-built low-poly Niva. Coordinates in metres, nose at +Z.
function polygonMesh(points,batch){const vv=batch?.v||[],nn=batch?.n||[];for(let i=1;i<points.length-1;i++){const a=points[0],b=points[i],c=points[i+1],normal=norm(cross(b.map((v,j)=>v-a[j]),c.map((v,j)=>v-a[j])));for(const p of [a,b,c]){vv.push(...p);nn.push(...normal);}}if(!batch)return mesh(vv,nn);}
function extrude(profile,width){function half(p){return width/2-(width<1.6?(p[1]-1.18)*.12:0);}const vv=[],nn=[];function tri(a,b,c){const normal=norm(cross(b.map((v,j)=>v-a[j]),c.map((v,j)=>v-a[j])));for(const p of [a,b,c]){vv.push(...p);nn.push(...normal);}}
// Ear clipping preserves the concave openings over all four tyres.
let ids=profile.map((_,i)=>i);const area=profile.reduce((s,p,i)=>{const q=profile[(i+1)%profile.length];return s+p[0]*q[1]-q[0]*p[1];},0),sign=Math.sign(area);const cross2=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);const inside=(p,a,b,c)=>sign*cross2(a,b,p)>=-1e-8&&sign*cross2(b,c,p)>=-1e-8&&sign*cross2(c,a,p)>=-1e-8;let guard=0;while(ids.length>2&&guard++<500){let found=false;for(let j=0;j<ids.length;j++){const ia=ids[(j+ids.length-1)%ids.length],ib=ids[j],ic=ids[(j+1)%ids.length],a=profile[ia],b=profile[ib],c=profile[ic];if(sign*cross2(a,b,c)<=1e-8)continue;if(ids.some(k=>k!==ia&&k!==ib&&k!==ic&&inside(profile[k],a,b,c)))continue;for(const side of [-1,1]){
 const point=v=>[side*half(v),v[1],v[0]];
 tri(point(a),point(side<0?b:c),point(side<0?c:b));
}ids.splice(j,1);found=true;break;}if(!found)throw Error('Car profile triangulation failed');}
for(let i=0;i<profile.length;i++){const a=profile[i],b=profile[(i+1)%profile.length],p=[-half(a),a[1],a[0]],q=[half(a),a[1],a[0]],r=[half(b),b[1],b[0]],t=[-half(b),b[1],b[0]];tri(p,r,q);tri(p,t,r);}return mesh(vv,nn);}
const lower=[[-1.82,.53]];for(const centre of [-1.1,1.1]){const radius=.51,start=Math.asin((.53-.44)/radius);for(let i=0;i<=14;i++){const a=Math.PI-start-(Math.PI-2*start)*i/14;lower.push([centre+radius*Math.cos(a),.44+radius*Math.sin(a)]);}}lower.push([1.82,.53],[1.84,1.06],[1.77,1.145],[.75,1.185],[.55,1.17],[-1.81,1.09]);
const shell=extrude(lower,1.68),cabin=extrude([[-1.81,1.085],[-1.43,1.70],[.17,1.70],[.75,1.18]],1.58);
function sheet(xs,zs,top,side,warp=(x,z)=>z){const pt=(x,z,y)=>[x,y,warp(x,z)];const v=[],n=[];function triangle(a,b,c){const normal=norm(cross(b.map((v,i)=>v-a[i]),c.map((v,i)=>v-a[i])));for(const p of [a,b,c]){v.push(...p);n.push(...normal);}}
for(let j=0;j<zs.length-1;j++)for(let i=0;i<xs.length-1;i++){const a=pt(xs[i],zs[j],top(xs[i],zs[j])),b=pt(xs[i+1],zs[j],top(xs[i+1],zs[j])),c=pt(xs[i+1],zs[j+1],top(xs[i+1],zs[j+1])),d=pt(xs[i],zs[j+1],top(xs[i],zs[j+1]));triangle(a,d,b);triangle(b,d,c);}
for(const x of [xs[0],xs.at(-1)])for(let j=0;j<zs.length-1;j++){const a=pt(x,zs[j],top(x,zs[j])),b=pt(x,zs[j+1],top(x,zs[j+1])),c=pt(x,zs[j+1],side(x,zs[j+1])),d=pt(x,zs[j],side(x,zs[j]));triangle(a,b,c);triangle(a,c,d);}
for(const z of [zs[0],zs.at(-1)])for(let i=0;i<xs.length-1;i++){const a=pt(xs[i],z,top(xs[i],z)),b=pt(xs[i+1],z,top(xs[i+1],z)),c=pt(xs[i+1],z,side(xs[i+1],z)),d=pt(xs[i],z,side(xs[i],z));triangle(a,b,c);triangle(a,c,d);}return mesh(v,n);}
function roofTop(x,z){const across=Math.max(0,1-(x/.815)**2),along=Math.max(0,1-((z+.59)/.89)**4);return 1.704+.052*across+.012*along;}
const roof=sheet([-.762,-.73,-.50,0,.50,.73,.762],[-1.46,-1.37,-1.05,-.55,-.05,.14,.24],roofTop,()=>1.69,(x,z)=>z-(z+.61)*.10*(Math.abs(x)/.815)**6);
function bonnetTop(x,z){return 1.185-(z-.72)*.045+.034*Math.max(0,1-(x/.79)**2);}
const bonnet=sheet([-.79,-.72,-.42,0,.42,.72,.79],[.72,.81,1.22,1.65,1.77,1.83],bonnetTop,(x,z)=>z>1.75?1.065:1.15);
const shortCab=extrude([[-.48,1.12],[-.48,1.70],[.17,1.70],[.75,1.18]],1.58);
const glazing=[];function panel(points,color){
 const rear=points.every(p=>p[2]<=-.48);
 // Side glass follows the inward rake of the upper cabin.
 if(points.every(p=>Math.abs(p[0])>.78))for(const p of points)p[0]-=Math.sign(p[0])*Math.max(0,p[1]-1.18)*.12;
 glazing.push({shape:polygonMesh(points),color,rear});
}
const green=[.20,.32,.30],dark=[.075,.095,.085],rubber=[.105,.115,.105],glass=[.24,.36,.38],chrome=[.65,.68,.65];
for(const side of [-1,1]){const x=side*.804;
panel([[x,1.16,-1.63],[x,1.47,-1.52],[x,1.65,-1.33],[x,1.65,-.48],[x,1.16,-.48]],dark);
panel([[x+side*.002,1.20,-1.58],[x+side*.002,1.47,-1.47],[x+side*.002,1.60,-1.30],[x+side*.002,1.60,-.53],[x+side*.002,1.20,-.53]],glass);
panel([[x,1.225,-.40],[x,1.65,-.40],[x,1.65,.12],[x,1.225,.57]],dark);
panel([[x+side*.002,1.26,-.35],[x+side*.002,1.60,-.35],[x+side*.002,1.60,.105],[x+side*.002,1.26,.50]],glass);
// Small triangular vent window, separated by a thin frame.
panel([[x+side*.004,1.24,.32],[x+side*.004,1.44,.32],[x+side*.004,1.24,.55]],dark);
panel([[x+side*.006,1.265,.355],[x+side*.006,1.405,.355],[x+side*.006,1.265,.495]],glass);
}
function frontPlane(y,offset=0){return .75-(y-1.18)*.58/.52+offset;}
const windOutline=[[-.71,1.235],[.71,1.235],[.71,1.615],[.665,1.666],[-.665,1.666],[-.71,1.615]];
const windGlass=[[-.678,1.263],[.678,1.263],[.678,1.604],[.645,1.639],[-.645,1.639],[-.678,1.604]];
panel(windOutline.map(([x,y])=>[x,y,frontPlane(y,.01)]),dark);
panel(windGlass.map(([x,y])=>[x,y,frontPlane(y,.015)]),glass);
// Rear glass and trim share one plane, offset slightly from the tailgate.
// The previous non-planar fan intersected the crease in the rear body surface.
function rearPlane(y,offset=0){return -1.81+(y-1.085)*.38/.615-offset;}
const rearOutline=[[-.70,1.20],[.70,1.20],[.70,1.57],[.63,1.65],[-.63,1.65],[-.70,1.57]];
const rearGlass=[[-.665,1.235],[.665,1.235],[.665,1.555],[.614,1.615],[-.614,1.615],[-.665,1.555]];
panel(rearOutline.map(([x,y])=>[x,y,rearPlane(y,.009)]),dark);
panel(rearGlass.map(([x,y])=>[x,y,rearPlane(y,.014)]),glass);
const tracks=wheelTrails(gl,mesh,draw,matrix);
const detail=nivaDetail(mesh,cube,CAR_CONFIG.wheelRadius);
// One combined render batch for all four flared arches.
const wideArchV=[],wideArchN=[];
for(const side of [-1,1])for(const centre of [-1.1,1.1])for(let i=0;i<12;i++){
 const a=.20+i*(Math.PI-.40)/12,b=.20+(i+1)*(Math.PI-.40)/12,
 pts=[[a,.515],[b,.515],[b,.635],[a,.635]].map(([angle,r])=>[side*.895,.44+Math.sin(angle)*r,centre+Math.cos(angle)*r]);
 for(const index of [0,1,2,0,2,3]){wideArchV.push(...pts[index]);wideArchN.push(side,0,0);}
}
const wideArchMesh=mesh(wideArchV,wideArchN);
function linePart(a,b,width,color){const direction=norm(b.map((v,i)=>v-a[i])),right=norm(cross(direction,Math.abs(direction[1])>.9?[1,0,0]:[0,1,0])),up=cross(direction,right),length=Math.hypot(...b.map((v,i)=>v-a[i])),mid=a.map((v,i)=>(v+b[i])/2);const m=new Float32Array([...right.map(v=>v*width),0,...up.map(v=>v*width),0,...direction.map(v=>v*length),0,...mid,1]);draw(cube,mul(body,m),color);}
let body;function part(x,y,z,sx,sy,sz,col){draw(cube,mul(body,matrix(x,y,z,sx,sy,sz)),col);}const facing=new Float32Array([1,0,0,0,0,0,1,0,0,-1,0,0,0,0,0,1]);function roundPart(x,y,z,r,depth,col){draw(cylinder,mul(mul(body,matrix(x,y,z,1,1,1)),mul(facing,matrix(0,0,0,r,depth,r))),col);}
function vehicle(eye){body=visual.matrix;const attached=name=>garageOpen||run.mechanical.parts?.[name]!==false;const paint=PAINTS[garageBuild.color]||green;const style=(garageOpen||run.garageBuild)?garageBuild.bodyStyle:'classic';
 const pickup=style==='pickup',van=style==='van';
 const cab=pickup||van?shortCab:cabin;
 draw(shell,body,paint,-3);draw(cab,body,paint,-3);
 if(!pickup&&!van)draw(roof,body,paint,-3);
 else{
  part(0,1.736,-.15,1.63,.085,.73,paint);
  if(pickup){
   part(0,1.43,-.49,1.38,.42,.028,dark);
   part(0,1.43,-.51,1.29,.35,.025,glass);
   part(0,1.14,-1.15,1.52,.045,1.29,dark);
   for(const side of [-1,1]){
    part(side*.79,1.23,-1.15,.095,.24,1.32,paint);
    part(side*.79,1.36,-1.15,.105,.034,1.32,rubber);
   }
   part(0,1.22,-1.78,1.61,.25,.09,paint);
   part(0,1.28,-1.83,.26,.055,.025,dark);
   for(const x of [-.48,0,.48])part(x,1.17,-1.14,.045,.02,1.15,rubber);
  }else{
   part(0,1.52,-1.14,1.66,.86,1.33,paint);
   part(0,1.974,-1.14,1.69,.06,1.36,[.83,.82,.72]);
   part(0,1.54,-1.815,.019,.82,.025,dark);
   for(const side of [-1,1]){
    part(side*.4,1.65,-1.816,.63,.36,.027,dark);
    part(side*.4,1.65,-1.835,.575,.30,.015,glass);
    part(side*.12,1.33,-1.826,.12,.038,.03,chrome);
    part(side*.837,1.35,-1.13,.02,.09,1.28,[.94,.53,.12]);
   }
  }
 }draw(bonnet,body,paint,-3);
 // Real transparency and UV, only on visible painted side panels.
 if(garageBuild.livery!=='none'&&bodyLivery.draw(garageBuild.livery,mul(pv,body),body,environment,eye)){
  profiler.drawCalls+=2;gl.useProgram(program);boundShape=null;
 }
 // Body-space overlay AFTER painted livery, BEFORE glazing and chrome trim.
 // Four bounded draws, no extra meshes or extra global particle pool.
 const mudZones=run.expedition.mudZones||[0,0,0];
 if(mudZones[0]>.025||mudZones[1]>.025||mudZones[2]>.025||stadium?.redZones.some(v=>v>.025)){
  gl.uniform3fv(loc.mudZones,mudZones);gl.uniform4fv(loc.redZones,stadium?.redZones||[0,0,0,0]);
  gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
  gl.depthMask(false);gl.depthFunc(gl.LEQUAL);
  for(const part of (pickup||van?[shell,cab,bonnet]:[shell,cabin,roof,bonnet]))draw(part,body,[.29,.235,.157],-2);
  gl.depthMask(true);gl.depthFunc(gl.LESS);gl.disable(gl.BLEND);
 }
 for(const panel of glazing)if(!panel.rear||(!pickup&&!van))draw(panel.shape,body,panel.color,panel.color===glass?-4:0);
part(0,.49,0,1.32,.12,2.6,dark);
// Thin arch mouldings, roof gutters, bonnet stampings and wipers.
draw(detail.lip,body,paint,-3);if(garageBuild.arches)draw(wideArchMesh,body,[.050,.057,.049]);
for(const side of [-1,1]){linePart([side*.762,1.699,pickup||van?-.48:-1.35],[side*.762,1.699,.12],.018,chrome);linePart([side*.66,bonnetTop(side*.66,.81)+.004,.81],[side*.66,bonnetTop(side*.66,1.68)+.004,1.68],.012,[.29,.38,.33]);linePart([side*.44,1.276,frontPlane(1.276,.027)],[side*.16,1.301,frontPlane(1.301,.027)],.014,dark);linePart([side*.838,1.14,.74],[side*.838,1.12,1.72],.01,dark);}
// Tailgate perimeter, rear wiper, vents and small licence plates.
if(!pickup&&!van)linePart([.03,1.245,rearPlane(1.245,.025)],[.34,1.27,rearPlane(1.27,.025)],.016,dark);part(0,.648,1.989,.51,.102,.018,[.86,.87,.79]);
if(!pickup&&!van)for(const side of [-1,1])for(let i=0;i<3;i++)part(side*(.768-i*.004),1.43+i*.039,-1.492,.013,.019,.067,dark);
// Separate lenses keep the brake and reverse lamps independent.
 draw(detail.trim,body,[.051,.059,.063]);
 if(!pickup&&!van)draw(detail.heater,body,[.16,.19,.18]);
 roundPart(.493,.489,-1.785,.083,.50,[.32,.32,.30]);
 roundPart(.493,.489,-2.038,.064,.012,[.03,.03,.028]);
 draw(detail.metal,body,chrome,-5);
 draw(detail.mirror,body,glass,-4);
 draw(detail.slats,body,[.15,.16,.17]);
 draw(detail.amber,body,[.99,.49,.075]);
 draw(detail.white,body,[.90,.91,.85]);
 draw(detail.red,body,[.57,.055,.034],0,environment.headlightIntensity*1.14);
 draw(detail.stop,body,[.91,.059,.035],0,physics.state.brake>.05?2.45:environment.headlightIntensity*1.33);
 draw(detail.reverse,body,[.76,.78,.72],0,physics.state.currentGear<0?1.8:0);
 for(const x of [-.643,.643]){
  roundPart(x,.913,1.873,.307,.045,dark);
  roundPart(x,.913,1.902,.267,.026,chrome);
  lampEmission=environment.headlightIntensity*1.7;
  roundPart(x,.913,1.919,.226,.025,[.83,.83,.749]);
  roundPart(x-.024,.942,1.933,.097,.016,[1.,.99,.887]);
  lampEmission=0;
 }
for(const z of [-1.90,1.91]){if(!attached(z>0?'frontBumper':'rearBumper'))continue;part(0,.64,z,1.79,.105,.148,chrome);for(const side of [-1,1])part(side*.865,.64,z,.112,.12,.17,dark);for(const x of [-.61,.61])part(x,.64,z+(z>0?.077:-.077),.11,.16,.025,dark);}
 // Each expedition accessory is independently installed and has a separate visual mesh.
 if(garageBuild.frontBumper&&attached('frontBumper')){part(0,.62,2.045,1.97,.19,.19,dark);part(0,.75,1.99,.62,.23,.18,[.20,.23,.21]);for(const side of [-1,1]){part(side*.81,.71,2.01,.14,.33,.19,dark);part(side*.56,.53,2.13,.08,.1,.14,chrome);}}
 if(garageBuild.rearBumper&&attached('rearBumper')){part(0,.62,-2.02,1.94,.19,.17,dark);for(const side of [-1,1])part(side*.81,.72,-2.0,.14,.31,.16,dark);}
 if(garageBuild.rack&&(pickup||van)){
  const y=pickup?1.86:2.08;
  for(const x of [-.63,.63])part(x,y,-1.12,.07,.07,1.31,dark);
  for(const z of [-1.66,-.59]){
   for(const x of [-.63,.63])part(x,pickup?1.61:2.04,z,.07,pickup?.53:.11,.07,dark);
   part(0,y,z,1.49,.065,.09,chrome);
  }
 }else if(garageBuild.rack){for(const side of [-1,1]){part(side*.67,1.96,-.63,.07,.12,2.17,dark);for(const z of [-1.38,.12])part(side*.67,1.84,z,.09,.20,.075,dark);}for(const z of [-1.38,-.90,-.41,.12])part(0,1.96,z,1.45,.055,.07,chrome);for(const z of [-1.44,.18])part(0,2.03,z,1.46,.15,.075,dark);}
 if(garageBuild.fogLights)for(const x of [-.48,.48]){if(!attached(x<0?'fogLeft':'fogRight'))continue;const z=garageBuild.frontBumper?2.19:2.08;part(x,.71,z,.40,.08,.11,dark);lampEmission=environment.headlights?2:0;roundPart(x,.77,z+.06,.225,.065,[.98,.78,.19]);lampEmission=0;roundPart(x,.77,z+.09,.165,.015,[1,.89,.41]);}
 if(garageBuild.winch){part(0,.59,2.20,.54,.28,.35,dark);part(0,.59,2.40,.40,.17,.075,chrome);for(const x of [-.24,.24])part(x,.60,2.36,.045,.31,.065,chrome);}
 if(garageBuild.snorkel){part(.90,1.23,.62,.16,.70,.18,dark);part(.91,1.58,.62,.21,.14,.21,dark);part(.91,1.63,.52,.23,.12,.27,dark);part(.91,1.59,.71,.22,.08,.09,chrome);part(.93,.98,.64,.20,.10,.30,dark);}
// No box-shaped dirt panels; body mud is blended by procedural GPU mask.
const scars=run.expedition.scratches||0;
 if(scars>.045){
  const stripes=Math.min(5,Math.ceil(scars*5));
  for(let i=0;i<stripes;i++){
   const side=i%2?-1:1,z=-1.1+i*.47,y=1.01-(i%3)*.14;
   linePart([side*.857,y,z],[side*.865,y-.10,z+.40],.010,[.72,.69,.60]);
  }
 }
// Rear beam follows both independent wheel contacts.
const left=visual.wheels[2].position,right=visual.wheels[3].position,beam=norm(right.map((v,i)=>v-left[i])),beamUp=norm(cross(rotate(visual.q,[0,0,1]),beam)),beamSide=cross(beam,beamUp),mid=left.map((v,i)=>(v+right[i])/2);draw(cube,new Float32Array([...beam.map(v=>v*1.70),0,...beamUp.map(v=>v*.12),0,...beamSide.map(v=>v*.12),0,...mid,1]),dark);
for(let wheelIndex=0;wheelIndex<visual.wheels.length;wheelIndex++){const w=visual.wheels[wheelIndex];if(w.detached)continue;const flat=!garageOpen&&!!run.expedition.tyres[wheelIndex]?.punctured;const up=rotate(visual.q,[0,1,0]),localForward=rotate(visual.q,[Math.sin(w.steer),0,Math.cos(w.steer)]),axis=w.front?norm(cross(up,localForward)):beam,wheelUp=norm(cross(localForward,axis));let m=new Float32Array([...axis,0,...wheelUp,0,...localForward,0,...w.position.map((v,i)=>v-(i===1?w.visualSink||0:0)),1]);m=mul(m,rotateX(w.angle));const dirt=garageBuild.tires==='offroad';
 if(flat)m=mul(m,matrix(0,0,0,1,.84,.84));
 draw(detail.tyre,m,[.099,.103,.106]);
 draw(dirt?detail.lug:detail.rib,m,[.059,.063,.064]);
 draw(detail.steel,m,dirt?[.33,.35,.32]:[.78,.78,.72],-5);
 draw(detail.insert,m,[.045,.049,.048]);
 }
}
const npcMeshes={};for(const type of ['NIVA','KOPEIKA','TRACTOR']){const raw=npcGeometry(type,{shell,cabin,roof,bonnet,glazing});npcMeshes[type]=Object.fromEntries(Object.entries(raw).map(([key,data])=>[key,mesh(data.v,data.n)]));}
const raceRaw=npcGeometry('NIVA',{shell,cabin,roof,bonnet,glazing},true),raceMeshes=Object.fromEntries(Object.entries(raceRaw).map(([key,data])=>[key,mesh(data.v,data.n)]));
const raceLODMeshes=[raceMeshes,...[1,2].map(lod=>Object.fromEntries(Object.entries(npcGeometry('NIVA',null,true,lod)).map(([key,data])=>[key,mesh(data.v,data.n)])))],aiWheelAxle=new Float32Array([0,.88,0,0,-.25,0,0,0,0,0,.88,0,0,0,0,1]);
// Same GPU, same vehicle meshes, same live livery textures. No second WebGL context.
const showroomPreview=document.querySelector('#garage-screen .garage-preview');
let showroomAngle=-.70,showroomZoom=1,showroomIdle=0,showroomPointer=null,showroomDisplayLift=0;
const showroomWheels=Array.from({length:4},(_,i)=>({
 id:['FL','FR','RL','RR'][i],x:physics.wheels[i].x,z:physics.wheels[i].z,
 front:i<2,position:[0,CAR_CONFIG.wheelRadius,0],angle:0,steer:0,detached:false,visualSink:0
}));
function moveGarageCanvas(){
 if(canvas.parentNode!==showroomPreview)showroomPreview.appendChild(canvas);
 showroomIdle=0;showroomPointer=null;
 canvas.setAttribute('aria-label','3D Нива в гараже — вращай пальцем или правым стиком');
}
function restoreGarageCanvas(){
 if(canvas.parentNode!==canvasHome)canvasHome.insertBefore(canvas,canvasAnchor);
 showroomPointer=null;canvas.setAttribute('aria-label','Бесконечная сельская трасса');
}
canvas.addEventListener('pointerdown',e=>{
 if(!garageOpen)return;
 showroomPointer={id:e.pointerId,x:e.clientX,y:e.clientY};
 showroomIdle=6;
 try{canvas.setPointerCapture(e.pointerId);}catch{}
 e.preventDefault();
});
canvas.addEventListener('pointermove',e=>{
 if(!garageOpen||showroomPointer?.id!==e.pointerId)return;
 showroomAngle+=(e.clientX-showroomPointer.x)*.012;
 showroomZoom=Math.max(.74,Math.min(1.65,showroomZoom+(e.clientY-showroomPointer.y)*.0035));
 showroomPointer.x=e.clientX;showroomPointer.y=e.clientY;showroomIdle=5;
 e.preventDefault();
});
for(const type of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(type,e=>{
 if(showroomPointer?.id===e.pointerId)showroomPointer=null;
});
canvas.addEventListener('wheel',e=>{
 if(!garageOpen)return;
 showroomZoom=Math.max(.74,Math.min(1.65,showroomZoom+Math.sign(e.deltaY)*.06));
 showroomIdle=4;e.preventDefault();
},{passive:false});
function renderShowroom(dt,rawDt){
 const targetLift=(SUSPENSION_KITS[garageBuild.suspension]||SUSPENSION_KITS.stock).lift;
 showroomDisplayLift+=(targetLift-showroomDisplayLift)*(1-Math.exp(-8*dt));
 if(!showroomPointer){
  const x=gamepad.state.lookX||0,y=gamepad.state.lookY||0;
  if(Math.abs(x)>.04||Math.abs(y)>.04){
   showroomAngle+=x*dt*2.4;
   showroomZoom=Math.max(.74,Math.min(1.65,showroomZoom+y*dt*.9));
   showroomIdle=3;
  }else if(showroomIdle>0)showroomIdle-=dt;
  else showroomAngle+=dt*.24;
 }
 const pixelRatio=Math.min(devicePixelRatio||1,1.55,renderScale.update(rawDt));
 const w=Math.max(2,Math.round(canvas.clientWidth*pixelRatio));
 const h=Math.max(2,Math.round(canvas.clientHeight*pixelRatio));
 if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
 gl.viewport(0,0,w,h);gl.clearColor(.105,.16,.14,1);
 gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
 gl.useProgram(program);boundShape=null;
 const eye=[4.25*showroomZoom,2.65*showroomZoom,5.1*showroomZoom],aim=[0,1.03,0];
 const f=1/Math.tan(39*Math.PI/360),near=.05,far=90;
 pv=mul(new Float32Array([f/(w/h),0,0,0,0,f,0,0,0,0,(far+near)/(near-far),-1,0,0,2*far*near/(near-far),0]),view(eye,aim));
 gl.uniform3fv(loc.eye,eye);gl.uniform3fv(loc.skyFog,[.105,.16,.14]);
 gl.uniform3fv(loc.daylightColor,[1.02,1.04,1.01]);
 gl.uniform1f(loc.ambientLevel,1.18);gl.uniform1f(loc.wetness,0);gl.uniform1f(loc.headlights,0);
 gl.uniform1f(loc.headRange,ENVIRONMENT_CONFIG.headlightRange);
 gl.uniform3fv(loc.headOrigin,[0,0,0]);gl.uniform3fv(loc.headDirection,[0,0,1]);
 gl.uniform2f(loc.fogLimits,70,85);
 for(let i=0;i<2;i++){gl.uniform4f(loc['npcHead'+i],0,0,0,0);gl.uniform3fv(loc['npcDirection'+i],[0,0,1]);}
 draw(cube,matrix(0,-.22,0,11,.35,11),[.14,.20,.17]);
 draw(cylinder,matrix(0,-.035,0,6.1,.13,6.1),[.48,.40,.25]);
 draw(cylinder,matrix(0,.025,0,5.93,.12,5.93),[.25,.32,.275]);
 const prevMatrix=visual.matrix,prevWheels=visual.wheels,prevQ=visual.q;
 try{
  const c=Math.cos(showroomAngle),s=Math.sin(showroomAngle);
  visual.matrix=matrix(0,.10+showroomDisplayLift,0,1,1,1,showroomAngle);
  visual.q=[0,Math.sin(showroomAngle/2),0,Math.cos(showroomAngle/2)];
  for(let i=0;i<4;i++){
   const w=showroomWheels[i],x=w.x,z=w.z;
   w.position[0]=c*x+s*z;w.position[1]=CAR_CONFIG.wheelRadius+.10;w.position[2]=-s*x+c*z;
  }
  visual.wheels=showroomWheels;
  vehicle(eye);
 }finally{visual.matrix=prevMatrix;visual.wheels=prevWheels;visual.q=prevQ;}
}
function drawNPCs(){const vehicles=traffic.active.concat(world.sections.flatMap(s=>s.decorations.filter(d=>d.kind==='parked')));for(const n of vehicles){if(Math.hypot(n.x-car.x,n.z-car.z)>VIEW_CONFIG.drawDistance)continue;const mat=matrix(n.x,n.y,n.z,1,1,1,n.rotation),colors={BODY:n.npcType==='TRACTOR'?[.20,.44,.63]:NPC_COLORS[n.colorIndex||0],DARK:[.09,.10,.09],GLASS:[.24,.37,.41],METAL:[.64,.66,.61],LIGHT:[.88,.86,.69],RED:[.65,.18,.13]};for(const [key,shape] of Object.entries(npcMeshes[n.npcType]))draw(shape,mat,colors[key]);}}
function drawPickups(){for(const item of [...pickups.visible,...(world.openWorld?world.landmarks.filter(p=>p.inForest&&p.upgrade&&!expeditionSession?.found.has(p.upgrade)).map(p=>({...p,y:height(p.x,p.z),type:'REPAIR',phase:0})):[])]){if(Math.hypot(item.x-car.x,item.z-car.z)>180||traffic.active.some(n=>Math.hypot(n.x-item.x,n.z-item.z)<3.7))continue;const y=item.y+.6+.12*Math.sin(run.time*2+item.phase),root=matrix(item.x,y+.15,item.z,PICKUP_CONFIG.visualScale,PICKUP_CONFIG.visualScale,PICKUP_CONFIG.visualScale,run.time*.5+item.phase),paint=item.type==='FUEL'?[.20,.62,.28]:item.type==='REPAIR'?[.20,.53,.82]:[.65,.37,.13];function piece(x,yy,z,w,h,d,col=paint){draw(cube,mul(root,matrix(x,yy,z,w,h,d)),col);}draw(cylinder,matrix(item.x,item.y+.045,item.z,1.7,.035,1.7),paint);
 if(item.type==='FUEL'){piece(0,0,0,.46,.63,.23);piece(-.16,.40,0,.07,.16,.18);piece(.09,.46,0,.31,.07,.18);piece(.21,.34,0,.10,.08,.20,[.60,.15,.10]);piece(0,0,.126,.19,.25,.02,[.91,.86,.62]);}
 if(item.type==='REPAIR'){piece(0,0,0,.70,.40,.33);piece(0,.24,0,.28,.09,.12,[.74,.76,.71]);piece(0,0,.177,.40,.075,.02,[.96,.95,.85]);piece(0,0,.18,.075,.29,.02,[.96,.95,.85]);}
 if(item.type==='BEER'){draw(cylinder,mul(root,matrix(0,0,0,.25,.50,.25)),paint);draw(cylinder,mul(root,matrix(0,.36,0,.11,.24,.11)),[.26,.21,.12]);piece(0,.51,0,.13,.04,.13,[.86,.76,.49]);piece(0,0,.13,.17,.20,.015,[.93,.82,.53]);}}
}
function drawWinchRope(){
 if(!run.expedition.winch.tree||run.expedition.winch.broken||isRaceMode(gameMode))return;
 const a=physics.point([0,.70,2.28]),t=run.expedition.winch.tree,b=[t.x,(t.y??height(t.x,t.z))+1.1,t.z];
 const delta=b.map((v,i)=>v-a[i]),len=Math.hypot(...delta);if(len<.15||len>30)return;
 const dir=delta.map(x=>x/len),side=norm(cross([0,1,0],dir)),up=norm(cross(dir,side)),mid=a.map((x,i)=>(x+b[i])/2);
 const m=new Float32Array([...side.map(x=>x*.028),0,...up.map(x=>x*.028),0,...dir.map(x=>x*len),0,...mid,1]);
 draw(cube,m,[.72,.68,.49]);draw(cube,matrix(...b,.21,.20,.21),[.85,.66,.24]);
}
function drawDetachedParts(){
 for(const d of [run,...(isRaceMode(gameMode)?cup.ai.map(a=>a.run):[])].flatMap(r=>r.mechanical.partDebris||[])){
  if(!d.active)continue;
  const lamp=d.part==='fogLeft'||d.part==='fogRight';
  const model=mul(matrix(...d.p,1,1,1,d.yaw),rotateX(d.angle));
  if(lamp){
   draw(cube,mul(model,matrix(0,0,0,.36,.12,.18)),dark);
   draw(cylinder,mul(model,matrix(0,.08,.08,.21,.08,.21)),[.93,.75,.25]);
  }else{
   draw(cube,mul(model,matrix(0,0,0,1.93,.16,.19)),dark);
   for(const side of [-1,1])draw(cube,mul(model,matrix(side*.81,.06,0,.15,.22,.18)),chrome);
  }
 }
}
function drawDetachedWheels(){for(const d of [run,...(isRaceMode(gameMode)?cup.ai.map(a=>a.run):[])].flatMap(r=>r.mechanical.debris)){if(!d.active)continue;const m=mul(matrix(...d.p,1,1,1,d.yaw),rotateX(d.angle)),axle=(diameter,width)=>new Float32Array([0,diameter,0,0,-width,0,0,0,0,0,diameter,0,0,0,0,1]);draw(cylinder,mul(m,axle(CAR_CONFIG.wheelRadius*2,.25)),rubber);draw(cylinder,mul(m,axle(.53,.259)),chrome);}}
const runHUD={hp:document.querySelector('#hp-value'),fuel:document.querySelector('#fuel-value'),hpBar:document.querySelector('#hp-bar'),fuelBar:document.querySelector('#fuel-bar'),best:document.querySelector('#best'),beer:document.querySelector('#beer'),toast:document.querySelector('#run-toast'),results:document.querySelector('#run-results'),resultDistance:document.querySelector('#result-distance'),resultBest:document.querySelector('#result-best'),stats:document.querySelector('#result-stats')};

let touchWinchPull=false;
const recoveryPanel=document.querySelector('#recovery-panel');
const winchToggle=document.querySelector('#winch-toggle'),winchPull=document.querySelector('#winch-pull'),engineRestart=document.querySelector('#engine-restart');
winchToggle.addEventListener('click',()=>{if(!menuOpen&&!run.ended)run.expedition.toggleWinch();});
document.querySelector('#pressure-minus').addEventListener('click',()=>{if(!menuOpen&&!run.ended)run.expedition.setPressure(-.2);});
document.querySelector('#pressure-plus').addEventListener('click',()=>{if(!menuOpen&&!run.ended)run.expedition.setPressure(.2);});
engineRestart.addEventListener('click',()=>{if(run.expedition.restart())run.applyEngine(physics);else run.notify('ДЛЯ ЗАПУСКА ВЫЕДИ ИЗ ГЛУБОКОЙ ВОДЫ');});
winchPull.addEventListener('pointerdown',e=>{if(menuOpen||run.ended)return;touchWinchPull=true;try{winchPull.setPointerCapture(e.pointerId);}catch{}e.preventDefault();});
for(const event of ['pointerup','pointercancel','lostpointercapture'])winchPull.addEventListener(event,()=>{touchWinchPull=false;run.expedition.setPulling(false);});
winchPull.addEventListener('keydown',e=>{if(e.code==='Space'||e.code==='Enter'){touchWinchPull=true;e.preventDefault();}});
winchPull.addEventListener('keyup',()=>{touchWinchPull=false;run.expedition.setPulling(false);});
function updateRecoveryHUD(){
 const exp=run.expedition,winch=exp.winch;
 recoveryPanel.hidden=menuOpen||run.ended||(isRaceMode(gameMode)&&!isOffroadSprint(gameMode));
 const controllerPressure=document.querySelector('#controller-pressure');controllerPressure.hidden=recoveryPanel.hidden;
 if(recoveryPanel.hidden)return;
 controllerPressure.textContent='ШИНЫ '+exp.pressure.toFixed(1)+' БАР · A + / B −';
 winchToggle.hidden=!garageBuild.winch;
 winchPull.hidden=!garageBuild.winch;
 winchToggle.textContent=winch.tree?'ОТЦЕПИТЬ':'ЗАЦЕПИТЬ';
 winchPull.disabled=!winch.tree||winch.broken||winch.heat>=1;
 winchPull.classList.toggle('active',winch.pulling);
 engineRestart.hidden=!exp.engine.stalled;
 engineRestart.disabled=!exp.canRestart();
 document.querySelector('#pressure-label').textContent='ШИНЫ '+exp.pressure.toFixed(1)+' БАР';
 document.querySelector('#pressure-minus').disabled=exp.pressure<=.8;
 document.querySelector('#pressure-plus').disabled=exp.pressure>=2.2;
 const faults=exp.diagnostics;
 document.querySelector('#recovery-status').textContent=faults||(!garageBuild.winch?'ЛЕБЁДКА НЕ УСТАНОВЛЕНА':winch.broken?'ТРОС ПОРВАН':winch.tree?'ТРОС '+winch.length.toFixed(1)+' М · НАГРЕВ '+Math.round(winch.heat*100)+'%':'LB — ЗАЦЕПИТЬ · RB — ТЯНУТЬ');
}
const nightKey='derevnya.night.5km.v1';
const nightClock=document.querySelector('#night-clock');
let nightBest=null,night=null;
try{
 const t=Number(localStore?.getItem(nightKey));
 if(t>0&&Number.isFinite(t))nightBest=t;
}catch{}
function updateNightBest(){
 document.querySelector('#night-best').textContent=nightBest?'РЕКОРД '+formatTime(nightBest):'10 СЕКТОРОВ · НА ВРЕМЯ';
}
updateNightBest();
function nightTick(s){
 if(!night||run.ended)return;
 night.progress=Math.max(night.progress,s-18);
 // Dawn follows route progress so each run gets the same visibility.
 environment.forceHour=3+4*Math.max(0,Math.min(1,(night.progress-3000)/2000));
 if(night.elapsed>=night.deadline){
  night.result='ВРЕМЯ ВЫШЛО';
  run.finish(true);
  return;
 }
 if(night.progress<night.next)return;
 if(night.next===5000){
  const record=nightBest===null||night.elapsed<nightBest;
  if(record){
   nightBest=night.elapsed;
   try{localStore?.setItem(nightKey,String(nightBest));}catch{}
  }
  night.result=record?'НОВЫЙ РЕКОРД':'ФИНИШ';
  run.finish(true);
  return;
 }
 night.deadline+=33;
 run.notify('КП '+night.next/500+' · +33 С  /  '+formatTime(night.elapsed),2);
 night.next+=500;
}
function nightHUD(){
 nightClock.hidden=!night||menuOpen||run.ended||cup.countdown>0;
 if(!night||menuOpen)return;
 const left=Math.max(0,night.deadline-night.elapsed);
 nightClock.classList.toggle('urgent',left<10);
 nightClock.textContent=left.toFixed(1)+' С  ·  '+(night.next===5000?'ФИНИШ':'КП '+night.next/500)+'  '+Math.max(0,Math.ceil(night.next-night.progress))+' М';
 runHUD.best.textContent='5 КМ · '+formatTime(night.elapsed);
 if(!run.ended)return;
 document.querySelector('#result-kicker').textContent='НОЧНАЯ СМЕНА / 5 КМ';
 document.querySelector('#result-title').textContent=night.result||'НИВА УСТАЛА';
 document.querySelector('#result-primary-label').textContent='ВРЕМЯ';
 document.querySelector('#result-secondary-label').textContent='РЕКОРД';
 runHUD.resultDistance.textContent=formatTime(night.elapsed);
 runHUD.resultBest.textContent=formatTime(nightBest);
 runHUD.stats.textContent=Math.floor(Math.min(5000,night.progress))+' М · '+Math.ceil(run.hp)+'% ПРОЧНОСТИ · УДАРЫ '+run.stats.collisions;
}
function drawNightGate(){
 if(!night||night.next-night.progress>180)return;
 const s=night.next+18;
 const section=world.sections.find(q=>q.startDistance<=s&&q.startDistance+q.length>=s);
 if(!section)return;
 const p=world.point(section,(s-section.startDistance)/section.length);
 if(Math.hypot(car.x-p.x,car.z-p.z)>185)return;
 const root=matrix(p.x,p.y,p.z,1,1,1,p.yaw),edge=p.width/2+.8;
 const tint=night.next===5000?[1,.62,.12]:[.12,.91,.85];
 for(const sign of [-1,1]){
  draw(cube,mul(root,matrix(sign*edge,1.9,0,.18,4.6,.18)),[.19,.25,.28]);
  draw(cube,mul(root,matrix(sign*edge,2.7,0,.22,2.9,.22)),tint,0,1.5);
 }
 draw(cube,mul(root,matrix(0,4.2,0,edge*2+.22,.16,.2)),tint,0,1.5);
}

function updateRunHUD(){updateBaseHUD();nightHUD();}
function updateBaseHUD(){document.querySelector('#transmission').hidden=!!stadium;document.querySelector('#result-garage').hidden=!night&&!stadium&&!isOffroadSprint(gameMode);updateRecoveryHUD();if(menuOpen){runHUD.results.hidden=true;return;}document.querySelector('#reset').hidden=run.ended;if(typeof menuUntil!=='undefined'&&!transmissionPanel.hidden&&run.time>menuUntil){transmissionPanel.hidden=true;toggle.setAttribute('aria-expanded','false');}const faults=document.querySelector('#mechanical-status');faults.textContent=run.mechanical.indicators;faults.hidden=!faults.textContent;runHUD.hp.textContent=Math.ceil(run.hp);runHUD.fuel.textContent=Math.ceil(run.fuel)+'%';runHUD.hpBar.style.width=run.hp+'%';runHUD.fuelBar.style.width=run.fuel+'%';runHUD.hpBar.classList.toggle('critical',run.hp<=25);runHUD.fuelBar.classList.toggle('critical',run.fuel<=20);runHUD.best.textContent=isRaceMode(gameMode)?(isOffroadSprint(gameMode)?'ТРОФИ-СПРИНТ':'ДЕРЕВЕНСКИЙ КУБОК'):(gameMode===GAME_MODE.OFFROAD?'OFFROAD BEST ':'BEST ')+(run.best/1000).toFixed(1)+' KM';runHUD.beer.hidden=!run.beer||run.ended;const message=run.message,winchNotice=controllerMode&&/^(ТРОС ЗАКРЕПЛЁН|ТРОС ПОРВАН|ЛЕБЁДКА |НЕТ ДЕРЕВА ПЕРЕД МАШИНОЙ)/.test(message),pressureNotice=controllerMode&&message.startsWith('ДАВЛЕНИЕ ШИН:');const sideWinch=document.querySelector('#controller-winch-status');sideWinch.textContent=winchNotice?message:'';sideWinch.hidden=!winchNotice;runHUD.toast.textContent=(winchNotice||pressureNotice?'':message)||(run.fuel<=0&&!run.ended?'БЕНЗИН ЗАКОНЧИЛСЯ':'');runHUD.toast.hidden=!runHUD.toast.textContent;runHUD.results.hidden=!run.ended;document.querySelector('#result-primary-label').textContent=isRaceMode(gameMode)?'ПОЗИЦИЯ':'ПРОБЕГ';document.querySelector('#result-secondary-label').textContent=isRaceMode(gameMode)?'TOTAL TIME':'ЛУЧШИЙ';document.querySelector('#result-kicker').textContent=isRaceMode(gameMode)?(isOffroadSprint(gameMode)?'ТРОФИ-СПРИНТ / ЭКСПЕРИМЕНТ':'ДЕРЕВЕНСКИЙ КУБОК / v0.51'):gameMode===GAME_MODE.OFFROAD?'БЕСКОНЕЧНОЕ БЕЗДОРОЖЬЕ / v0.51':'НИВА УСТАЛА / v0.51';document.querySelector('#result-title').textContent=isRaceMode(gameMode)?(cup.result?.dnf?'DNF · НИВА УСТАЛА':'ФИНИШ'):'ЗАЕЗД ОКОНЧЕН';if(run.ended&&isRaceMode(gameMode)){runHUD.resultDistance.textContent='ПОЗИЦИЯ '+(cup.result?.position||cup.position())+'/'+cup.racers.length;runHUD.resultBest.textContent=formatTime(cup.result?.time??cup.time);runHUD.stats.textContent=(world.finiteRace?(world.raceLength/1000)+' KM':'BEST LAP '+formatTime(cup.result?.bestLap))+' · ПОБЕДЫ '+cup.stats.wins+' · ГОНОК '+cup.stats.races;}else if(run.ended){runHUD.resultDistance.textContent=(run.distance/1000).toFixed(1)+' KM';runHUD.resultBest.textContent=(run.best/1000).toFixed(1)+' KM';const s=run.stats;runHUD.stats.textContent=`ДЕРЕВЬЯ ${s.trees} · ЗАБОРЫ ${s.fences} · ЗНАКИ ${s.signs} · ПИВО ${s.beers} · УДАРЫ ${s.collisions} · ПЕРЕВОРОТЫ ${s.rollovers} · ПРИЗЕМЛЕНИЯ ${s.hardLandings}`;}}
function startRun(mode=gameMode){stadium?.dispose();stadium=null;if(!Object.values(GAME_MODE).includes(mode))return false;run.expedition.setPulling(false);restoreGarageCanvas();garageOpen=false;document.querySelector('#garage-screen').hidden=true;closeExit();clear();closeExpeditionMap();for(const slot of chunkSlots.values())freeSlots.push(slot);chunkSlots.clear();meshRevision=-1;
 if(savedGarageBuild){garageBuild=savedGarageBuild;savedGarageBuild=null;}expeditionSession=null;
 if(mode===GAME_MODE.EXPEDITION){savedGarageBuild=garageBuild;garageBuild={...STOCK_BUILD};world=new ExpeditionWorld(randomSeed(world.seed),environment);}else if(mode===GAME_MODE.SLAUGHTER)world=new StadiumWorld(randomSeed(world.seed),environment);else world=originalWorld;
 for(const system of [collisions,props,traffic,animals,farmers,pickups,checkpoints,cup,raceDecor])system.world=world;
 run.aborted=false;gameplayClock.reset();environmentClock.reset();gameMode=mode;offroadNoticeSection=-1;if(!isRaceMode(mode)){cameraMode='CHASE';orbit.yaw=0;orbit.elevation=CAMERA_CONFIG.chaseElevation;orbit.idle=0;cameraSnap=true;}menuOpen=false;controllerHelp.hidden=true;document.body.classList?.remove('menu-open');document.querySelector('#main-menu').hidden=true;cup.clear();run.save();run.setMode(mode);run.garageBuild=isRaceMode(mode)&&!isOffroadSprint(mode)?null:garageBuild;run.mechanical.build=run.garageBuild;// Niva full-time 4x4 across all remaining modes.
physics.c=suspensionConfig({...CAR_CONFIG,mapLimit:Infinity},isRaceMode(mode)&&!isOffroadSprint(mode)?STOCK_BUILD:garageBuild);
const bodyStyle=run.garageBuild?.bodyStyle;
if(bodyStyle==='pickup'||bodyStyle==='van'){
 const van=bodyStyle==='van',mass=van?1430:1190;
 physics.c={...physics.c,mass,inertia:CAR_CONFIG.inertia.map((v,i)=>v*mass/CAR_CONFIG.mass*(i===2&&van?1.14:1))};
}
for(const w of physics.wheels){w.x=(w.id.endsWith('L')?-1:1)*physics.c.track/2;w.z=(w.front?1:-1)*physics.c.wheelbase/2;}
physics.state.offroadMode=mode===GAME_MODE.OFFROAD||mode===GAME_MODE.EXPEDITION||isOffroadSprint(mode);physics.state.offroadTires=!!run.garageBuild&&garageBuild.tires==='offroad';run.randomFailures=mode===GAME_MODE.ENDLESS;physics.state.turboInstalled=!!run.garageBuild&&garageBuild.engine==='turbo';document.querySelector('#boost-hud').hidden=!physics.state.turboInstalled;document.querySelector('#controller-boost-dial').hidden=!physics.state.turboInstalled;feedback.intensity=isOffroadSprint(mode)?1.8:isRaceMode(mode)?1:2.35;music.suspended=false;if(world.arena)music.preload('ARENA',true);music.setPool('CIRCUIT_START',true,!world.arena);document.body.classList?.toggle('circuit-mode',isRaceMode(mode));document.body.classList?.toggle('expedition-mode',world.openWorld===true);raceDecor.clear();transmissionPanel.hidden=true;toggle.setAttribute('aria-expanded','false');menuUntil=0;night=mode===GAME_MODE.NIGHT?{progress:0,next:500,deadline:55,elapsed:0}:null;
const nextSeed=night?730512:randomSeed(world.seed);environment.reset(nextSeed);
if(night){environment.forceHour=3;environment.forceWeather='CLEAR';environment.update(0);}if(world.arena){environment.forceWeather='CLEAR';environment.forceHour=15;environment.update(0);}rain.reset(nextSeed);world.offroadMode=mode===GAME_MODE.OFFROAD||mode===GAME_MODE.EXPEDITION||isOffroadSprint(mode);if(gameMode===GAME_MODE.CIRCUIT)buildCircuit(world,nextSeed);else if(isRaceMode(gameMode))buildSprint(world,nextSeed,gameMode);else world.reset(nextSeed);animals.clear();farmers.clear();run.reset();run.expedition.bind(physics,world);if(!world.openWorld)checkpoints.reset();feedback.seed=world.seed;Object.assign(physics.state,{arcadeDrive:null,runEnded:false,engineRunning:true,enginePowerFactor:1,transferRange:'H',centerLocked:false,rearLocked:false,frontLocked:false,pendingRange:null,pendingCenter:null,pendingRear:null,pendingFront:null,rearLockInstalled:!world.openWorld,frontLockInstalled:!world.openWorld,hp:100,fuel:100});eventAudio.clear();if(world.openWorld){const p=world.start;resetToRoad({recoveryPoint:{...p,yaw:world.map.roadAt(p.x,p.z)?.yaw||Math.PI}},0);expeditionSession=new ExpeditionSession(world,run,physics,{animals,farmers});run.notify('12 ЯЩИКОВ НА БОРТУ · НАЙДИ ТЮНИНГ И ДОСТАВЬ ПИВО',5);}else resetToRoad(world.sections[0],18/world.sections[0].length);run.body=physics;run.mechanical.bind(physics,world.seed);run.applyEngine(physics);if(isRaceMode(gameMode)){cup.start();raceDecor.build();cup.decor=raceDecor;syncWorldMeshes();for(const ai of cup.ai)ai.feedback.onEvent(e=>{if(Math.hypot(ai.body.p[0]-physics.p[0],ai.body.p[2]-physics.p[2])<70)eventAudio.play(e);});visual.reset();hood.reset(visual);car.x=physics.p[0];car.y=physics.p[1];car.z=physics.p[2];car.a=visual.yaw;car.v=0;focus=[car.x,car.y+1.05,car.z];cameraSnap=true;}else if(world.arena){cup.countdown=0;stadium=new CowStadium(world,physics,run,animals,raceDecor,music,localStore);syncWorldMeshes();}else if(!world.openWorld)cup.startSolo();else{cup.countdown=0;physics.state.startLock=false;music.setPool('ENDLESS',true);}labelLayout.reset();updateRunHUD();updateRaceHUD();}
runHUD.beer.addEventListener('click',()=>{run.drink();updateRunHUD();});document.querySelector('#restart-run').addEventListener('click',()=>{if(run.ended)startRun();});feedback.onEvent(e=>{if(e.type==='EXPEDITION_DELIVERED'){music.finale();clear();}if(e.type==='RUN_END'&&stadium){run.ended=false;stadium.finish();clear();return;}if(e.type==='RUN_END'||e.type==='CUP_END'){if(isRaceMode(gameMode))if(e.type==='RUN_END')cup.finish(true);music.finale();clear();updateRunHUD();}});document.addEventListener('visibilitychange',()=>{if(document.hidden)run.save();});
const hud={gear:document.querySelector('#gear'),rpm:document.querySelector('#rpm'),range:document.querySelector('#range'),center:document.querySelector('#center-lock'),rear:document.querySelector('#rear-lock'),front:document.querySelector('#front-lock'),wheels:document.querySelector('#wheel-status')};
function updateHUD(){const s=physics.state,wear=run.mechanical.lockWear||{},fault=run.mechanical.lockFaults||{};
 const status=(key)=>((key==='front'&&s.frontLockInstalled===false)||(key==='rear'&&s.rearLockInstalled===false))?'НЕТ':fault[key]==='JAMMED'?'ЗАКЛИН':fault[key]?'СЛОМАН':Math.round(100-(wear[key]||0))+'%';
 document.querySelector('#lock-diagnostics').textContent='БЛОКИРОВКИ: F '+status('front')+' · C '+status('center')+' · R '+status('rear');
 hud.gear.textContent=s.currentGear<0?'R':s.currentGear;
 document.querySelector('#range-indicator').textContent=s.transferRange;
 for(const [id,active] of [['#center-indicator',s.centerLocked],['#rear-indicator',s.rearLocked],['#front-indicator',s.frontLocked]])
  document.querySelector(id).classList.toggle('lit',active);
hud.rpm.textContent=Math.round(s.currentRPM)+' RPM';hud.range.textContent=s.pendingRange?'H/L · WAIT':'H/L · '+s.transferRange;hud.center.textContent=fault.center?'C LOCK · '+(fault.center==='JAMMED'?'ЗАКЛИН':'СЛОМАН'):s.pendingCenter?'C LOCK · WAIT':'C LOCK '+(s.centerLocked?'ON':'OFF');hud.rear.textContent=fault.rear?'R LOCK · '+(fault.rear==='JAMMED'?'ЗАКЛИН':'СЛОМАН'):s.pendingRear?'R LOCK · WAIT':'R LOCK '+(s.rearLocked?'ON':'OFF');hud.front.textContent=fault.front?'F LOCK · '+(fault.front==='JAMMED'?'ЗАКЛИН':'СЛОМАН'):s.pendingFront?'F LOCK · WAIT':'F LOCK '+(s.frontLocked?'ON':'OFF');hud.center.classList.toggle('active',s.centerLocked);hud.rear.classList.toggle('active',s.rearLocked);hud.front.classList.toggle('active',s.frontLocked);hud.range.classList.toggle('active',s.transferRange==='L');for(const [key,button] of [['center',hud.center],['rear',hud.rear],['front',hud.front]])button.classList.toggle('broken',!!fault[key]);for(const [button,installed] of [[hud.rear,s.rearLockInstalled],[hud.front,s.frontLockInstalled]]){button.disabled=installed===false;if(installed===false)button.textContent=button===hud.rear?'R LOCK · НАЙТИ':'F LOCK · НАЙТИ';}hud.center.setAttribute('aria-pressed',String(s.centerLocked));hud.rear.setAttribute('aria-pressed',String(s.rearLocked));hud.front.setAttribute('aria-pressed',String(s.frontLocked));document.querySelector('#surface').textContent=[...new Set(physics.wheels.filter(w=>w.contact).map(w=>w.surfaceType||'DIRT'))].join(' / ');if(debug&&!transmissionPanel.hidden)hud.wheels.innerHTML=physics.wheels.map(w=>`<i class="${w.contact&&w.load>100?'contact':'air'}" title="${w.id}: ${Math.round(w.load)} N">${w.id} ${w.surfaceType||'DIRT'}${Math.abs(w.slipRatio)>.22&&w.contact?' ↻':''}</i>`).join('');}
hud.range.addEventListener('click',()=>{physics.requestRange();menuUntil=run.time+4;});hud.center.addEventListener('click',()=>{physics.requestCenter();menuUntil=run.time+4;});hud.rear.addEventListener('click',()=>{physics.requestRear();menuUntil=run.time+4;});hud.front.addEventListener('click',()=>{physics.requestFront();menuUntil=run.time+4;});const hand=document.querySelector('#handbrake');let handPointer=null;const resetHand=()=>{const id=handPointer;handPointer=null;handHeld=false;hand.classList.remove('active');if(id!==null)try{hand.releasePointerCapture?.(id);}catch{}};pedalResets.push(resetHand);hand.addEventListener('pointerdown',e=>{if(handPointer!==null)return;handPointer=e.pointerId;handHeld=true;try{hand.setPointerCapture(e.pointerId);}catch{}hand.classList.add('active');e.preventDefault();});for(const type of ['pointerup','pointercancel','lostpointercapture'])hand.addEventListener(type,e=>{if(e.pointerId===handPointer)resetHand();});for(const target of [document,window])target.addEventListener('pointerup',e=>{if(e.pointerId===handPointer)resetHand();if(e.pointerId===brakePointer)pedalResets[1]();});document.querySelector('#reset').addEventListener('click',()=>rescue());
const transmissionPanel=document.querySelector('#transmission-panel'),toggle=document.querySelector('#transmission');let menuUntil=0;transmissionPanel.hidden=true;toggle.addEventListener('click',()=>{if(stadium)return;transmissionPanel.hidden=!transmissionPanel.hidden;menuUntil=run.time+6;toggle.setAttribute('aria-expanded',String(!transmissionPanel.hidden));});
function resetToRoad(section=world.current,u=.15){tracks.clear();clear();feedback.clear();collisions.clear();props.clear();traffic.clear();animals.clear();farmers.clear();const p=world.point(section,u);physics.reset(p.x,p.z,p.yaw);physics.previousPose=null;visual.reset();hood.reset(visual);cameraSnap=true;orbit.yaw=0;orbit.elevation=CAMERA_CONFIG.chaseElevation;focus=[p.x,p.y+1.2,p.z];camera=[p.x-Math.sin(p.yaw)*8,p.y+5,p.z-Math.cos(p.yaw)*8];world.update(p.x,p.z);syncWorldMeshes();}
const debugPanel=document.querySelector('#debug-panel');debugPanel.hidden=!debug;document.querySelector('#next-section').addEventListener('click',()=>{const next=world.sections.find(s=>s.id===world.current.id+1);if(next)resetToRoad(next);});document.querySelector('#regenerate').addEventListener('click',()=>startRun());let measuredFPS=60;function updateDebug(){if(debug)document.querySelector('#debug-info').textContent=`${profiler.text()} · DPR ${renderScale.dpr} · ACTIVE OBJECTS ${(profiler.staticObjects||0)+cup.racers.length+raceDecor.spectators.length+animals.active.length+farmers.active.length} · ${gameMode} · ${music.pool||"—"} · ${world.current.mode} · ${world.current.type} #${world.current.id+1} · SEED ${world.seed} · ${world.sections.length} секций · ${Math.round(measuredFPS)} FPS · ${Math.round(physics.state.vehicleSpeed)} км/ч · G ${physics.state.currentGear} · ${Math.round(physics.state.currentRPM)} RPM · ${physics.state.shiftEventTime?physics.state.shiftEvent: ''} · THR ${Math.round(physics.state.throttle*100)}% RAW ${gasDebug.rawGasInput.toFixed(2)} vehicleThrottle ${physics.state.throttle.toFixed(2)} activeGasPointerId ${gasDebug.activeGasPointerId} pointerActive ${gasDebug.pointerActive} gasTouchY ${gasDebug.gasTouchY} STATE ${exitPaused?"PAUSED":menuOpen?"MENU":run.ended?"RESULT":cup.countdown>0?"START_LOCK":"RUN"} · ${cameraMode} · R LOCK ${physics.state.rearLocked?'ON':'OFF'} · F LOCK ${physics.state.frontLocked?'ON':'OFF'} · SPLIT ${(100*(physics.state.torqueSplit?.[0]??.5)).toFixed(0)}/${(100*(physics.state.torqueSplit?.[1]??.5)).toFixed(0)} · ${physics.wheels.map(w=>w.id+':'+w.surfaceType+'/'+(w.wheelSlip||0).toFixed(2)).join(' ')} · ${world.current.biomeProfile.type} ${world.current.surface} · ${traffic.debug(world.locate(physics.p[0],physics.p[2]).s)} · ${environment.timeOfDay} ${environment.hour.toFixed(1)}h ${environment.weatherState} RAIN ${environment.rainIntensity.toFixed(2)} LIGHTS ${environment.headlights?'ON':'OFF'} PUDDLES ×${environment.puddleMultiplier.toFixed(2)} COWS ${animals.active.filter(a=>a.type==='COW').length} CHICKENS ${animals.active.filter(a=>a.type==='CHICKEN').length} · HP ${run.hp.toFixed(1)} FUEL ${run.fuel.toFixed(1)}% ${run.orientation} · FUEL RATE ${fuelRate(physics.state).toFixed(3)}/s ${(fuelRate(physics.state)*60).toFixed(2)}/min · RANDOM NEXT ${run.mechanical.nextRandomFailureDistance} ROLL ${run.mechanical.lastRandomFailureRoll??"—"} · FARMERS ${farmers.active.length} CROWD ${raceDecor.spectators.filter(a=>a.active).length} AI ${cup.ai.length} MUSIC ${music.musicFileResolved||"—"} · FRONT ${run.mechanical.frontDriveActive} REAR ${run.mechanical.rearDriveActive} WHEEL ${run.mechanical.detachedWheel||"—"} · FAILURE ${run.mechanical.lastFailure} · IMPACT ${(run.lastImpactDamage||0).toFixed(1)} HP · PICKUPS ${pickups.visible.length} · DEBRIS ${props.debris.filter(d=>d.active).length} · GRASS ${physics.wheels.filter(w=>w.surfaceType==='GRASS').length}/4 · FX ${feedback.emitters.length}/${feedback.activeParticles} · TREE ${collisions.lastHit.type} ${(collisions.lastHit.impulse/1000).toFixed(1)}kNs · LAND ${feedback.landingImpact.toFixed(1)}m/s · X ${(physics.p[0]+world.offset[0]).toFixed(1)} Z ${(physics.p[2]+world.offset[1]).toFixed(1)}`;document.querySelector('#distance').textContent=((night?night.progress:run.distance)/1000).toFixed(1)+' KM';const next=world.sections.find(s=>s.id===world.current.id+1);}

let portraitPaused=false;
function updateOrientation(){const portrait=!!window.matchMedia?.('(orientation: portrait) and (pointer: coarse)').matches;if(portrait!==portraitPaused){clear();portraitPaused=portrait;}document.querySelector('#rotate-hint').setAttribute('aria-hidden',String(!portrait));}
window.addEventListener('resize',updateOrientation);window.addEventListener('orientationchange',updateOrientation);updateOrientation();

// Shared tapered layers for crowns as trees tip over.
const fallenCrown=(()=>{
 const batch={v:[],n:[]};
 for(let i=0;i<7;i++){
  const point=j=>[Math.cos(j*2*Math.PI/7)*.5,-.5,Math.sin(j*2*Math.PI/7)*.5];
  polygonMesh([point(i),[0,.5,0],point(i+1)],batch);
  polygonMesh([point(i+1),[0,-.63,0],point(i)],batch);
 }
 return mesh(batch.v,batch.n);
})();
function drawFallingTrees(){for(const fall of [collisions,...(isRaceMode(gameMode)?cup.ai.map(a=>a.trees):[])].flatMap(c=>c.falling)){const d=fall.tree,h=d.scale,a=Math.min(Math.PI*.49,(fall.age/1.05)**1.5*Math.PI*.49),up=[fall.direction[0]*Math.sin(a),Math.cos(a),fall.direction[1]*Math.sin(a)],right=[fall.direction[1],0,-fall.direction[0]],front=cross(right,up),base=[d.x,d.y,d.z];function piece(height,width,length,col,shape=cube){const center=base.map((v,i)=>v+up[i]*height);draw(shape,new Float32Array([...right.map(v=>v*width),0,...up.map(v=>v*length),0,...front.map(v=>v*width),0,...center,1]),col);}piece(h*.5,(d.radius||.125)*2,h,terrainColors.TRUNK);for(let i=0;i<3;i++)piece(h*(.68+.273*i),h*(d.variant===1?.8:.68)*(1-.227*i),h*.62,d.variant===1?terrainColors.LEAVES_LIGHT:terrainColors.LEAVES,fallenCrown);}}
const particleProgram=gl.createProgram();gl.attachShader(particleProgram,shader(gl.VERTEX_SHADER,`attribute vec3 particlePosition;attribute vec4 particleColor;attribute float particleSize;uniform mat4 particleVP;uniform float viewportHeight;varying vec4 tint;void main(){gl_Position=particleVP*vec4(particlePosition,1.);gl_PointSize=clamp(particleSize*viewportHeight/max(1.,gl_Position.w),2.,64.);tint=particleColor;}`));gl.attachShader(particleProgram,shader(gl.FRAGMENT_SHADER,`precision mediump float;varying vec4 tint;void main(){vec2 q=(gl_PointCoord-.5)*2.;
 if(tint.a<0.){
  q.x=1.36*q.x+.29*q.y;
  float r=dot(q,q);
  gl_FragColor=vec4(tint.rgb*(.82-.35*q.y),-tint.a*(1.-smoothstep(.58,1.,r)));
 }else{
  float r=length(q);
  gl_FragColor=vec4(tint.rgb,tint.a*(1.-smoothstep(.12,1.,r)));
 }}`));gl.linkProgram(particleProgram);if(!gl.getProgramParameter(particleProgram,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(particleProgram));const particleBuffer=gl.createBuffer(),particleData=new Float32Array(feedback.particles.length*8),particleLoc={};for(const key of ['particlePosition','particleColor','particleSize'])particleLoc[key]=gl.getAttribLocation(particleProgram,key);for(const key of ['particleVP','viewportHeight'])particleLoc[key]=gl.getUniformLocation(particleProgram,key);gl.bindBuffer(gl.ARRAY_BUFFER,particleBuffer);gl.bufferData(gl.ARRAY_BUFFER,particleData.byteLength,gl.DYNAMIC_DRAW);
function drawParticles(vp,viewportHeight){let count=0;for(const p of [feedback,...(isRaceMode(gameMode)?cup.ai.map(a=>a.feedback):[])].flatMap(f=>f.particles))if(p.active){if(count>=feedback.particles.length)break;const fade=1-p.age/p.life,alpha=p.type==='dust'?.29*fade:p.type==='smoke'?.38*fade:p.type==='mudSplash'?-fade:.85*fade;const offset=count*8;for(let i=0;i<3;i++){particleData[offset+i]=p.p[i];particleData[offset+3+i]=p.color[i];}particleData[offset+6]=alpha;particleData[offset+7]=p.size*(p.type==='mudSplash'?.62:1);count++;}if(!count)return;gl.useProgram(particleProgram);gl.bindBuffer(gl.ARRAY_BUFFER,particleBuffer);gl.bufferSubData(gl.ARRAY_BUFFER,0,particleData.subarray(0,count*8));for(const key of ['p','n','t'])gl.disableVertexAttribArray(loc[key]);for(const [key,size,offset] of [['particlePosition',3,0],['particleColor',4,12],['particleSize',1,28]]){gl.enableVertexAttribArray(particleLoc[key]);gl.vertexAttribPointer(particleLoc[key],size,gl.FLOAT,false,32,offset);}gl.uniformMatrix4fv(particleLoc.particleVP,false,vp);gl.uniform1f(particleLoc.viewportHeight,viewportHeight);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);profiler.drawCalls++;gl.drawArrays(gl.POINTS,0,count);gl.depthMask(true);gl.disable(gl.BLEND);for(const key of ['particlePosition','particleColor','particleSize'])gl.disableVertexAttribArray(particleLoc[key]);gl.useProgram(program);boundShape=null;}
function drawPropDebris(){for(const d of [props,...(isRaceMode(gameMode)?cup.ai.map(a=>a.props):[])].flatMap(p=>p.debris))if(d.active){const m=mul(matrix(...d.p,1,1,1),rotateX(d.angle)),shape=mul(m,matrix(0,0,0,...d.size));draw(cube,shape,d.kind==='sign'?[.88,.88,.81]:d.kind==='metal'?[.42,.48,.47]:terrainColors.FENCE);}}
// One small reusable text atlas serves every generated sign.
const signNames=[...BIOME_CONFIG.names,'ДЕРЕВЕНСКИЙ КУБОК','ФИНИШ','СКЛАД ПИВА','ШИНОМОНТАЖ','ЛЕСОПИЛКА','УСИЛЕННАЯ ПОДВЕСКА','СТАРЫЙ ГАРАЖ','РЕМОНТНАЯ БАЗА','ЗАПРАВКА','МАЛЫЕ ПЕНЬКИ','ГЛУХОМАНЬ','ЛЕСНАЯ МАСТЕРСКАЯ','ДЕРЕВНЯ БУХАЛОВО'],atlas=document.createElement('canvas');atlas.width=1024;atlas.height=2048;const atlasContext=atlas.getContext('2d');atlasContext.fillStyle='#eeeee4';atlasContext.fillRect(0,0,1024,2048);for(let i=0;i<signNames.length;i++){const x=(i%4)*256,y=Math.floor(i/4)*96;atlasContext.strokeStyle='#252b26';atlasContext.lineWidth=3;atlasContext.strokeRect(x+4,y+4,248,88);atlasContext.fillStyle='#202921';atlasContext.textAlign='center';atlasContext.textBaseline='middle';let lines=[signNames[i]];if(signNames[i].length>14&&signNames[i].includes(' ')){const words=signNames[i].split(' '),middle=Math.ceil(words.length/2);lines=[words.slice(0,middle).join(' '),words.slice(middle).join(' ')];}let font=lines.length>1?28:34;atlasContext.font='bold '+font+'px sans-serif';while(font>15&&lines.some(text=>(atlasContext.measureText?.(text).width||0)>232)){font--;atlasContext.font='bold '+font+'px sans-serif';}for(let j=0;j<lines.length;j++)atlasContext.fillText(lines[j],x+128,y+48+(j-(lines.length-1)/2)*32);}

const signTexture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,signTexture);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,atlas);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
const signProgram=gl.createProgram();gl.attachShader(signProgram,shader(gl.VERTEX_SHADER,`attribute vec2 signVertex;uniform mat4 signMVP;uniform vec4 signRow;varying vec2 signUV;void main(){gl_Position=signMVP*vec4(signVertex,0.,1.);signUV=signRow.xy+vec2(signVertex.x+.5,.5-signVertex.y)*signRow.zw;}`));gl.attachShader(signProgram,shader(gl.FRAGMENT_SHADER,`precision mediump float;uniform sampler2D signAtlas;varying vec2 signUV;void main(){gl_FragColor=texture2D(signAtlas,signUV);}`));gl.linkProgram(signProgram);if(!gl.getProgramParameter(signProgram,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(signProgram));const signLoc={v:gl.getAttribLocation(signProgram,'signVertex'),m:gl.getUniformLocation(signProgram,'signMVP'),r:gl.getUniformLocation(signProgram,'signRow'),tex:gl.getUniformLocation(signProgram,'signAtlas')},signBuffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,signBuffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-.5,-.5,.5,-.5,-.5,.5,.5,-.5,.5,.5,-.5,.5]),gl.STATIC_DRAW);
function drawSigns(){gl.useProgram(signProgram);for(const key of ['p','n','t'])gl.disableVertexAttribArray(loc[key]);gl.bindBuffer(gl.ARRAY_BUFFER,signBuffer);gl.vertexAttribPointer(signLoc.v,2,gl.FLOAT,false,0,0);gl.enableVertexAttribArray(signLoc.v);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,signTexture);gl.uniform1i(signLoc.tex,0);function board(text,m){const index=Math.max(0,signNames.indexOf(text));gl.uniform4f(signLoc.r,(index%4)*.25,Math.floor(index/4)*96/2048,.25,96/2048);gl.uniformMatrix4fv(signLoc.m,false,mul(pv,m));profiler.drawCalls++;gl.drawArrays(gl.TRIANGLES,0,6);}if(isRaceMode(gameMode)){const p=world.atDistance(CIRCUIT_CONFIG.startLine);board('ДЕРЕВЕНСКИЙ КУБОК',matrix(p.x,p.y+5.3,p.z+.01,10.8,.72,1,p.yaw+Math.PI));if(world.finiteRace){const q=world.atDistance(world.raceFinishS);board('ФИНИШ',matrix(q.x,q.y+5.3,q.z+.01,10.8,.72,1,q.yaw+Math.PI));}}for(const section of world.sections)for(const d of section.decorations)if(d.kind==='sign'&&!d.broken)board(d.text,matrix(d.x,d.y+2.15,d.z,d.width,d.height,1,d.rotation+Math.PI));for(const d of props.debris)if(d.active&&d.kind==='sign')board(d.text,mul(matrix(...d.p,1,1,1),mul(rotateX(d.angle),matrix(0,0,.055,d.size[0],d.size[1],1))));gl.disableVertexAttribArray(signLoc.v);gl.useProgram(program);boundShape=null;}
const skyProgram=gl.createProgram();gl.attachShader(skyProgram,shader(gl.VERTEX_SHADER,`attribute vec2 skyVertex;varying vec2 skyUV;void main(){skyUV=skyVertex;gl_Position=vec4(skyVertex,1.,1.);}`));gl.attachShader(skyProgram,shader(gl.FRAGMENT_SHADER,`precision mediump float;varying vec2 skyUV;uniform vec3 skyRight;uniform vec3 skyUp;uniform vec3 skyForward;uniform vec2 skyLens;uniform vec3 skyTopColor;uniform vec3 skyHorizonColor;uniform float skyRain;uniform float skyAmbient;uniform float skyTime;float softCloud(vec2 p){return sin(p.x*.9+sin(p.y*.7))*sin(p.y*.8)+.3*sin(p.x*1.8+p.y*.9);}void main(){vec3 ray=normalize(skyForward+skyRight*skyUV.x*skyLens.x+skyUp*skyUV.y*skyLens.y);float h=clamp(ray.y,0.,1.);vec3 col=mix(skyHorizonColor,skyTopColor,pow(h,.55));vec2 cloud=ray.xz/max(.22,ray.y+.18)*2.4;float cover=smoothstep(.62,1.2,softCloud(cloud+vec2(skyTime*.008,0.))-skyRain*.5);cover*=smoothstep(.02,.30,h);col=mix(col,mix(vec3(.96,.97,.96),vec3(.38,.42,.47),skyRain)*skyAmbient,cover*(.54+skyRain*.30));float sun=pow(max(0.,dot(ray,normalize(vec3(-.5,.85,.3)))),70.);col+=vec3(.10,.08,.045)*sun*skyAmbient*(1.-skyRain);float star=pow(max(0.,sin(ray.x*350.)*sin(ray.z*413.)*sin(ray.y*293.)),40.);col+=vec3(.45,.49,.58)*star*(1.-smoothstep(.28,.48,skyAmbient))*(1.-skyRain);gl_FragColor=vec4(col,1.);}`));gl.linkProgram(skyProgram);if(!gl.getProgramParameter(skyProgram,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(skyProgram));const skyLoc={v:gl.getAttribLocation(skyProgram,'skyVertex')};for(const key of ['skyRight','skyUp','skyForward','skyLens','skyTopColor','skyHorizonColor','skyRain','skyAmbient','skyTime'])skyLoc[key]=gl.getUniformLocation(skyProgram,key);const skyBuffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,skyBuffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
function drawSky(eye,aim,up,aspect,f){const forward=norm(aim.map((v,i)=>v-eye[i])),right=norm(cross(forward,up)),vertical=cross(right,forward);gl.useProgram(skyProgram);gl.disable(gl.DEPTH_TEST);gl.depthMask(false);for(const key of ['p','n','t'])gl.disableVertexAttribArray(loc[key]);gl.bindBuffer(gl.ARRAY_BUFFER,skyBuffer);gl.vertexAttribPointer(skyLoc.v,2,gl.FLOAT,false,0,0);gl.enableVertexAttribArray(skyLoc.v);gl.uniform3fv(skyLoc.skyRight,right);gl.uniform3fv(skyLoc.skyUp,vertical);gl.uniform3fv(skyLoc.skyForward,forward);gl.uniform2f(skyLoc.skyLens,aspect/f,1/f);gl.uniform3fv(skyLoc.skyTopColor,environment.skyTop);gl.uniform3fv(skyLoc.skyHorizonColor,environment.skyHorizon);gl.uniform1f(skyLoc.skyRain,environment.rainIntensity);gl.uniform1f(skyLoc.skyAmbient,environment.ambient);gl.uniform1f(skyLoc.skyTime,environment.time);profiler.drawCalls++;gl.drawArrays(gl.TRIANGLES,0,3);gl.disableVertexAttribArray(skyLoc.v);gl.depthMask(true);gl.enable(gl.DEPTH_TEST);gl.useProgram(program);boundShape=null;}
let camera=[spawn.x,spawn.y+5.2,spawn.z+8.7],last=0;gl.enable(gl.DEPTH_TEST);gl.clearColor(.79,.87,.94,1);const speed=document.querySelector('#speed'),gear=document.querySelector('#gear');function frame(t){let renderStamp=profiler.now();profiler.drawCalls=0;const rawDt=(t-last)/1000||.016,dt=Math.min(rawDt,.05);last=t;if(Date.now()>controllerNoticeUntil)document.querySelector('#controller-notice').hidden=true;gamepad.poll(dt,menuOpen||exitPaused||run.ended||!!expeditionSession?.mapOpen,garageOpen);run.expedition.setPulling(!menuOpen&&!exitPaused&&!run.ended&&!expeditionSession?.mapOpen&&(!!gamepad.state.winchPull||!!touchWinchPull));updatePlayerInput();if(menuOpen||exitPaused||run.ended){playerInput.throttle=playerInput.brake=0;}physics.state.turboBoost=boostLevel(physics.state);const meter=document.querySelector('#boost-hud');if(!meter.hidden){const b=physics.state.turboBoost;document.querySelector('#boost-value').textContent=b.toFixed(2);document.querySelector('#boost-fill').style.width=Math.min(100,b/.65*100)+'%';}const b=physics.state.turboBoost,boostFraction=Math.max(0,Math.min(1,b/.65)),fuelFraction=Math.max(0,Math.min(1,run.fuel/100));document.querySelector('#boost-needle').style.transform=`rotate(${-130+boostFraction*260}deg)`;document.querySelector('#boost-dial-value').textContent=b.toFixed(2);document.querySelector('#fuel-needle').style.transform=`rotate(${-130+fuelFraction*260}deg)`;document.querySelector('#fuel-dial-value').textContent=Math.ceil(run.fuel)+'%';controllerGasFill.style.transform='scaleY('+playerInput.throttle+')';controllerBrakeFill.style.transform='scaleY('+playerInput.brake+')';profiler.frame(rawDt*1000);measuredFPS+=(1/Math.max(.001,rawDt)-measuredFPS)*.05;if(!exitPaused&&!menuOpen&&!portraitPaused&&!run.ended&&!expeditionSession?.mapOpen)step(dt);else if(!exitPaused&&!menuOpen&&run.ended){run.updateClock(dt);feedback.update(dt,physics);}renderStamp=profiler.now();sound.update(physics.state,physics.wheels);eventAudio.update();music.update();updateRunHUD();updateExpeditionHUD(dt);updateStadiumHUD();updateTachometer(dt);if(!exitPaused&&!menuOpen)expeditionSession?.celebrate(dt);
 if(garageOpen){
  renderShowroom(dt,rawDt);
  profiler.record("render",renderStamp);profiler.end();
  requestAnimationFrame(frame);return;
 }
 const target=orbitTarget(exitPaused?0:dt);cameraKick*=Math.exp(-9*dt);target[1]+=cameraKick*.12;const hoodView=hood.update(dt,visual,cameraSnap);if(cameraMode==='HOOD'&&controllerMode){const forward=hoodView.target.map((v,i)=>v-hoodView.eye[i]),base=Math.atan2(forward[0],forward[2]),pitch=Math.atan2(forward[1],Math.hypot(forward[0],forward[2]))+orbit.elevation-CAMERA_CONFIG.chaseElevation;hoodView.target=[hoodView.eye[0]+Math.sin(base+orbit.yaw)*Math.cos(pitch)*32,hoodView.eye[1]+Math.sin(pitch)*32,hoodView.eye[2]+Math.cos(base+orbit.yaw)*Math.cos(pitch)*32];}camera=cameraSnap?target:camera.map((v,i)=>v+(target[i]-v)*(1-Math.exp(-CAMERA_CONFIG.chaseFollow*dt)));camera[1]=Math.max(camera[1],height(camera[0],camera[2])+.7);cameraSnap=false;const dpr=Math.min(devicePixelRatio||1,renderScale.update(rawDt)),w=Math.round(innerWidth*dpr),h=Math.round(innerHeight*dpr);if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;gl.viewport(0,0,w,h);}const ceremony=stadium?.camera(cameraMode==='HOOD'?hoodView.eye:camera,cameraMode==='HOOD'?hoodView.target:focus)||(usesCinematicStart()?ceremonyCamera():null);if(ceremony)ceremony.eye[1]=Math.max(ceremony.eye[1],height(ceremony.eye[0],ceremony.eye[2])+.7);const eye=ceremony?.eye||(cameraMode==='HOOD'?hoodView.eye:camera),aim=ceremony?.aim||(cameraMode==='HOOD'?hoodView.target:focus),up=!ceremony&&cameraMode==='HOOD'?hoodView.up:[0,1,0],f=1/Math.tan((cameraMode==='HOOD'?CAMERA_CONFIG.hoodFov:CAMERA_CONFIG.chaseFov)*Math.PI/360),near=.06,far=650;pv=mul(new Float32Array([f/(w/h),0,0,0,0,f,0,0,0,0,(far+near)/(near-far),-1,0,0,2*far*near/(near-far),0]),view(eye,aim,up));gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);drawSky(eye,aim,up,w/h,f);applyLighting();gl.uniform3fv(loc.eye,eye);const roadS=world.locate(physics.p[0],physics.p[2]).s;for(const slot of chunkSlots.values()){const section=slot._section,dist=sectionDistance(section,roadS);if(dist>Math.min(VIEW_CONFIG.drawDistance,environment.fogEnd+35))continue;const model=matrix(section.entryTransform.x,0,section.entryTransform.z,1,1,1);for(const [key,shape] of Object.entries(slot))if(terrainColors[key]&&shape.count)draw(shape,model,terrainColors[key],key==='DIRT'||key==='SOFT_DIRT'?1:key==='MUD'||key==='PEAT'||key==='PIT'?2:key==='WOOD'?3:key==='WATER_TOP'?4:key==='GRASS'?5:key==='ASPHALT'?6:key==='MARKING'?7:key==='ROCK'||key==='HAZARD_ROCK'?8:0,key==='RACE_RED'||key==='RACE_WHITE'?.70:0);}tracks.render();vehicle(eye);drawWinchRope();drawRacers();drawRacerLabels();drawStartFinish();drawNightGate();drawRaceFlags();drawDetachedWheels();drawDetachedParts();drawNPCs();drawAnimals();drawFarmers();drawPickups();drawFallingTrees();drawPropDebris();drawSigns();drawParticles(pv,h);drawRain(pv,eye,exitPaused?0:dt);profiler.record("render",renderStamp);profiler.end();updateDebug();speed.textContent=Math.round(Math.abs(car.v)*3.6);requestAnimationFrame(frame);}canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();clear();document.querySelector('#error').hidden=false;document.querySelector('#error').textContent='3D-контекст потерян. Перезагрузи страницу.';});requestAnimationFrame(frame);
export {stadium,expeditionSession,controllerMode,setControllerMode,playerInput,orbitTarget,unlockAudio,usesCinematicStart,sound,labelLayout,labelCandidates,exitPaused,openExit,closeExit,gamepad,joy,profiler,renderScale,buildChunk,gasDebug,clear,raceDecor,ceremonyCamera,gameMode,menuOpen,cup,showMenu,environment,rain,animals,farmers,music,checkpoints,rescue,run,pickups,eventAudio,startRun,traffic,props,feedback,collisions,hood,cameraMode,physics,visual,world,height,groundNormal,grip,sampleSurface,orbit,pedals,chunkSlots,freeSlots,resetToRoad};

function rescue(){if(run.ended||menuOpen||exitPaused)return false;if(stadium){stadium.returnInside();visual.reset();hood.reset(visual);cameraSnap=true;clear();return true;}run.expedition.release();gameplayClock.reset();const target=world.openWorld?expeditionSession.rescueTarget():isRaceMode(gameMode)?circuitRescueTarget():checkpoints.target(physics,traffic);if(!target){run.notify('НЕТ БЕЗОПАСНОЙ ТОЧКИ');return false;}clear();const p=world.point(target.section,target.u);physics.reset(p.x,p.z,p.yaw);run.applyEngine(physics);const callback=physics.terrain.afterStep;physics.terrain.afterStep=()=>{};try{for(let i=0;i<8;i++)physics.advance(.05,{drive:0,steer:0,handbrake:true});}finally{physics.terrain.afterStep=callback;}physics.v=[0,0,0];physics.omega=[0,0,0];physics.wheels.forEach(w=>w.omega=0);physics.state.vehicleSpeed=0;physics.state.stepDistance=0;physics.previousPose=null;visual.reset();hood.reset(visual);cameraSnap=true;orbit.yaw=0;orbit.elevation=CAMERA_CONFIG.chaseElevation;focus=[physics.p[0],physics.p[1]+1.05,physics.p[2]];car.x=physics.p[0];car.y=physics.p[1];car.z=physics.p[2];car.a=p.yaw;car.v=0;world.update(p.x,p.z);syncWorldMeshes();feedback.airTime=0;feedback.lastVY=0;run.damageImmuneUntil=run.time+CHECKPOINT_CONFIG.immunity;if(isRaceMode(gameMode)){cup.racers[0].previousP=physics.p.slice();cup.rescueHold=2.5;}run.notify('НА ТРАССЕ');return true;}
let displayedRPM=850;function updateTachometer(dt){displayedRPM+=(physics.state.currentRPM-displayedRPM)*(1-Math.exp(-12*dt));const arc=document.querySelector('#rpm-arc');arc.style.strokeDasharray=`${Math.min(1,Math.max(0,displayedRPM/6500))*100} 100`;document.querySelector('#rpm-display').textContent=Math.round(displayedRPM/50)*50+' RPM';document.querySelector('#speed-arc').style.strokeDasharray=`${Math.min(1,Math.abs(physics.state.vehicleSpeed)/140)*100} 100`;document.querySelector('#rpm-needle').style.transform=`rotate(${-135+Math.min(1,Math.max(0,displayedRPM/6500))*270}deg)`;}
const nearestLights=[null,null];function applyLighting(){gl.uniform4f(loc.shadowPose,car.x,car.z,Math.cos(car.a),Math.sin(car.a));gl.uniform1f(loc.phase,environment.time);const near=nearestLights;near[0]=near[1]=null;let first=Infinity,second=Infinity;if(isRaceMode(gameMode))for(const r of cup.ai){if(r.dnf)continue;const d=(r.body.p[0]-physics.p[0])**2+(r.body.p[2]-physics.p[2])**2;if(d<first){second=first;near[1]=near[0];first=d;near[0]=r;}else if(d<second){second=d;near[1]=r;}}for(let i=0;i<2;i++){const r=near[i],b=r?.body,remaining=(r?.flashUntil||0)-cup.time,age=.7-remaining,flash=remaining>0&&(age<.14||age>.29&&age<.44);gl.uniform4f(loc['npcHead'+i],b?b.p[0]:0,b?b.p[1]+.1:0,b?b.p[2]:0,b?Math.max(environment.headlightIntensity,flash?1:0):0);gl.uniform3fv(loc['npcDirection'+i],b?rotate(b.q,[0,-.02,1]):[0,0,1]);}const m=visual.matrix,direction=norm(rotate(visual.q,[0,-.02,1])),origin=[m[12]+m[8]*1.85+m[4]*.93,m[13]+m[9]*1.85+m[5]*.93,m[14]+m[10]*1.85+m[6]*.93];gl.uniform3fv(loc.skyFog,environment.skyHorizon);gl.uniform3fv(loc.daylightColor,environment.lightColor);gl.uniform1f(loc.ambientLevel,environment.ambient);gl.uniform1f(loc.wetness,environment.wetness);gl.uniform1f(loc.headlights,environment.headlightIntensity);gl.uniform1f(loc.headRange,ENVIRONMENT_CONFIG.headlightRange);gl.uniform3fv(loc.headOrigin,origin);gl.uniform3fv(loc.headDirection,direction);gl.uniform2f(loc.fogLimits,world.openWorld?Math.min(160,environment.fogStart):environment.fogStart,world.openWorld?Math.min(240,environment.fogEnd):environment.fogEnd);}
// Reuse every original cow piece, grouped by four materials. Cached once, shared by all modes.
const cowColors=[[.87,.83,.71],[.17,.16,.14],[.66,.51,.42],[.78,.73,.55]];
function cowGeometry(includeLegs){const batches=Array.from({length:4},()=>({v:[],n:[]}));const box=(key,x,y,z,w,h,d)=>{const b=batches[key];for(let i=0;i<cube.rawV.length;i+=3){b.v.push(cube.rawV[i]*w+x,cube.rawV[i+1]*h+y,cube.rawV[i+2]*d+z);b.n.push(cube.rawN[i],cube.rawN[i+1],cube.rawN[i+2]);}};box(0,0,1.06,-.15,.80,.70,1.78);box(0,0,1.36,.89,.47,.54,.65);box(2,0,1.21,1.27,.48,.25,.26);if(includeLegs)for(const x of [-.29,.29])for(const z of [-.69,.51])box(1,x,.43,z,.13,.83,.16);for(const side of [-1,1]){box(1,side*.415,1.15,-.35,.015,.37,.58);box(1,side*.416,.99,.30,.015,.23,.30);box(0,side*.31,1.55,.95,.22,.08,.20);box(1,side*.23,1.43,1.07,.017,.07,.075);box(3,side*.17,1.70,.89,.06,.22,.07);}box(1,0,.75,-1.10,.06,.48,.07);return batches.map(b=>mesh(b.v,b.n));}
const cowDetailed=cowGeometry(false),cowDistant=cowGeometry(true);
function drawAnimals(){for(const a of animals.active){const root=matrix(a.x,a.y,a.z,1,1,1,a.rotation),cream=[.87,.83,.71],black=[.17,.16,.14];function piece(x,y,z,w,h,d,color=cream){draw(cube,mul(root,matrix(x,y,z,w,h,d)),color);}if(a.type==='COW'){const near=Math.hypot(a.x-car.x,a.z-car.z)<22,shapes=near?cowDetailed:cowDistant;for(let i=0;i<shapes.length;i++)draw(shapes[i],root,cowColors[i]);if(near)for(const x of [-.29,.29])for(const z of [-.69,.51]){const swing=a.standing?0:Math.sin(a.age*4+z*5+x*7)*.08;piece(x,.43,z+swing,.13,.83,.16,black);}}else{const bob=Math.sin(a.age*16)*.035;piece(0,.31+bob,0,.40,.34,.43);piece(0,.51+bob,.25,.22,.28,.22);piece(0,.52+bob,.40,.12,.08,.14,[.81,.48,.18]);piece(0,.67+bob,.25,.08,.11,.16,[.73,.13,.07]);piece(0,.40,-.29,.16,.28,.14,[.55,.48,.37]);for(const x of [-.10,.10])piece(x,.09,Math.sin(a.age*20+x*10)*.025,.045,.18,.075,[.69,.41,.15]);}}for(const d of animals.debris)if(d.active)draw(cube,mul(matrix(...d.p,1,1,1),mul(rotateZ(d.angle),matrix(0,0,0,...d.size))),d.color);}
const rainProgram=gl.createProgram();gl.attachShader(rainProgram,shader(gl.VERTEX_SHADER,`attribute vec3 rainPosition;uniform mat4 rainVP;void main(){gl_Position=rainVP*vec4(rainPosition,1.);}`));gl.attachShader(rainProgram,shader(gl.FRAGMENT_SHADER,`precision mediump float;uniform vec4 rainColor;void main(){gl_FragColor=rainColor;}`));gl.linkProgram(rainProgram);if(!gl.getProgramParameter(rainProgram,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(rainProgram));const rainLoc={p:gl.getAttribLocation(rainProgram,'rainPosition'),vp:gl.getUniformLocation(rainProgram,'rainVP'),color:gl.getUniformLocation(rainProgram,'rainColor')},rainBuffer=gl.createBuffer(),rainData=new Float32Array(ENVIRONMENT_CONFIG.rainDrops*6);gl.bindBuffer(gl.ARRAY_BUFFER,rainBuffer);gl.bufferData(gl.ARRAY_BUFFER,rainData.byteLength,gl.DYNAMIC_DRAW);
function drawRain(vp,eye,dt){rain.update(dt,environment.rainIntensity,physics.state.vehicleSpeed);if(!rain.count)return;for(let i=0;i<rain.count;i++){const p=rain.drops[i],k=i*6;rainData[k]=eye[0]+p.x;rainData[k+1]=eye[1]-3+p.y;rainData[k+2]=eye[2]+p.z;rainData[k+3]=rainData[k]-.07;rainData[k+4]=rainData[k+1]-p.length;rainData[k+5]=rainData[k+2];}gl.useProgram(rainProgram);for(const key of ['p','n','t'])gl.disableVertexAttribArray(loc[key]);gl.bindBuffer(gl.ARRAY_BUFFER,rainBuffer);gl.bufferSubData(gl.ARRAY_BUFFER,0,rainData.subarray(0,rain.count*6));gl.enableVertexAttribArray(rainLoc.p);gl.vertexAttribPointer(rainLoc.p,3,gl.FLOAT,false,0,0);gl.uniformMatrix4fv(rainLoc.vp,false,vp);gl.uniform4f(rainLoc.color,.66,.76,.86,.26+environment.rainIntensity*.18);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);profiler.drawCalls++;gl.drawArrays(gl.LINES,0,rain.count*2);gl.depthMask(true);gl.disable(gl.BLEND);gl.disableVertexAttribArray(rainLoc.p);gl.useProgram(program);boundShape=null;}

document.querySelector('#debug-time').addEventListener('click',()=>{const hours=[8,12,19,0];environment.forceHour=hours[(hours.indexOf(environment.forceHour)+1)%hours.length];environment.update(0);});document.querySelector('#debug-weather').addEventListener('click',()=>{environment.forceWeather=environment.forceWeather==='RAIN'?'CLEAR':'RAIN';environment.update(0);});

const visibleFarmers=[];function drawFarmers(){visibleFarmers.length=0;for(const a of farmers.active)visibleFarmers.push(a);if(world.openWorld)for(const a of expeditionSession?.celebrants||[])visibleFarmers.push(a);if(isRaceMode(gameMode)||world.arena)for(const a of raceDecor.spectators)if(a.active&&Math.hypot(a.x-car.x,a.z-car.z)<RACE_DECOR_CONFIG.drawDistance)visibleFarmers.push(a);for(const a of visibleFarmers){const distance=Math.hypot(a.x-car.x,a.z-car.z),lod=a.hit?0:distance<(world.arena?22:40)?0:distance<(world.arena?42:90)?1:2;let root=matrix(a.x,a.y,a.z,a.scale||1,a.scale||1,a.scale||1,a.rotation);if(a.hit)root=mul(root,mul(rotateZ(a.tumble),rotateX(.9)));const swing=a.running?Math.sin(a.age*9+a.phase)*.28:Math.sin(a.age*2+a.phase)*.025,shirt=a.color||[.34,.46,.53],pants=[.22,.27,.31],skin=[.74,.57,.40],hat=[.53,.43,.26];function piece(x,y,z,w,h,d,color,tilt=0){draw(cube,mul(root,mul(matrix(x,y,z,1,1,1),mul(rotateX(tilt),matrix(0,0,0,w,h,d)))),color);}if(lod===2){piece(0,.87,0,.61,1.42,.34,shirt);piece(0,1.64,0,.37,.38,.34,hat);continue;}if(lod===1){piece(0,1.10,0,.58,.65,.34,shirt);piece(0,1.62,0,.36,.44,.34,skin);for(const side of [-1,1]){piece(side*.15,.43,0,.21,.78,.24,pants);piece(side*.40,1.30,0,.15,.60,.17,shirt,.85);}continue;}piece(0,1.10,0,.58,.65,.34,shirt);piece(0,1.59,.015,.33,.36,.32,skin);piece(0,1.80,0,.41,.12,.38,hat);piece(0,1.75,.20,.44,.04,.20,hat);for(const side of [-1,1]){piece(side*.15,.43,side*swing*.15,.21,.78,.24,pants,side*swing);piece(side*.40,a.scale?1.35:1.07,0,.15,.60,.17,shirt,a.scale?.85+Math.sin(a.age*3+a.phase)*.2:-side*swing);piece(side*.15,.10,.10,.23,.16,.36,[.12,.13,.11]);}piece(0,1.55,.19,.16,.055,.04,[.29,.24,.17]);}}

function formatTime(time){if(time==null)return '—';const minutes=Math.floor(time/60);return minutes+':'+(time%60).toFixed(2).padStart(5,'0');}
function updateRaceHUD(){const hud=document.querySelector('#race-hud');hud.hidden=menuOpen||!isRaceMode(gameMode);document.querySelector('#countdown').hidden=menuOpen||run.ended||cup.countdown>3||(cup.countdown<=0&&cup.time>1);document.querySelector('#countdown').textContent=cup.countdown>0?Math.ceil(cup.countdown):'ГАЗ!';if(!isRaceMode(gameMode))return;const r=cup.racers[0];if(!r)return;document.querySelector('#race-position').textContent=(isOffroadSprint(gameMode)?'TROPHY ':'')+'POS '+cup.position()+'/'+cup.racers.length;document.querySelector('#race-lap').textContent=world.finiteRace?(cup.progress.distance(r)/1000).toFixed(1)+' / '+(world.raceLength/1000).toFixed(1)+' KM':'LAP '+Math.min(3,r.laps+1)+'/3';document.querySelector('#race-times').textContent=world.finiteRace?(isOffroadSprint(gameMode)?'TROPHY · ':'')+'TIME '+formatTime(cup.time):'LAP '+formatTime(cup.time-r.lapStart)+' · LAST '+formatTime(r.lastLap)+' · BEST '+formatTime(r.bestLap);const countdown=document.querySelector('#countdown');countdown.textContent=cup.countdown>0?Math.ceil(cup.countdown):'ГАЗ!';countdown.hidden=cup.countdown>3||cup.time>1||cup.finished;}
function showMenu(){night=null;nightClock.hidden=true;updateNightBest();controllerHelp.hidden=true;stadium?.dispose();stadium=null;document.querySelector('#arena-hud').hidden=true;document.querySelector('#arena-choices').hidden=true;document.querySelector('#offroad-sprint-choices').hidden=true;closeExpeditionMap();run.expedition.setPulling(false);restoreGarageCanvas();closeExit();garageOpen=false;document.querySelector('#garage-screen').hidden=true;run.save();physics.state.engineRunning=false;clear();menuOpen=true;menuSelection=0;cup.clear();raceDecor.clear();document.body.classList?.remove('circuit-mode','expedition-mode');animals.clear();farmers.clear();traffic.clear();feedback.clear();runHUD.results.hidden=true;document.querySelector('#main-menu').hidden=false;document.querySelector('#cup-choices').hidden=true;document.querySelector('#cup-categories').hidden=false;document.querySelector('#sprint-choices').hidden=true;document.querySelector('#mode-choices').hidden=false;document.body.classList?.add('menu-open');let cupStats=cup.stats;try{cupStats={wins:0,races:0,...JSON.parse(localStore?.getItem(RACE_CONFIG.cupKey)||'{}')};}catch{}document.querySelector('#menu-cup-stats').textContent='ПОБЕДЫ '+cupStats.wins+' · ГОНОК '+cupStats.races;document.querySelector('#menu-best').textContent='BEST '+(run.bestFor(GAME_MODE.ENDLESS)/1000).toFixed(1)+' KM';document.querySelector('#menu-offroad-best').textContent='BEST '+(run.bestFor(GAME_MODE.OFFROAD)/1000).toFixed(1)+' KM';document.querySelector('#race-hud').hidden=true;document.querySelector('#countdown').hidden=true;music.suspended=true;music.audio?.pause();}
function circuitRescueTarget(){const r=cup.racers[0],p=world.atDistance(r.acceptedS);return{section:p.section,u:p.u};}

function drawRacers(){if(!isRaceMode(gameMode))return;for(const r of cup.ai){if(r.dnf&&cup.time-r.dnfAt>3)continue;const remaining=(r.flashUntil||0)-cup.time,flashAge=.7-remaining;r.flashStrength=remaining>0&&(flashAge<.14||flashAge>.29&&flashAge<.44)?1:0;const b=r.body,distance=Math.hypot(b.p[0]-car.x,b.p[2]-car.z);if(distance>VIEW_CONFIG.drawDistance)continue;const lod=distance<60?0:distance<150?1:2;const mat=b.matrix(),colors={BODY:r.color,DARK:[.09,.10,.09],GLASS:[.24,.37,.41],METAL:[.64,.66,.61],LIGHT:[.88,.86,.69],RED:[.65,.18,.13]};for(const [key,shape] of Object.entries(raceLODMeshes[lod]))draw(shape,mat,colors[key],0,key==='LIGHT'?Math.max(environment.headlightIntensity*1.7,r.flashStrength*2.2||0):key==='RED'?(b.state.brake>.05?2.7:environment.headlightIntensity):0);for(const w of b.wheels){if(w.detached)continue;const point=b.point([w.x,b.c.mountHeight-w.length,w.z]),yaw=Math.atan2(mat[8],mat[10])+w.steer,m=mul(matrix(...point,1,1,1,yaw),rotateX(lod===2?0:w.angle));if(lod===2)draw(cube,mul(m,matrix(0,0,0,.25,.88,.88)),rubber);else draw(cylinder,mul(m,aiWheelAxle),rubber);}}
}
function drawStartFinish(){if(!isRaceMode(gameMode))return;for(const at of world.finiteRace?[CIRCUIT_CONFIG.startLine,world.raceFinishS]:[CIRCUIT_CONFIG.startLine]){const p=world.atDistance(at),root=matrix(p.x,p.y,p.z,1,1,1,p.yaw);for(const side of [-1,1])draw(cube,mul(root,matrix(side*5.6,2.65,0,.24,5.3,.24)),[.7,.69,.59]);draw(cube,mul(root,matrix(0,5.3,0,11.5,.9,.24)),[.31,.42,.34]);for(let i=0;i<12;i++)for(let j=0;j<2;j++)draw(cube,mul(root,matrix(-4.4+i*.8,.035,j*.42-.2,.79,.025,.4)),(i+j)%2?[.22,.24,.22]:[.86,.85,.72]);}for(let row=0;row<5;row++)for(const side of [-1,1]){const q=world.atDistance(CIRCUIT_CONFIG.gridFront-row*CIRCUIT_CONFIG.gridGap),m=matrix(q.x,q.y+.025,q.z,1,1,1,q.yaw);draw(cube,mul(m,matrix(side*1.6,0,0,1.9,.02,.10)),[.85,.84,.73]);}}
// Solo modes choose a build before entering the world; the Cup remains unchanged.
const garagePanel=document.querySelector('#garage-screen'),garageColors=document.querySelector('#garage-colors');
for(const [id,rgb] of Object.entries(PAINTS)){const button=document.createElement('button');button.type='button';button.dataset.tune='color';button.dataset.value=id;button.title=id.toUpperCase();const chip=document.createElement('span');chip.className='garage-color-dot';chip.style.background='rgb('+rgb.map(v=>Math.round(v*255)).join(',')+')';button.appendChild(chip);garageColors.appendChild(button);}
function paintGarageUI(){
 for(const button of garagePanel.querySelectorAll('[data-tune]')){const key=button.dataset.tune,value=button.dataset.value,chosen=value?garageBuild[key]===value:!!garageBuild[key];button.classList.toggle('selected',chosen);button.setAttribute('aria-pressed',String(chosen));if(!value)button.textContent=(chosen?'✓ ':'+ ')+button.textContent.replace(/^[✓+] /,'');}
 const preview=document.querySelector('#garage-car'),paint=PAINTS[garageBuild.color]||PAINTS.murena;preview.style.setProperty('--garage-paint','rgb('+paint.map(v=>Math.round(v*255)).join(',')+')');preview.classList.toggle('offroad',garageBuild.tires==='offroad');preview.classList.toggle('wide',garageBuild.arches);preview.classList.toggle('anime',garageBuild.livery==='anime');
 const selectedIndex=Math.max(0,LIVERY_CATALOG.findIndex(item=>item.id===garageBuild.livery));
 const selected=LIVERY_CATALOG[selectedIndex],asset=liveryAsset(selected.id);
 document.querySelector('#garage-livery-name').textContent=selected.name.toUpperCase();
 document.querySelector('#garage-livery-count').textContent=String(selectedIndex).padStart(2,'0')+' / '+String(LIVERY_CATALOG.length-1).padStart(2,'0');
 document.querySelector('#garage-livery-description').textContent=selected.tag;
 const art=document.querySelector('#garage-livery-art');
 art.hidden=!asset;
 if(asset&&art.getAttribute('src')!==asset)art.setAttribute('src',asset);
 if(!asset)art.removeAttribute('src');
 preview.querySelector('.garage-car-body').style.backgroundImage=asset?'url("'+asset+'")':'none';
 if(asset)bodyLivery.loadTexture(selected.id);
 const decal=document.querySelector('#garage-decal');decal.hidden=true;
 const kit=SUSPENSION_KITS[garageBuild.suspension]||SUSPENSION_KITS.stock;
 const tune=SPRING_TUNES[garageBuild.springTune]||SPRING_TUNES.standard;
 const height=Math.round(kit.lift*1000),cfg=suspensionConfig(CAR_CONFIG,garageBuild);
 const travel=Math.round((cfg.suspensionTravel.front.compression+cfg.suspensionTravel.front.droop)*1000);
 const roll=tune.antiRoll<1?'БОЛЬШЕ КРЕН':tune.antiRoll>1?'МЕНЬШЕ КРЕН':'СТОКОВЫЙ КРЕН';
 document.querySelector('#garage-suspension-specs').textContent='ЛИФТ +'+height+' ММ  ·  ХОД ПЕРЕДНЕЙ '+travel+' ММ  ·  '+roll;
 document.querySelector('#garage-summary').textContent=kit.label+' · '+tune.label+' · '+(garageBuild.tires==='offroad'?'MT':'СТОК ШИНЫ')+' · '+(garageBuild.engine==='turbo'?'ТУРБО':'АТМО')+' · '+(garageBuild.winch?'ЛЕБЁДКА':'БЕЗ ЛЕБЁДКИ')+' · '+({road:'2,2',trail:'1,5',soft:'0,8'}[garageBuild.tyrePressure]||'2,2')+' BAR';
}
garagePanel.addEventListener('click',e=>{const button=e.target.closest('[data-tune]');if(!button)return;const key=button.dataset.tune;if(!(key in STOCK_BUILD))return;garageBuild[key]=button.dataset.value||!garageBuild[key];garageBuild=saveBuild(localStore,garageBuild);paintGarageUI();});
function cycleLivery(direction){
 const current=Math.max(0,LIVERY_CATALOG.findIndex(item=>item.id===garageBuild.livery));
 garageBuild.livery=LIVERY_CATALOG[(current+direction+LIVERY_CATALOG.length)%LIVERY_CATALOG.length].id;
 garageBuild=saveBuild(localStore,garageBuild);
 paintGarageUI();
}
document.querySelector('#garage-wash').addEventListener('click',()=>{run.expedition.wash();paintGarageUI();});
document.querySelector('#garage-livery-prev').addEventListener('click',()=>cycleLivery(-1));
document.querySelector('#garage-livery-next').addEventListener('click',()=>cycleLivery(1));
function showGarage(mode){if(savedGarageBuild){garageBuild=savedGarageBuild;savedGarageBuild=null;}garageMode=mode;garageOpen=true;moveGarageCanvas();menuOpen=true;menuSelection=0;document.querySelector('#main-menu').hidden=true;garagePanel.hidden=false;document.querySelector('#garage-heading').textContent=mode===GAME_MODE.NIGHT?'НОЧНАЯ СМЕНА · 5 КМ':mode===GAME_MODE.SLAUGHTER?'НИВА · СКОТОБОЙНЯ':isOffroadSprint(mode)?'НИВА · ТРОФИ-СПРИНТ':mode===GAME_MODE.OFFROAD?'НИВА · БЕЗДОРОЖЬЕ':'НИВА · РАЛЛИ';paintGarageUI();}
document.querySelector('#garage-back').addEventListener('click',()=>{garageOpen=false;garagePanel.hidden=true;showMenu();});
document.querySelector('#garage-start').addEventListener('click',()=>{garageBuild=saveBuild(localStore,garageBuild);startRun(garageMode);});
document.querySelector('#mode-stadium').addEventListener('click',()=>{clear();menuSelection=0;document.querySelector('#mode-choices').hidden=true;document.querySelector('#arena-choices').hidden=false;});document.querySelector('#arena-slaughter').addEventListener('click',()=>showGarage(GAME_MODE.SLAUGHTER));document.querySelector('#arena-back').addEventListener('click',()=>{document.querySelector('#arena-choices').hidden=true;document.querySelector('#mode-choices').hidden=false;});document.querySelector('#result-garage').addEventListener('click',()=>{const mode=gameMode;showMenu();showGarage(mode);});document.querySelector('#mode-expedition-preview').addEventListener('click',()=>startRun(GAME_MODE.EXPEDITION));document.querySelector('#mode-night').addEventListener('click',()=>showGarage(GAME_MODE.NIGHT));
document.querySelector('#mode-endless').addEventListener('click',()=>showGarage(GAME_MODE.ENDLESS));document.querySelector('#mode-offroad').addEventListener('click',()=>showGarage(GAME_MODE.OFFROAD));document.querySelector('#mode-offroad-sprint').addEventListener('click',()=>{clear();menuSelection=0;document.querySelector('#mode-choices').hidden=true;document.querySelector('#offroad-sprint-choices').hidden=false;});
document.querySelector('#offroad-sprint5').addEventListener('click',()=>showGarage(GAME_MODE.OFFROAD_SPRINT_5));
document.querySelector('#offroad-sprint10').addEventListener('click',()=>showGarage(GAME_MODE.OFFROAD_SPRINT_10));
document.querySelector('#offroad-sprint-back').addEventListener('click',()=>{document.querySelector('#offroad-sprint-choices').hidden=true;document.querySelector('#mode-choices').hidden=false;menuSelection=0;});
document.querySelector('#mode-circuit').addEventListener('click',()=>{clear();menuSelection=0;document.querySelector('#mode-choices').hidden=true;document.querySelector('#cup-choices').hidden=false;});document.querySelector('#cup-sprint').addEventListener('click',()=>{menuSelection=0;document.querySelector('#cup-categories').hidden=true;document.querySelector('#sprint-choices').hidden=false;});document.querySelector('#cup-ring').addEventListener('click',()=>startRun(GAME_MODE.CIRCUIT));document.querySelector('#cup-sprint5').addEventListener('click',()=>startRun(GAME_MODE.SPRINT_5));document.querySelector('#cup-sprint10').addEventListener('click',()=>startRun(GAME_MODE.SPRINT_10));document.querySelector('#cup-back').addEventListener('click',()=>{if(!document.querySelector('#sprint-choices').hidden){document.querySelector('#sprint-choices').hidden=true;document.querySelector('#cup-categories').hidden=false;menuSelection=0;return;}document.querySelector('#cup-choices').hidden=true;document.querySelector('#cup-categories').hidden=false;document.querySelector('#sprint-choices').hidden=true;document.querySelector('#mode-choices').hidden=false;});document.querySelector('#back-menu').addEventListener('click',showMenu);showMenu();

function usesCinematicStart(){return !menuOpen&&cup.countdown>0&&isRaceMode(gameMode);}
function ceremonyCamera(){const elapsed=10-cup.countdown,grid=isRaceMode(gameMode)?world.atDistance(70):{x:physics.p[0],y:physics.p[1]-.8,z:physics.p[2],yaw:car.a},angle=grid.yaw-.9+elapsed*.38,radius=23-4*Math.min(1,elapsed/6),eye=[grid.x+Math.sin(angle)*radius,grid.y+7.0-Math.sin(elapsed*.35)*1.5,grid.z+Math.cos(angle)*radius],aim=[grid.x,grid.y+1.25,grid.z];if(elapsed>6){const blend=Math.min(1,(elapsed-6)/4),u=blend*blend*(3-2*blend),normalEye=cameraMode==='HOOD'?hood.p:camera;return{eye:eye.map((v,i)=>v*(1-u)+normalEye[i]*u),aim:aim.map((v,i)=>v*(1-u)+focus[i]*u)};}return{eye,aim};}
function drawRaceFlags(){if(!isRaceMode(gameMode)||!cup.progress)return;const next=cup.racers[0]?.nextGate;for(let i=0;i<cup.progress.gates.length;i++){const p=cup.progress.gates[i];if(Math.hypot(p.x-car.x,p.z-car.z)>200)continue;const active=i===next,root=matrix(p.x,p.y,p.z,1,1,1,p.yaw),color=active?[1.0,.76,.035]:[.19,.81,.66];for(const side of [-1,1]){const x=side*(p.width/2+2.5);draw(cube,mul(root,matrix(x,3.15,0,.10,6.3,.10)),[.88,.89,.79],0,.5);draw(cube,mul(root,matrix(x+side*.38,3.8,0,.76,4.8,.09)),color,0,active?1.5:.75);for(const y of [1.9,3.1,4.3,5.5])draw(cube,mul(root,matrix(x+side*.38,y,-.06,.55,.10,.025)),[.97,.97,.83],0,1);if(active)draw(cube,mul(root,matrix(x+side*.38,6.16,0,1.0,.20,.13)),[1,.88,.12],0,1.6);}}}

document.querySelector('#menu-button').addEventListener('click',openExit);document.querySelector('#stay-run').addEventListener('click',stayRun);document.querySelector('#exit-run').addEventListener('click',()=>{run.aborted=true;if(gameMode===GAME_MODE.ENDLESS||gameMode===GAME_MODE.OFFROAD)run.best=run.previousBest;showMenu();});
const racerLabels=[];const labelRoot=document.querySelector('#racer-labels');for(let i=0;i<9;i++){const element=document.createElement('div'),name=document.createElement('span'),track=document.createElement('div'),bar=document.createElement('i');element.className='racer-label';track.className='racer-hp';track.appendChild(bar);element.appendChild(name);element.appendChild(track);element.hidden=true;labelRoot.appendChild(element);racerLabels.push({element,name,track,bar});}
const labelLayout=new LabelLayout(),labelCandidates=Array.from({length:9},(_,id)=>({id,valid:false,box:{left:0,right:0,top:0,bottom:0}}));
function drawRacerLabels(){for(let i=0;i<9;i++){const l=racerLabels[i],r=cup.ai[i],c=labelCandidates[i];l.element.hidden=true;c.valid=false;if(menuOpen||!r||r.dnf)continue;const x=r.body.p[0],y=r.body.p[1]+2.8,z=r.body.p[2],distance=Math.hypot(x-physics.p[0],z-physics.p[2]),w=pv[3]*x+pv[7]*y+pv[11]*z+pv[15];if(distance>60||w<=0)continue;const sx=(pv[0]*x+pv[4]*y+pv[8]*z+pv[12])/w,sy=(pv[1]*x+pv[5]*y+pv[9]*z+pv[13])/w;if(Math.abs(sx)>1||Math.abs(sy)>1)continue;const px=(sx+1)*innerWidth/2,py=(1-sy)*innerHeight/2;let width=l.width;const displayName=r.name;if(l.name.textContent!==displayName){l.name.textContent=displayName;const ctx=atlasContext,previousFont=ctx.font;ctx.font='bold 11px Arial';width=l.width=(ctx.measureText?.(displayName).width||displayName.length*7)+12;ctx.font=previousFont;}width=Math.max(70,width||70);c.valid=true;c.distance=distance;c.x=px;c.y=py;c.hp=distance<=30;Object.assign(c.box,{left:px-width/2,right:px+width/2,top:py-(c.hp?30:20),bottom:py});}for(const c of labelLayout.update(labelCandidates,Date.now())){const l=racerLabels[c.id],r=cup.ai[c.id];l.element.hidden=false;l.track.hidden=!c.hp;l.bar.style.transform='scaleX('+Math.max(0,r.run.hp/100)+')';l.element.style.transform='translate('+c.x+'px,'+c.y+'px) translate(-50%,-100%)';}}


// Expedition overlays add one map button to the original HUD.
function closeExpeditionMap(){if(expeditionSession)expeditionSession.mapOpen=false;const panel=document.querySelector('#expedition-map-panel');if(panel)panel.hidden=true;clear();}
function toggleExpeditionMap(){if(!world.openWorld||menuOpen||run.ended||exitPaused)return;expeditionSession.mapOpen=!expeditionSession.mapOpen;clear();document.querySelector('#expedition-map-panel').hidden=!expeditionSession.mapOpen;if(expeditionSession.mapOpen)drawExpeditionMap(document.querySelector('#expedition-map'),expeditionSession);}
document.querySelector('#expedition-map-button').addEventListener('click',toggleExpeditionMap);
document.querySelector('#expedition-map-close').addEventListener('click',closeExpeditionMap);
document.querySelector('#expedition-map-panel').addEventListener('pointerdown',e=>e.stopPropagation());
document.addEventListener('keydown',e=>{if(e.code==='KeyM'&&!e.repeat){toggleExpeditionMap();e.preventDefault();}if(e.code==='Escape'&&expeditionSession?.mapOpen){closeExpeditionMap();e.stopImmediatePropagation();e.preventDefault();}},true);
function updateExpeditionHUD(dt){const active=world.openWorld&&!menuOpen,session=expeditionSession;document.querySelector('#expedition-hud').hidden=!active||run.ended;document.querySelector('#expedition-success').hidden=true;document.querySelector('#expedition-navigation').hidden=!active||run.ended||!!session?.mapOpen||!document.querySelector('#expedition-navigation').textContent;if(!active||!session)return;
 const dist=Math.hypot(world.goal.x-physics.p[0],world.goal.z-physics.p[2]);document.querySelector('#expedition-cargo').textContent='🍺 12 ЯЩ. · ТЮНИНГ '+session.found.size+'/6 · ЦЕЛЬ '+(dist/1000).toFixed(1)+' КМ';
 session.mapElapsed+=dt;if(session.mapElapsed>.2){session.mapElapsed=0;const forward=rotate(physics.q,[0,0,1]),yaw=Math.atan2(forward[0],forward[2])+(cameraMode==='CHASE'||controllerMode?orbit.yaw:0),text=session.navigation(yaw);const label=document.querySelector('#expedition-navigation');label.textContent=text;label.hidden=!text||run.ended||session.mapOpen;if(session.mapOpen)drawExpeditionMap(document.querySelector('#expedition-map'),session);}

 if(run.ended){runHUD.results.hidden=session.complete&&session.celebrationTime<5;document.querySelector('#expedition-success').hidden=!(session.complete&&session.celebrationTime<5);document.querySelector('#result-kicker').textContent='ЭКСПЕДИЦИЯ · SEED '+world.seed;document.querySelector('#result-title').textContent=session.complete?'🍺 ПИВО ДОСТАВЛЕНО! ДЕРЕВНЯ СПАСЕНА!':'ЭКСПЕДИЦИЯ ПРЕРВАНА';document.querySelector('#result-primary-label').textContent='ПРОБЕГ';document.querySelector('#result-secondary-label').textContent='ВРЕМЯ';runHUD.resultDistance.textContent=(run.distance/1000).toFixed(2)+' KM';runHUD.resultBest.textContent=formatTime(session.completionTime??run.time);runHUD.stats.textContent=session.summary;document.querySelector('#restart-run').textContent='НОВАЯ ЭКСПЕДИЦИЯ';}
 else document.querySelector('#restart-run').textContent='ЕЩЁ ЗАЕЗД';
}

function updateStadiumHUD(){const hud=document.querySelector('#arena-hud');hud.hidden=menuOpen||!stadium;if(!stadium)return;const a=stadium,timer=document.querySelector('#arena-timer');timer.textContent='00:'+String(Math.ceil(a.remaining)).padStart(2,'0');timer.classList.toggle('urgent',a.remaining<=10&&a.phase==='playing');document.querySelector('#arena-cows').textContent='КОРОВ: '+a.cows;document.querySelector('#arena-score').textContent='ОЧКИ: '+a.score;document.querySelector('#arena-combo').textContent='КОМБО: ×'+a.combo;const count=document.querySelector('#countdown');count.hidden=!((a.phase==='countdown')||(a.phase==='playing'&&a.time<.8));count.textContent=a.phase==='countdown'?Math.max(1,Math.ceil(STADIUM_CONFIG.countdown-a.phaseTime)):'ГАЗ!';if(a.phase==='intro'){count.hidden=false;count.textContent='КОРОВИЙ СТАДИОН';}if(a.phase==='outro'||a.phase==='results'){hud.hidden=true;count.hidden=true;}runHUD.results.hidden=a.phase!=='results';runHUD.best.textContent='СКОТОБОЙНЯ · РЕКОРД '+a.record;if(a.phase==='results'){document.querySelector('#result-kicker').textContent='КОРОВИЙ СТАДИОН / v0.66';document.querySelector('#result-title').textContent='КОРОВЫ УНИЧТОЖЕНЫ!';document.querySelector('#result-primary-label').textContent='СБИТО КОРОВ';runHUD.resultDistance.textContent=a.cows;document.querySelector('#result-secondary-label').textContent='ОЧКИ';runHUD.resultBest.textContent=a.score;runHUD.stats.textContent='ЛУЧШЕЕ КОМБО: ×'+a.bestCombo+' · ЛИЧНЫЙ РЕКОРД: '+a.record;document.querySelector('#restart-run').textContent='ЕЩЁ РАЗ';}}
