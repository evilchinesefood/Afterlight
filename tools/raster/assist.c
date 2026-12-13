// Afterlight CPU assist. Opaque triangles only. Three.js still owns the
// shadow maps, transparent passes, sky, first person view and presentation.
// The incoming view is perspective, vertical FOV, with no lens shift.
#include <stdint.h>
#include <wasm_simd128.h>
#define api(n) __attribute__((export_name(#n)))
typedef uint32_t U;
typedef float V __attribute__((vector_size(16)));
typedef int I __attribute__((vector_size(16)));
typedef struct {
  V v[4];
} Mat;
typedef struct {
  V p;      // eye space, for clipping
  V colour; // diffuse RGB, injury strength
  V screen; // screen x, y, clip w, 1/w
  V tex;    // UV, damage UV
} Point;
typedef struct {
  U w, h, levels;
  U *mips[12];
} Map;
typedef struct {
  U *index, first, count, shortIndex;
  float *pos, *normal, *uv, *rgb;
  float *wear, *bones, *ids, *weights;
  int stride, alpha, side, kind;
  Map *map, *wounds;
  int repeat, scaled;
  V tint;
  Mat object;
  V texture, emission;
} Stream;
enum { LIT = 1, SKIN = 2, FLAT = 3, TEXTURED = 4, SOLID = 5 };
typedef struct {
  int width, height;
  float dx, dy;
  Mat eye;
  V sky, earth, sun, dir, fill;
  float near, far;
} Camera;
static Camera cam;
static Stream stream;
static unsigned int seq;
#define MAXP 220000
#define MAXS (512 * 384)
static Point cache[MAXP], temp[8];
static unsigned marks[MAXP];
static U front[MAXS];
static float zbuffer[MAXS];
api(maxPoints) U maxPoints() {
  return MAXP;
}
api(maxPixels) U maxPixels() {
  return MAXS;
}
api(camera) U camera() {
  return (U)&cam;
}
api(stream) U input() {
  return (U)&stream;
}
api(buffer) U framebuffer() {
  return (U)&front;
}
api(depth) U depth() {
  return (U)&zbuffer;
}
api(begin) void start() {
  // With zero inverse depth the compositing pass discards this pixel.
  // The colour buffer need not be touched until there is real coverage.
  __builtin_memset(zbuffer, 0, cam.width * cam.height * sizeof(float));
}
static inline V v3(const float *a) {
  return (V){a[0], a[1], a[2], 1};
}
static inline V unit(V a) {
  return a * (1.f / __builtin_sqrtf(a[0] * a[0] + a[1] * a[1] + a[2] * a[2] + 1e-16f));
}
static inline float dot(V a, V b) {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}
static inline V rot(Mat *m, V p) {
  return m->v[0] * p[0] + m->v[1] * p[1] + m->v[2] * p[2];
}
static inline V vec(Mat *m, V p) {
  return rot(m, p) + m->v[3];
}
static inline int ceilf_i(float a) {
  return (int)__builtin_ceilf(a);
}
static inline float sat(float a) {
  return __builtin_fminf(1, __builtin_fmaxf(a, 0));
}
static inline V color(U sample) {
  return __builtin_convertvector(
      (I)wasm_u32x4_extend_low_u16x8(wasm_u16x8_extend_low_u8x16(wasm_i32x4_splat(sample))), V);
}
static inline U pack(V p) {
  v128_t q = wasm_i16x8_narrow_i32x4(wasm_i32x4_trunc_sat_f32x4((v128_t)p), wasm_i32x4_splat(0));
  return wasm_i32x4_extract_lane(wasm_u8x16_narrow_i16x8(q, q), 0);
}
static inline U avg(U a, U b) {
  return (a & b) + (((a ^ b) & 0xfefefefe) >> 1);
}
api(pyramid) U mipmaps(Map *t, U *dst) {
  t->mips[0] = dst;
  int w = t->w, h = t->h;
  int n = 1;
  while (n < 12 && w >= 4 && h >= 4) {
    U *p = dst;
    dst += w * h;
    t->mips[n++] = dst;
    w >>= 1;
    h >>= 1;
    for (int j = 0, i = 0; j < h; j++, p += 4 * w)
      for (int x = 0; x < w * 2; x += 2)
        dst[i++] = avg(avg(p[x], p[x + 1]), avg(p[x + w * 2], p[x + w * 2 + 1]));
  }
  t->levels = n;
  return (U)(dst + w * h);
}
static inline V shade(V normal) {
  const float ndl = sat(dot(normal, cam.dir));
  return cam.earth + (normal[1] * .5f + .5f) * (cam.sky - cam.earth) + ndl * cam.sun;
}
// Cache a screen projection once per referenced vertex. Keep eye
// coordinates as well so near-plane crossings can be clipped accurately.
static inline V project(V view) {
  float z = -view[2], inv = z >= cam.near * .5f ? 1.f / z : 0;
  return (V){(view[0] * cam.dx * inv + .5f) * cam.width - .5f,
             (view[1] * cam.dy * inv + .5f) * cam.height - .5f, z, inv};
}
static __attribute__((always_inline)) Point *transform(Stream *s, U i, int mode) {
  Point *v = &cache[i];
  // The crowd and world have sparse, view-dependent index streams.
  // Skin and light only referenced vertices once per draw.
  if (marks[i] == seq)
    return v;
  marks[i] = seq;
  const int k = i * s->stride;
  V p = v3(s->pos + (s->stride ? k : i * 3));
  V n = s->normal ? v3(s->normal + (k ? k : i * 3)) : (V){0, 1, 0, 0};
  V c = s->tint;
  if (s->rgb)
    c *= v3(s->rgb + (k ? k : i * 3));
  V uv = {0};
  if (mode != SOLID) {
    const float *tex = s->uv + (k ? k : i * 2);
    uv = (V){tex[0], tex[1], 0, 0};
    if (s->repeat)
      uv = uv * s->texture + (V){s->texture[2], s->texture[3], 0, 0};
  }
  float aux = 0;
  if (mode == SKIN) {
    const float *a = s->ids + k;
    const float f = s->weights[k + 1];
    Mat *bone = (Mat *)s->bones;
    Mat *m = &bone[(U)a[0]];
    V a0 = vec(m, p), b0 = rot(m, n);
    if (f > 0) {
      m = &bone[(U)a[1]];
      a0 += f * (vec(m, p) - a0);
      b0 += f * (rot(m, n) - b0);
    }
    p = a0;
    n = b0;
    float *wear = s->wear + k;
    uv[2] = wear[0];
    uv[3] = wear[1];
    aux = wear[2];
    if (aux < 0)
      c *= 1.47f;
  }
  const V wp = s->scaled ? vec(&s->object, p) : p;
  V view = vec(&cam.eye, wp);
  v->p = view;
  v->screen = project(view);
  v->tex = uv;
  if (s->kind != FLAT) {
    V worldNormal = s->scaled ? rot(&s->object, n) : n;
    if (mode == SKIN || s->scaled)
      worldNormal = unit(worldNormal);
    V light = shade(worldNormal);
    // Match the shoulder and face bounce used by the full shader.
    if (mode == SKIN)
      light += (.155f + .397f * sat(dot(worldNormal, cam.fill)));
    c *= light;
    if (mode == TEXTURED)
      c += s->emission;
  }
  v->colour = (V)wasm_f32x4_sqrt((v128_t)c);
  v->colour[3] = aux;
  return v;
}
static inline Point projected(Point q) {
  q.p = q.screen;
  q.tex *= q.screen[3];
  return q;
}
typedef struct {
  V tex, col;
  float q;
} Grad;
typedef struct {
  U *pixels;
  U w, h;
} Sampler;
static inline Sampler sampler(Map *t, V dx, V dy, int j) {
  const U n = t->levels;
  const float du = __builtin_fmaxf(__builtin_fabsf(dx[j]), __builtin_fabsf(dy[j])) * t->w;
  const float dv = __builtin_fmaxf(__builtin_fabsf(dx[j + 1]), __builtin_fabsf(dy[j + 1])) * t->h;
  union {
    float f;
    uint32_t u;
  } estimate = {__builtin_fmaxf(du, dv) * 1.31f};
  // The binary exponent gives floor(log2(footprint)).
  int lod = (int)(estimate.u >> 23) - 127;
  lod = lod < 0 ? 0 : lod >= n ? n - 1 : lod;
  return (Sampler){t->mips[lod], t->w >> lod, t->h >> lod};
}
static inline V point(Sampler s, float u, float v) {
  U x = (U)(int)(u * s.w + 32.f * s.w) & (s.w - 1), y = (U)(int)(v * s.h + 32.f * s.h) & (s.h - 1);
  return color(s.pixels[x + y * s.w]);
}
static __attribute__((always_inline)) void raster(Stream *s, const Point *p0, const Point *p1,
                                                  const Point *p2, int mode) {
  Point a = projected(*p0), b = projected(*p1), c = projected(*p2);
  float dx = b.p[0] - a.p[0], dy = b.p[1] - a.p[1], ex = c.p[0] - a.p[0], ey = c.p[1] - a.p[1];
  float area = dx * ey - dy * ex;
  if (s->side == 0 && area < .025f)
    return;
  if (s->side == 1 && area > -.025f)
    return;
  if (__builtin_fabsf(area) < .025f)
    return;
  // Sort top to bottom. Evaluate attributes only on covered scanlines.
  // UVs use perspective correction. Vertex lighting is interpolated in
  // display space to avoid a per-fragment linearisation step.
  Point *top = &a, *mid = &b, *bot = &c;
  if (top->p[1] > mid->p[1]) {
    Point *t = top;
    top = mid;
    mid = t;
  }
  if (mid->p[1] > bot->p[1]) {
    Point *t = mid;
    mid = bot;
    bot = t;
  }
  if (top->p[1] > mid->p[1]) {
    Point *t = top;
    top = mid;
    mid = t;
  }
  int y0 = ceilf_i(top->p[1]), y1 = ceilf_i(mid->p[1]), y2 = ceilf_i(bot->p[1]);
  if (y0 < 0)
    y0 = 0;
  if (y2 > cam.height)
    y2 = cam.height;
  if (y2 <= y0)
    return;
  if ((a.p[0] < 0 && b.p[0] < 0 && c.p[0] < 0) ||
      (a.p[0] >= cam.width && b.p[0] >= cam.width && c.p[0] >= cam.width))
    return;
  const float inv = 1.f / area, ddx = ey * inv, dex = -dy * inv, ddy = -ex * inv, dey = dx * inv;
  Grad along, down;
#define ATTR(n, f)                                                                                           \
  along.n = (b.f - a.f) * ddx + (c.f - a.f) * dex;                                                           \
  down.n = (b.f - a.f) * ddy + (c.f - a.f) * dey
  ATTR(col, colour);
  ATTR(tex, tex);
  ATTR(q, p[3]);
  const float split = (bot->p[0] - top->p[0]) / (bot->p[1] - top->p[1]);
  const float altitude = (a.p[2] + b.p[2] + c.p[2]) * .333333f;
  Sampler tex = {0}, blood = {0};
  if (mode != SOLID) {
    const V uv = (a.tex + b.tex + c.tex) / (a.p[3] + b.p[3] + c.p[3]);
    V derivX = (along.tex - uv * along.q) * altitude, derivY = (down.tex - uv * down.q) * altitude;
    tex = sampler(s->map, derivX, derivY, 0);
    if (mode == SKIN)
      blood = sampler(s->wounds, derivX, derivY, 2);
  }
  int alpha = s->alpha;
  for (int part = 0; part < 2; part++) {
    Point *l = part ? mid : top, *r = part ? bot : mid;
    int from = part && y1 > y0 ? y1 : y0, to = !part && y1 < y2 ? y1 : y2;
    if (to <= from)
      continue;
    const float m = (r->p[0] - l->p[0]) / (r->p[1] - l->p[1]);
    for (int y = from; y < to; y++) {
      float j = y - a.p[1];
      int x0 = ceilf_i(l->p[0] + m * (y - l->p[1])), x1 = ceilf_i(top->p[0] + split * (y - top->p[1]));
      if (x1 < x0) {
        int t = x1;
        x1 = x0;
        x0 = t;
      }
      if (x0 < 0)
        x0 = 0;
      if (x1 > cam.width)
        x1 = cam.width;
      if (x1 <= x0)
        continue;
      const float base = x0 - a.p[0];
      int idx = y * cam.width + x0, end = idx + (x1 - x0);
      float z = a.p[3] + down.q * j + along.q * base;
      V t = a.tex + down.tex * j + along.tex * base;
      V col = a.colour + down.col * j + along.col * base;

      for (; idx < end; idx++, z += along.q, t += along.tex, col += along.col) {
        if (z <= zbuffer[idx]) {
          // Long spans of city geometry often sit behind a closer facade.
          // Test four more depths together before interpolating their UVs.
          if (mode == TEXTURED && idx + 4 < end) {
            const V q = z + (V){1, 2, 3, 4} * along.q;
            if (!wasm_v128_any_true(wasm_f32x4_gt((v128_t)q, wasm_v128_load(zbuffer + idx + 1)))) {
              idx += 4;
              z += along.q * 4;
              t += along.tex * 4;
              col += along.col * 4;
            }
          }
          continue;
        }
        V sample = (V){255, 255, 255, 255};
        if (mode != SOLID) {
          const float w = 1.f / z;
          V coord = t * w;
          sample = point(tex, coord[0], coord[1]);
          if (sample[3] < alpha)
            continue;
          if (mode == SKIN && col[3] > 0) {
            V mark = point(blood, coord[2], coord[3]);
            sample += sat(mark[3] * col[3] * (1.f / 255.f)) * (mark - sample);
          }
        }
        V output = sample * col;
        zbuffer[idx] = z;
        front[idx] = pack(output) | 0xff000000;
      }
    }
  }
}
static __attribute__((always_inline)) void face(Stream *s, Point *a, Point *b, Point *c, int mode) {
  const int outside = (a->p[2] > -cam.near) + (b->p[2] > -cam.near) + (c->p[2] > -cam.near);
  if (outside == 3 || (a->p[2] < -cam.far && b->p[2] < -cam.far && c->p[2] < -cam.far))
    return;
  if (!outside) {
    raster(s, a, b, c, mode);
    return;
  }
  // Clip edges before perspective division to avoid giant inverted
  // triangles when an actor or a door crosses the eye plane.
  Point *points[3] = {a, b, c};
  int out = 0;
  for (int j = 0; j < 3; j++) {
    Point *l = points[j], *r = points[(j + 1) % 3];
    const int left = l->p[2] <= -cam.near, right = r->p[2] <= -cam.near;
    if (left)
      temp[out++] = *l;
    if (left != right) {
      float f = (-cam.near - l->p[2]) / (r->p[2] - l->p[2]);
#define CLIP(k) temp[out].k = l->k + f * (r->k - l->k)
      CLIP(p);
      temp[out].screen = project(temp[out].p);
      CLIP(tex);
      CLIP(colour);
      out++;
    }
  }
  raster(s, temp, temp + 1, temp + 2, mode);
  if (out == 4)
    raster(s, temp, temp + 2, temp + 3, mode);
}
static __attribute__((always_inline)) void draw(int mode) {
  Stream *s = &stream;
  ++seq;
  U n = s->first + s->count;
  for (U i = s->first; i < n; i += 3) {
    U a = i, b = i + 1, c = i + 2;
    if (s->index) {
      if (s->shortIndex) {
        uint16_t *p = (uint16_t *)s->index + i;
        a = p[0];
        b = p[1];
        c = p[2];
      } else {
        U *p = s->index + i;
        a = p[0];
        b = p[1];
        c = p[2];
      }
    }
    if (a == b || a == c || b == c)
      continue;
    if (a >= MAXP || b >= MAXP || c >= MAXP)
      continue;
    face(s, transform(s, a, mode), transform(s, b, mode), transform(s, c, mode), mode);
  }
}
api(mesh) void mesh() {
  // Specialise the inner loop once per submission. In particular, most
  // city surfaces do not need a wound layer, joint palette or alpha test.
  if (stream.kind == SKIN)
    draw(SKIN);
  else if (stream.map)
    draw(TEXTURED);
  else
    draw(SOLID);
}
