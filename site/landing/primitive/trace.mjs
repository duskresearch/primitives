// The eight pieces, their light and their shadows, worked out for every pixel of the screen. One low warm light from the left, a pale room around it, and what the pieces throw at each other: shade, and a little of their color.
import { link } from "./link.mjs"; import { N, PIECES, REACH, axes } from "./solids.mjs";
const FRAG = `#version 300 es
precision highp float;out vec4 O;
uniform vec2 uR;uniform float uK,uDay,uDusk,uLamp,uNight,uBlack,uCount;uniform vec2 uC;uniform vec3 uX,uY,uE,uSun,uPaper,uDark,uGlow;
uniform vec3 uP[${N}],uCol[${N}];uniform mat3 uA[${N}];uniform float uOn[${N}];
const int KIND[${N}]=int[${N}](${PIECES.map((p) => p.kind)});const vec3 SIZE[${N}]=vec3[${N}](${PIECES.map((p) => `vec3(${p.size.map((v) => v.toFixed(1))})`)});const float REACH[${N}]=float[${N}](${REACH.map((r) => (r + 0.5).toFixed(2))});const int WAY[${N}]=int[${N}](${PIECES.map((p) => p.way)});
float h1(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float h3(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float noise(vec3 p){vec3 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
bool near(int i,vec3 o,vec3 d,out vec3 q,out vec3 e){vec3 c=uP[i]-o;float s=dot(c,d),r=REACH[i];if(uOn[i]<.5||s<-r||dot(c,c)-s*s>r*r)return false;q=-c*uA[i];e=d*uA[i];e+=vec3(lessThan(abs(e),vec3(1e-5)))*2e-5;return true;}
/* is piece i in the way of a line from o along d? */
bool stops(int i,vec3 o,vec3 d){vec3 q,e;if(!near(i,o,d,q,e))return false;vec3 S=SIZE[i];int k=KIND[i];
 if(k==3){float b=dot(q,e),h=b*b-dot(q,q)+S.x*S.x;return h>0.&&sqrt(h)-b>.01;}
 if(k==0){vec3 m=1./e,a=-q*m,b=abs(m)*S,l=a-b,h=a+b;float t0=max(max(l.x,l.y),l.z),t1=min(min(h.x,h.y),h.z);return t0<t1&&t1>.01;}
 float A=dot(e.xy,e.xy);
 if(k==2){float t=(-S.y*.25-q.z)/e.z;vec2 g=q.xy+e.xy*t;if(t>.01&&dot(g,g)<S.x*S.x)return true;float m=S.x*S.x/(S.y*S.y),Z=q.z-S.y*.75,b=dot(q.xy,e.xy)-m*Z*e.z,c=dot(q.xy,q.xy)-m*Z*Z,Q=A-m*e.z*e.z,h=b*b-Q*c;if(h<0.)return false;h=sqrt(h);for(int j=0;j<2;j++){float u=(-b+(j==0?-h:h))/Q,z=q.z+u*e.z;if(u>.01&&z<S.y*.75&&z>-S.y*.25)return true;}return false;}
 float H=k==1?S.y:S.z,R1=S.x*S.x,R0=k==1?0.:S.y*S.y;for(int j=0;j<2;j++){float t=((j==0?H:-H)-q.z)/e.z;vec2 g=q.xy+e.xy*t;float r=dot(g,g);if(t>.01&&r<R1&&r>=R0)return true;}
 for(int j=0;j<(k==1?1:2);j++){float rr=j==0?R1:R0,b=dot(q.xy,e.xy),h=b*b-A*(dot(q.xy,q.xy)-rr);if(h>0.){h=sqrt(h);float u=(-b-h)/A,v=(-b+h)/A;if(u>.01&&abs(q.z+u*e.z)<H)return true;if(v>.01&&abs(q.z+v*e.z)<H)return true;}}return false;}
/* where a line of sight meets piece i: how far, which way the surface faces, how far from its nearest edge */
float hit(int i,vec3 o,vec3 d,out vec3 n,out vec3 at,out float rim){vec3 q,e;rim=99.;if(!near(i,o,d,q,e))return 1e9;vec3 S=SIZE[i];int k=KIND[i];float T=1e9;n=vec3(0.);
 if(k==3){float b=dot(q,e),h=b*b-dot(q,q)+S.x*S.x;if(h<0.)return 1e9;T=-b-sqrt(h);at=q+e*T;n=at/S.x;return T;}
 if(k==0){vec3 m=1./e,a=-q*m,b=abs(m)*S,l=a-b,h=a+b;float t0=max(max(l.x,l.y),l.z),t1=min(min(h.x,h.y),h.z);if(t0>t1)return 1e9;T=t0;at=q+e*T;n=step(vec3(t0),l)*-sign(e);vec3 g=S-abs(at)+abs(n)*99.;rim=min(g.x,min(g.y,g.z));return T;}
 float A=dot(e.xy,e.xy);
 if(k==2){float t=(-S.y*.25-q.z)/e.z;vec2 g=q.xy+e.xy*t;if(e.z>0.&&dot(g,g)<S.x*S.x){T=t;n=vec3(0,0,-1);rim=S.x-length(g);}float m=S.x*S.x/(S.y*S.y),Z=q.z-S.y*.75,b=dot(q.xy,e.xy)-m*Z*e.z,c=dot(q.xy,q.xy)-m*Z*Z,Q=A-m*e.z*e.z,h=b*b-Q*c;if(h>0.){h=sqrt(h);for(int j=0;j<2;j++){float u=(-b+(j==0?-h:h))/Q,z=q.z+u*e.z;if(u<T&&z<S.y*.75&&z>-S.y*.25){vec3 p=q+e*u;vec3 w=normalize(vec3(normalize(p.xy),S.x/S.y));if(dot(w,e)<0.){T=u;n=w;rim=min((z+S.y*.25)*1.05,99.);}}}}at=q+e*T;return T;}
 float H=k==1?S.y:S.z,R1=S.x*S.x,R0=k==1?0.:S.y*S.y;{float s=-sign(e.z),t=(s*H-q.z)/e.z;vec2 g=q.xy+e.xy*t;float r=dot(g,g);if(r<R1&&r>=R0){T=t;n=vec3(0,0,s);r=sqrt(r);rim=min(S.x-r,k==1?99.:r-S.y);}}
 for(int j=0;j<(k==1?1:2);j++){float rr=j==0?R1:R0,b=dot(q.xy,e.xy),h=b*b-A*(dot(q.xy,q.xy)-rr);if(h>0.&&A>1e-6){h=sqrt(h);float u=(-b+(j==0?-h:h))/A,z=q.z+u*e.z;if(u<T&&abs(z)<H){T=u;vec2 g=(q.xy+e.xy*u)/sqrt(rr);n=vec3(j==0?g:-g,0.);rim=H-abs(z);}}}
 at=q+e*T;return T;}
vec3 lin(vec3 c){return pow(c,vec3(2.2));}
/* the wood under the paint: rings of a tree, cut the way this piece was cut from it */
float wood(int i,vec3 p){vec3 q=WAY[i]==0?p.yzx:p;float s=float(i)*17.3;q.xy+=vec2(31.+s,-23.);float r=length(q.xy*vec2(1.,1.14))+5.*noise(vec3(q.xy*.03,q.z*.007)+s)+1.2*noise(vec3(q.xy*.11,q.z*.02)+s);float f=fract(r*.2),line=smoothstep(.1,.8,f)*(1.-smoothstep(.84,1.,f));return line*(.35+.65*noise(vec3(q.xy*.05,q.z*.012)+s+5.));}
void main(){
 vec2 px=(vec2(gl_FragCoord.x,uR.y-gl_FragCoord.y)-uC)/uK;vec3 o=uX*px.x-uY*px.y+uE*2000.,d=-uE,n=vec3(0,0,1),at,w;float T=-o.z/d.z,rim=99.;int id=-1;
 for(int i=0;i<${N};i++){vec3 m,a;float r,t=hit(i,o,d,m,a,r);if(t<T){T=t;n=m;at=a;rim=r;id=i;}}
 vec3 p=o+d*T;float grit=h1(gl_FragCoord.xy),g2=h1(gl_FragCoord.xy+91.7);vec3 base=lin(uPaper);
 if(id>=0){vec3 c=lin(uCol[id]);float g=wood(id,at),v=noise(at*.045+float(id)*9.);c*=1.+.10*(v-.5)-.10*g*(id==5?.6:1.)-.05*noise(vec3(at.xy*.9,at.z*.06)+float(id));c=mix(c,c*c*1.2+.02,.06);
  /* worn where hands have held it: the paint is gone along the edges, more in some places than in others */
  float wear=noise(at*.10+float(id)*3.7)*.75+.45*noise(at*.55);float bare=smoothstep(.0,1.,(1.9*wear*wear+.12-rim)/.55)*(id==5?0.:1.);c=mix(c,lin(vec3(.86,.71,.51))*(1.-.3*g),bare*(id==6?.55:.82));
  base=mix(c,vec3(0.),id==5?uBlack:0.);n=uA[id]*n;p+=n*.05;}
 else{float f=noise(vec3(p.xy*.09,1.))*.5+noise(vec3(p.xy*vec2(.5,.62),4.))*.5;base*=1.+.022*(f-.5);p.z=.02;}
 /* the sun: a wide soft light. Each pixel looks at a few spots of it, and the grain that leaves is the grain of a print */
 vec3 S=normalize(uSun),B1=normalize(cross(S,vec3(0,0,1))),B2=cross(S,B1);float face=dot(n,S),lit=0.;
 if(face>0.&&uDay>0.){int M=0;int mask=0;for(int i=0;i<${N};i++){vec3 c=uP[i]-p;float s=dot(c,S),r=REACH[i]+max(s,0.)*.12+.5;if(s>-REACH[i]&&dot(c,c)-s*s<r*r&&uOn[i]>.5&&(i!=id||KIND[i]==4))mask|=1<<i;}
  if(mask==0)lit=1.;else{int C=int(uCount);for(int j=0;j<C;j++){float a=(float(j)+grit)*2.39996+g2*6.283,r=sqrt((float(j)+g2)/float(C))*.105;vec3 l=S+(B1*cos(a)+B2*sin(a))*r;bool hitAny=false;for(int i=0;i<${N};i++)if((mask&(1<<i))!=0&&stops(i,p,l)){hitAny=true;break;}if(!hitAny)lit+=1.;}lit/=float(C);}}
 float k=face/S.z;float key=k<1.?max(k,0.):1.+(k-1.)*.26;
 /* the room: pale light from everywhere, less of it where a piece stands close, and a little color from what is near */
 float open=1.;vec3 throwOn=vec3(0.);for(int i=0;i<${N};i++){if(i==id||uOn[i]<.5)continue;vec3 c=uP[i]-p;float D=dot(c,c),r=REACH[i]*.72,m=max(dot(n,c)*inversesqrt(D),0.);float a=min(m*r*r/D,.8);open*=1.-a*.62;float sun=.35+.65*max(dot(normalize(-c),S),0.);throwOn+=lin(uCol[i])*a*sun*(i==5?1.-uBlack:1.);}
 float up=.5+.5*n.z;vec3 room=mix(vec3(.30,.265,.29),vec3(.475,.43,.44),up)*open;if(id>=0)room+=lin(uPaper)*(1.-up)*.20;
 /* as the sun goes, the room turns blue */
 vec3 light=room*mix(vec3(1.),vec3(.115,.15,.29),uDusk)+uDay*(vec3(.525,.57,.56)*lit*key*mix(vec3(1.),vec3(1.04,1.,.93),id>=0?1.:0.)+throwOn*.36);
 /* the lamp: the ball gives light, and it falls on whatever it can see */
 if(uLamp>0.){vec3 c=uP[5]-p;float D=length(c);if(id==5){float f=.62+.38*max(dot(n,uE),0.);light=mix(light,vec3(0.),uLamp);base=mix(base,vec3(1.),uLamp);light+=uLamp*mix(vec3(1.,.62,.26),vec3(1.,.90,.66),f)*1.02;}
  else{float seen=0.;int L5=int(uCount)/2;for(int j=0;j<L5;j++){float a=(float(j)+grit)*2.39996,z=1.-2.*(float(j)+g2)/float(L5);vec3 q=uP[5]+vec3(cos(a)*sqrt(1.-z*z),sin(a)*sqrt(1.-z*z),z)*38.;vec3 l=q-p;float L=length(l);l/=L;float f=dot(n,l);if(f<=0.)continue;bool b=false;for(int i=0;i<${N};i++)if(i!=5&&uOn[i]>.5&&(i!=id||KIND[i]==4)){vec3 cc=uP[i]-p;if(dot(cc,l)>L)continue;if(stops(i,p,l)){b=true;break;}}if(!b)seen+=f;}
   light+=uLamp*uGlow*seen/float(L5)*76000./(D*D*.6+38000.);}}
 /* a dull shine, as paint has where hands have polished it */
 if(id>=0){vec3 H=normalize(S+uE);float g=pow(max(dot(n,H),0.),id==5?26.:14.);light+=uDay*lit*g*(id==5?.55:.16);}
 vec3 col=base*light;col=col/(1.+max(max(max(col.r,col.g),col.b)-.86,0.)*.75);
 col=mix(col,id==5?vec3(0.):lin(uDark),uNight*(id==5?0.:1.));
 col=pow(max(col,0.),vec3(1./2.2));col+=(grit-.5)*.014*(1.-uNight*.7);if(id==5)col=max(col,uBlack*vec3(3.,2.,16.)/255.);O=vec4(col,1.);}`;
