/* One artwork, no tiling. Blue clusters drift and change shape inside it. */
(function () {
  var story = document.querySelector(".story");
  var canvas = document.querySelector(".story__pixels canvas");
  if (!story || !canvas) return;

  var gl = canvas.getContext("webgl", { alpha: true, premultipliedAlpha: false, antialias: false, preserveDrawingBuffer: true });
  if (!gl) return;

  function compile(type, source) {
    var shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    return shader;
  }

  var program = gl.createProgram();
  gl.attachShader(program, compile(gl.VERTEX_SHADER, [
    "attribute vec2 aPos;",
    "varying vec2 vUv;",
    "void main() {",
    "  vUv = vec2(aPos.x * 0.5 + 0.5, 0.5 - aPos.y * 0.5);",
    "  gl_Position = vec4(aPos, 0.0, 1.0);",
    "}"
  ].join("\n")));
  gl.attachShader(program, compile(gl.FRAGMENT_SHADER, [
    "precision mediump float;",
    "uniform sampler2D uTex;",
    "uniform float uTime;",
    "uniform float uAmp;",
    "uniform vec2 uCover;",
    "varying vec2 vUv;",
    "void main() {",
    "  float t = uTime;",
    "  vec2 uv = (vUv - 0.5) * uCover + 0.5;",
    "  vec2 flow = vec2(",
    "    sin(uv.y * 2.1 + t) * 0.022 + sin(uv.x * 1.25 - t * 0.72) * 0.016,",
    "    cos(uv.x * 1.7 + t * 0.84) * 0.022 + cos(uv.y * 1.05 + t * 0.5) * 0.014",
    "  );",
    "  flow += vec2(",
    "    sin(uv.x * 3.2 + uv.y * 2.4 + t * 0.63) * 0.010,",
    "    cos(uv.y * 2.8 - uv.x * 1.6 - t * 0.57) * 0.010",
    "  );",
    "  flow *= uAmp;",
    "  vec2 p = clamp(uv * 0.94 + 0.03 + flow, 0.001, 0.999);",
    "  gl_FragColor = texture2D(uTex, p);",
    "}"
  ].join("\n")));
  gl.linkProgram(program);
  gl.useProgram(program);

  var buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  var aPos = gl.getAttribLocation(program, "aPos");
  gl.enableVertexAttribArray(aPos);
  gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

  var uTime = gl.getUniformLocation(program, "uTime");
  var uAmp = gl.getUniformLocation(program, "uAmp");
  var uCover = gl.getUniformLocation(program, "uCover");
  var texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

  var ready = false;
  var image = new Image();
  image.onload = function () {
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
    ready = true;
  };
  image.src = "./media/aake/web/story-pixels.png";

  function resize() {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var w = Math.max(1, Math.round(canvas.clientWidth * dpr));
    var h = Math.max(1, Math.round(canvas.clientHeight * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
      gl.viewport(0, 0, w, h);
    }
    var imageAspect = 722 / 450;
    var canvasAspect = w / h;
    var phone = canvas.clientWidth <= 809;
    if (phone) {
      // One large crop of the artwork. Dots stay round instead of stretching tall.
      gl.uniform2f(uCover, canvasAspect / imageAspect, 1);
      gl.uniform1f(uAmp, 1.65);
    } else if (canvasAspect > imageAspect) {
      gl.uniform2f(uCover, imageAspect / canvasAspect, 1);
      gl.uniform1f(uAmp, 1);
    } else {
      gl.uniform2f(uCover, 1, canvasAspect / imageAspect);
      gl.uniform1f(uAmp, 1);
    }
  }

  var running = true;
  function frame(now) {
    if (!running) return;
    resize();
    if (ready) {
      gl.uniform1f(uTime, now * 0.00042);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    requestAnimationFrame(frame);
  }

  if ("IntersectionObserver" in window) {
    var observer = new IntersectionObserver(function (entries) {
      var on = entries[0] && entries[0].isIntersecting;
      if (on && !running) {
        running = true;
        requestAnimationFrame(frame);
      } else if (!on) {
        running = false;
      }
    }, { root: null, threshold: 0 });
    observer.observe(story);
  }

  requestAnimationFrame(frame);
  window.addEventListener("resize", resize);
})();
