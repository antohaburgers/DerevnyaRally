// Fixed-size ring of rear tyre impressions. Only changed segments are uploaded.
// Positions come from physics contacts, including the normal on banked roads.
export function wheelTrails(gl,mesh,draw,matrix) {
 const capacity=160,positions=new Float32Array(capacity*18),uv=new Float32Array(capacity*24);
 const normals=new Float32Array(positions.length);
 for(let i=1;i<normals.length;i+=3)normals[i]=1;
 const shape=mesh(positions,normals,uv),identity=matrix(0,0,0,1,1,1);
 const prev=[null,null],ink=[.105,.077,.048];
 let cursor=0,count=0;
 function clear(){cursor=count=0;prev.fill(null);}
 function upload(buffer,data,from,to){
  gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
  gl.bufferSubData(gl.ARRAY_BUFFER,from*4,data.subarray(from,to));
 }
 function sample(wheels,time){
  for(let i=0;i<2;i++){
   const w=wheels[i+2],mud=w.surfaceType==='MUD'||w.surfaceType==='PEAT';
   const loose=mud||w.surfaceType==='SOFT_DIRT'||w.surfaceType==='DIRT'||w.surfaceType==='GRASS';
   const slip=Math.min(1,Math.abs(w.wheelSlip||0)+Math.abs(w.slipAngle||0));
   if(!w.contact||w.detached||(!loose&&(w.surfaceType!=='ASPHALT'||slip<.32))){
    prev[i]=null;continue;
   }
   const [x,y,z]=w.point,last=prev[i];
   const dist=last?Math.hypot(x-last.x,z-last.z):0;
   if(last&&dist<.34)continue;
   const now=prev[i]={x,y,z,normal:w.normal?.slice(),s:0};
   if(!last||dist>3||Math.abs(last.y-y)>1.2)continue;
   now.s=last.s+dist;
   const width=mud?.155:.119,dx=(z-last.z)*width/dist,dz=(last.x-x)*width/dist;
   const strength=(mud?.48:loose?.22:.37)+slip*.23;
   let a=cursor*18,b=cursor*24;
   for(const v of [0,1,2,2,1,3]){
    const p=v<2?last:now,sign=v%2?1:-1,n=p.normal;
    const dy=n&&n[1]>.6?-(n[0]*dx+n[2]*dz)/n[1]:0;
    positions[a++]=p.x+sign*dx;positions[a++]=p.y+.024+sign*dy;positions[a++]=p.z+sign*dz;
    uv[b++]=sign;uv[b++]=p.s;uv[b++]=time;uv[b++]=strength;
   }
   upload(shape.p,positions,a-18,a);upload(shape.t,uv,b-24,b);
   cursor=(cursor+1)%capacity;count=Math.min(capacity,count+1);
  }
 }
 function render(){
  if(!count)return;
  shape.count=count*6;
  gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
  gl.depthMask(false);draw(shape,identity,ink,-1);gl.depthMask(true);gl.disable(gl.BLEND);
 }
 return {sample,render,clear};
}