export const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
/** o: { V: view, at: [x, y] where the middle of the table is, k: pixels to a unit, P, Q: where the pieces are and how they are turned, sun, day, dusk, lamp, night, black, count, on } */
export async function tracer(gl) {
  const { p, at } = await link(gl, FRAG).ready();
  return (o) => {
    gl.useProgram(p); gl.viewport(0, 0, gl.canvas.width, gl.canvas.height); gl.uniform2f(at("uR"), gl.canvas.width, gl.canvas.height); gl.uniform2f(at("uC"), ...o.at); const one = (n, v) => gl.uniform1f(at(n), v);
    one("uK", o.k); one("uDay", o.day ?? 1); one("uDusk", o.dusk ?? 0); one("uLamp", o.lamp ?? 0); one("uNight", o.night ?? 0); one("uBlack", o.black ?? 0); one("uCount", o.count ?? 10); gl.uniform3fv(at("uX"), o.V.R); gl.uniform3fv(at("uY"), o.V.U); gl.uniform3fv(at("uE"), o.V.E); gl.uniform3fv(at("uSun"), o.sun); gl.uniform3fv(at("uPaper"), rgb(o.paper)); gl.uniform3fv(at("uDark"), rgb(o.dark ?? "#14122b")); gl.uniform3fv(at("uGlow"), o.glow ?? [1, 0.6, 0.26]);
    gl.uniform3fv(at("uP[0]"), o.P.flat()); gl.uniformMatrix3fv(at("uA[0]"), false, o.Q.flatMap((q) => axes(q).flat())); gl.uniform3fv(at("uCol[0]"), o.colors ?? PIECES.flatMap((q) => rgb(q.color))); gl.uniform1fv(at("uOn[0]"), o.on ?? PIECES.map(() => 1)); gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
}
