// Панорама остаётся неподвижной. Сцена, свет и вода рассчитаны в координатах камеры.
varying vec2 st;
uniform sampler2D picture, vessels;
uniform float phase, night;
uniform vec2 launch;
const vec2 size = vec2(1536.,1024.);
const float focal = 1236.077;
const float horizon = 612.;

float sat(float x) { return clamp(x,0.,1.); }
float sq(float x) { return x*x; }
float hash(vec2 p) {
  vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
float noise(vec2 p) {
  vec2 i=floor(p),r=fract(p);
  r=r*r*(3.-2.*r);
  return mix(mix(hash(i),hash(i+vec2(1,0)),r.x),
             mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),r.x),r.y);
}
float segment(vec2 p, vec2 a, vec2 b) {
  vec2 v=b-a;
  return length(p-a-sat(dot(p-a,v)/dot(v,v))*v);
}
vec2 uv(vec2 p) { return vec2(p.x/size.x,1.-p.y/size.y); }
vec3 plate(vec2 p) { return texture2D(picture,uv(p)).rgb; }

// Ленты сияния — светящиеся слои на разных высотах с независимыми складками.
vec3 sky(vec2 p) {
  vec2 v=p/size;
  vec3 lights=vec3(0.);
  for(int i=0; i<2; i++){
    float k=float(i);
    float x=v.x*5.2+k*3.8+.34*sin(phase*2.+k);
    float arch=.14+.092*k+.103*sin(x*.94+phase+k)+.022*sin(x*3.-phase*2.);
    float folds=noise(vec2(x*3.,k+sin(phase*2.)*.5));
    float d=v.y-arch-.06*(folds-.5)-.013*noise(vec2(x*11.,cos(phase)));
    float streak=.51+.33*noise(vec2(x*29.,sin(phase)))+.16*noise(vec2(x*110.,cos(phase)));
    float shaft=exp(min(d,0.)*14.-max(d,0.)*92.);
    vec3 color=mix(vec3(.095,.85,.53),vec3(.49,.17,.77),sat(-d*5.+.14*k+.13*sin(x*2.)));
    lights+=color*streak*shaft*(.39+.57*folds)*(1.-.14*k);
  }
  float stars=0.;
  for(int i=0; i<2; i++){
    float scale=21.+float(i)*14.;
    vec2 g=p/scale;
    float seed=hash(floor(g));
    vec2 delta=(fract(g)-.2-.6*vec2(hash(floor(g)+2.),hash(floor(g)+3.)))*scale;
    stars+=step(.74,seed)*exp(-dot(delta,delta)*1.15)*(.58+.24*sin(seed*125.+phase*6.));
  }
  return (lights+.79*stars)*smoothstep(.27,.97,night)*(1.-smoothstep(.26,.55,v.y));
}

// Свет фар движется вдоль полотна с поправкой на перспективу.
vec3 traffic(vec2 p) {
  vec3 shine=vec3(0.);
  for(int i=0;i<12;i++){
    float k=float(i), lane=mod(k,2.);
    float f=fract(k*.426+phase/6.2831853*(1.+floor(mod(k,3.)*.6))*(1.-lane*2.));
    float x=720.*(1.-sq(1.-f)) - 36.;
    float y=547.+.165*x-.000037*x*x+4.*lane;
    float width=mix(48.,9.,f);
    vec2 delta=vec2(p.x-x,p.y-y-.143*(p.x-x));
    float glow=exp(-sq(delta.x/width)-sq(delta.y/1.7));
    float lamp=exp(-dot(delta,delta)*.12);
    vec3 color=mix(vec3(1.,.17,.02),vec3(1.,.94,.67),lane);
    shine+=(color*glow*.72+color*lamp*1.25)*(1.-smoothstep(624.,675.,x));
  }
  return shine;
}

