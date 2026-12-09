(() => {
 'use strict';
 const V='attribute vec2 p; varying vec2 uv; void main(){uv=vec2((p.x+1.)*.5,(1.-p.y)*.5);gl_Position=vec4(p,0.,1.);}';
 const F=`precision mediump float;
 varying vec2 uv;
 uniform sampler2D baseTex, practicalTex, accentTex;
 uniform vec2 blastAt, strikeAt;
 uniform vec3 spillTone, strikeTone;
 uniform float practical, burst, chase, time, hasAccent, strike, cabinetHeat;
 float g(float x){return exp(-x*x);}
 void main(){
   vec4 basePx=texture2D(baseTex,uv);
   vec3 base=mix(vec3(.006,.003,.008),pow(basePx.rgb,vec3(2.2)),basePx.a);
   vec4 lampPx=texture2D(practicalTex,uv);
   vec3 lamps=pow(lampPx.rgb,vec3(2.2))*lampPx.a;
   vec4 edgePx=texture2D(accentTex,uv);
   vec3 edge=pow(edgePx.rgb,vec3(2.2))*edgePx.a;
   float wave=g((uv.x-chase)*8.);
   float flash=g(length((uv-blastAt)*vec2(2.9,2.0)));
   float glint=step(0.,time)*g((uv.x+uv.y*.3-fract(time*.055)*1.8+.24)*43.);
   float metal=smoothstep(.025,.39,dot(base,vec3(.45,.4,.15)));
   vec3 practicalTint=mix(vec3(1.),vec3(1.24,.61,1.55),cabinetHeat*.58);
   vec3 l=base+lamps*practicalTint*(practical+.85*wave*step(0.,chase));
   l+=cabinetHeat*lamps*vec3(.19,.012,.16)*.15;
   l+=burst*(edge*hasAccent*.66+spillTone*flash*(.28+metal));
   float rail=g((uv.x-strikeAt.x)*8.2);
   float reflection=g(length((uv-strikeAt)*vec2(4.0,3.2)));
   l+=strike*(lamps*.72*rail+strikeTone*reflection*(.28+metal));
   l+=vec3(.035,.021,.010)*glint*metal;
   gl_FragColor=vec4(pow(clamp(l,0.,1.),vec3(.454545)),1.);
 }`;
 function open(canvas, images){
   const gl=canvas.getContext('webgl',{alpha:false,preserveDrawingBuffer:false,antialias:false,depth:false,stencil:false});
   if(!gl) throw Error('WebGL unavailable');
   function shader(kind,source){
     const s=gl.createShader(kind);gl.shaderSource(s,source);gl.compileShader(s);
     if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s));
     return s;
   }
   const p=gl.createProgram();gl.attachShader(p,shader(gl.VERTEX_SHADER,V));gl.attachShader(p,shader(gl.FRAGMENT_SHADER,F));gl.linkProgram(p);
   if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
   gl.useProgram(p);
   const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);
   gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
   const a=gl.getAttribLocation(p,'p');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);
   const uniform={};for(const k of ['baseTex','practicalTex','accentTex','spillTone','strikeTone','blastAt','strikeAt','strike','practical','burst','chase','time','hasAccent','cabinetHeat'])uniform[k]=gl.getUniformLocation(p,k);
   function tex(i,im,label){
     gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
     gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
     gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
     gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
     if(im)gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,im);
     else gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([0,0,0,255]));
     gl.uniform1i(uniform[label],i);
   }
   tex(0,images.base,'baseTex');tex(1,images.practical,'practicalTex');tex(2,images.accent,'accentTex');
   gl.uniform1f(uniform.hasAccent,images.accent?1:0);
   return (w,h,o)=>{
     if(gl.isContextLost())return;
     if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
     gl.viewport(0,0,w,h);gl.uniform2f(uniform.blastAt,o.blastX,o.blastY);gl.uniform2f(uniform.strikeAt,o.strikeX,o.strikeY);
     gl.uniform3fv(uniform.spillTone,o.spillTone);gl.uniform3fv(uniform.strikeTone,o.strikeTone);
     for(const k of ['practical','burst','chase','time','strike','cabinetHeat'])gl.uniform1f(uniform[k],o[k]);
     gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
   };
 }
 globalThis.BrassLight={open};
})();