vec3 bridge(vec2 p) {
  vec3 sum=vec3(0.);
  // Вантовая подсветка проходит от левого опорного узла к правому.
  float wave=.5+.5*cos(p.x*.016-phase*4.);
  float a=smoothstep(778.,860.,p.x)*(1.-smoothstep(1230.,1320.,p.x));
  vec3 tint=mix(vec3(.13,.67,1.),vec3(.88,.24,1.),wave);
  float line=segment(p,vec2(786,615),vec2(1264,597));
  sum+=tint*a*(.42*exp(-line*.13)+.34*exp(-line*.47));
  float shaft=segment(p,vec2(1135,455),vec2(1137,618));
  sum+=tint*.53*exp(-shaft*.19);
  for (int i=0; i<4; i++) {
    float k=float(i);
    vec2 top=vec2(1135.,459.+k*10.);
    float r=segment(p,top,vec2(800.+k*33.,612.-k*1.3));
    float l=segment(p,top,vec2(1310.-k*12.,585.+k*4.));
    sum+=tint*(.22+.41*wave)*exp(-min(l,r)*.74);
  }
  return sum;
}

// Сумма коротких гравитационных волн. Угловые частоты кратны периоду ролика.
vec2 slope(vec2 pos){
  vec2 normal=vec2(0.);
  float frequency=1.9;
  float weight=.38;
  vec2 dir=vec2(.14,.99);
  for(int i=0;i<13;i++){
    float w=floor(sqrt(9.81*frequency)*16./6.2831853+.5);
    float a=dot(pos,dir)*frequency-phase*w+float(i)*2.5;
    normal+=dir*(cos(a)+.12*cos(2.*a))*weight;
    pos+=dir*sin(a)*.027;
    dir=mat2(.713,.701,-.701,.713)*dir;
    weight*=.886;
    frequency*=1.32;
  }
  return normal;
}
vec3 river(vec2 p,vec3 color){
  float y=p.y-horizon;
  vec2 q=vec2(p.x-768.,focal)*9./y;
  vec2 delta=q-launch;
  vec2 local=mat2(.99083,-.13511,.13511,.99083)*delta;
  float behind=max(0.,-local.x);
  float side=abs(local.y);
  float hull=1.44*(1.-smoothstep(1.7,5.6,local.x));
  float edge=side-hull-behind*.185;
  float energy=exp(-behind*.078)*(1.-smoothstep(2.8,5.6,local.x));
  float ridge=exp(-sq(edge/(.42+.047*behind)))*energy;
  float churn=exp(-sq(side/(.55+.16*behind)))*step(5.,behind)*energy;
  vec2 n=slope(q);
  n.y+=ridge*.65*cos(edge*8.-phase*12.);
  vec3 normal=normalize(vec3(.026*n.x,1.,.037*n.y));
  vec3 eye=normalize(vec3(q.x,-9.,q.y));
  vec3 ray=reflect(eye,normal);
  vec2 hit=vec2(768.,horizon)+focal*vec2(ray.x,-ray.y)/max(.1,ray.z);
  float fresnel=.04+.96*pow(1.-sat(dot(-eye,normal)),5.);
  vec3 reflected=texture2D(picture,uv(hit),1.6).rgb;
  vec3 tint=mix(vec3(.84,.65,.61),vec3(.1,.24,.52),night);
  float cold=smoothstep(.52,.92,reflected.b)*night;
  vec3 liquid=vec3(.043,.063,.112)+tint*.15+reflected*tint*(.27+1.4*fresnel)+cold*vec3(.035,.06,.09);
  float path=exp(-sq((p.x-747.+n.x*69.)/(42.+y*.15)));
  float sparkle=pow(sat(.53+.6*n.y),5.);
  float spec=path*(.3+sparkle*2.);
  liquid+=vec3(1.,.54,.14)*spec*(1.-night);
  float shimmer=sat(.51+n.y*.62);
  float fade=smoothstep(658.,716.,p.y);
  // Отражения фонарей и солнечная дорожка остаются привязаны к берегам.
  vec3 lit=color*(.71+shimmer*.47);
  lit+=vec3(.64,.36,.12)*spec*(1.-night);
  float ice=exp(-sq((p.x-1136.+n.x*64.)/(16.+y*.18)));
  float gold=exp(-sq((p.x-363.+n.x*64.)/(28.+y*.17)));
  lit+=(vec3(.2,.16,.74)*ice+vec3(.81,.22,.065)*gold)*shimmer*night*.62;
  lit+=vec3(.025,.15,.12)*night*shimmer*smoothstep(725.,1050.,p.y);
  vec3 water=mix(lit,liquid,.18+smoothstep(700.,1100.,p.y)*.29);
  float shadow=exp(-sq((local.x+.4)/6.)-sq(local.y/2.6));
  water*=1.-shadow*.53;
  vec4 mirrored=texture2D(vessels,uv(p+vec2(n.x*4.,n.y*14.)));
  if(p.y>horizon+9.*focal/launch.y+2.){
    water=mix(water,sqrt(mirrored.rgb)*.79,mirrored.a*.62);
  }
  float froth=sat(.46+noise(q*5.+cos(phase*7.))*.51+n.x*.41);
  float wake=sat(ridge*1.56+churn*1.82)*froth;
  water=mix(water,mix(vec3(.98,.9,.84),vec3(.52,.65,.79),night),wake*.89);
  return mix(color,water,fade);
}
void main() {
  vec2 p=vec2(st.x,1.-st.y)*size;
  vec3 rgb=plate(p);
  float light=max(rgb.r,max(rgb.g,rgb.b));
  // Пропускаем огни города через смену экспозиции, солнце скрывается за горизонтом.
  float city=max(smoothstep(577.,614.,p.y),
    max(smoothstep(334.,433.,p.y)*(1.-smoothstep(201.,283.,p.x)),
        smoothstep(409.,479.,p.y)*smoothstep(1270.,1370.,p.x)));
  float bulbs=smoothstep(.64,1.,light)*city*smoothstep(.18,.78,rgb.g);
  float afterglow=exp(-sq((p.x-747.)/275.)-sq((p.y-599.)/92.));
  vec3 dusk=rgb*vec3(.175,.228,.44)+vec3(.005,.025,.092);
  dusk+=bulbs*vec3(.86,.59,.25)*(1.-smoothstep(655.,692.,p.y));
  dusk+=vec3(.04,.028,.089)*smoothstep(210.,615.,p.y);
  float skyMask=smoothstep(.58,.85,rgb.r)*(1.-smoothstep(598.,610.,p.y));
  dusk=mix(dusk,vec3(.185,.148,.281)+rgb*vec3(.025,.044,.09)+
    vec3(.13,.035,.00)*afterglow,skyMask*afterglow);
  vec3 color=mix(rgb,dusk,night);
  if(p.y<608.) {
    float openSky=smoothstep(.13,.38,rgb.b)*smoothstep(-.12,.06,rgb.b-.4*rgb.r);
    color+=sky(p)*openSky;
    vec2 sun=p-vec2(746.6,592.);
    color+=vec3(1.,.54,.15)*exp(-length(sun)*.021)*(.15+.15*sin(phase*2.))*(1.-night);
    // Оранжевая арка сургутского пилона и сигнальные огни на его вершине.
    if(p.x>301. && p.x<436. && p.y>112.) {
      float rail=min(abs(p.x-343.+(p.y-135.)*.025),abs(p.x-391.-(p.y-135.)*.024));
      float brace=smoothstep(.09,.32,rgb.r-rgb.b)*smoothstep(.12,.32,rgb.r-rgb.g);
      color+=night*brace*vec3(.68,.21,.02)*(exp(-rail*.06)+.18);
      float lightDist=length(vec2(abs(p.x-367.)-25.,p.y-129.));
      color+=vec3(1.,.08,.02)*exp(-lightDist*.29)*pow(.5+.5*cos(phase*12.),9.);
    }
  }
  if (p.x<700. && p.y>526. && p.y<666.) color+=traffic(p);
  if (p.x>760. && p.y>411. && p.y<649.) color+=bridge(p)*(.26+night*.76);
  if (p.y>658.){
    color=river(p,color);
    vec4 boat=texture2D(vessels,st);
    if(p.y<horizon+9.*focal/launch.y+1.5) color=mix(color,sqrt(boat.rgb),boat.a);
  }
  gl_FragColor=vec4(color,1.);
}
