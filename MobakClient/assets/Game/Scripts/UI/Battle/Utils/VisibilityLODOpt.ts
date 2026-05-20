import { Camera, Vec3, view } from "cc";

/**
 * [PERF Pkg-O] Visibility-level-of-detail pre-cull for world-anchored
 * UI elements (HP bars, damage popups, drops).
 *
 * What the legacy path does (per-element, per render frame):
 *   - owner.getWorldPosition()
 *   - cameraComponent.convertToUINode()  ← worldToScreen + convertToNodeSpaceAR
 *   - RenderScaleOpt.CompensateUIVec3()
 *   - screen-rect visibility test (uiVec3 vs halfScreen)
 *   - deactivate if off-screen
 *
 * Even when the element ends up deactivated, the projection math
 * (~5–10 µs / element × 60+ elements / frame on a busy map) is still
 * paid. This package short-circuits before that: once per render frame
 * we compute the camera's visible XZ rectangle on the ground plane and
 * cache it; each element then does a 4-compare AABB test against its
 * owner's world XZ, deactivating outright if outside.
 *
 * Determinism note:
 *   This is a RENDER-side optimisation only — it never affects logic,
 *   AI decisions, or game state. The pre-cull is identical to what
 *   the existing screen-rect cull does, just done cheaper. Lockstep
 *   is unaffected.
 *
 * Off-by-default. Toggle via PerfFlagsPanel ("Visibility LOD").
 */
export class VisibilityLODOpt {
  /**
   * MASTER FLAG. When false, refreshBounds() and isCulled() are both
   * single-boolean-check no-ops — zero behaviour change relative to
   * the pre-package path.
   */
  public static ENABLED: boolean = false;

  /**
   * Padding factor applied to the visible ground rectangle. Matches
   * the existing 1.2× UI-cull factor in UIWorldElement so creatures
   * just-off-camera still update their HP bars (no pop-in flicker on
   * small camera pans).
   */
  public static readonly PADDING: number = 1.2;

  /**
   * Fallback half-size (in world units) used when the camera frustum
   * → ground projection degenerates (no rays cross Y=0). Sized
   * generously so we never under-cull.
   */
  private static readonly FALLBACK_HALF: number = 50;

  // Cached XZ-AABB of the visible ground area, padded.
  // Refreshed once per render frame by refreshBounds().
  private static _minX: number = -Infinity;
  private static _maxX: number = Infinity;
  private static _minZ: number = -Infinity;
  private static _maxZ: number = Infinity;
  private static _ready: boolean = false;

  // Scratch vectors — reused every call to avoid per-frame GC.
  private static _scratch1: Vec3 = new Vec3();
  private static _scratch2: Vec3 = new Vec3();

  // Diagnostic counters — reset each refresh.
  private static _statsCulled: number = 0;
  private static _statsKept: number = 0;

  /**
   * Refresh the cached visible XZ-rectangle on the ground plane.
   *
   * Called once per render frame (from UIWorldElementManager
   * .updateRendering) so all per-element isCulled() calls share the
   * same bounds.
   *
   * Algorithm:
   *   1. For each of the 4 screen corners, do `camera.screenToWorld()`
   *      at the far plane (z = 1) to get a world-space point on the
   *      view ray.
   *   2. Construct the ray from the camera world position through that
   *      point, intersect with the Y = 0 plane.
   *   3. AABB the 4 ground intersections, apply padding.
   *
   * Cost: 4 screenToWorld + ~4 Vec3 ops + ~8 compares. ~few microseconds.
   *
   * Robust to degenerate cameras (parallel-to-ground rays, no ground
   * crossing): falls back to a generous box centred on the camera.
   */
  public static refreshBounds(camera: Camera | null): void {
    if (!VisibilityLODOpt.ENABLED) {
      this._ready = false;
      return;
    }
    if (!camera || !camera.node) {
      this._ready = false;
      return;
    }

    const screen = view.getVisibleSize();
    // camera.node.worldPosition returns a shared Vec3 — do not mutate.
    const camPos = camera.node.worldPosition;

    // Four screen corners, walked in a fixed deterministic order. This
    // is a render-side helper so iteration order would be safe anyway,
    // but consistent code matches the rest of the project's style.
    const cornerXs = [0, screen.width, 0, screen.width];
    const cornerYs = [0, 0, screen.height, screen.height];

    let minX = Infinity, maxX = -Infinity;
    let minZ = Infinity, maxZ = -Infinity;
    let hits = 0;

    for (let i = 0; i < 4; i++) {
      // Unproject the screen corner to a world-space point on the
      // far plane. screenToWorld in Cocos 3.x treats Z as a normalized
      // depth (0 = near, 1 = far); 1 gives us the longest ray and
      // avoids precision issues near the camera.
      this._scratch1.set(cornerXs[i], cornerYs[i], 1);
      camera.screenToWorld(this._scratch1, this._scratch2);

      // Ray = camPos → scratch2
      const dirX = this._scratch2.x - camPos.x;
      const dirY = this._scratch2.y - camPos.y;
      const dirZ = this._scratch2.z - camPos.z;

      // Intersect ray with Y = 0 plane:  camPos.y + t * dirY = 0
      if (Math.abs(dirY) < 1e-6) continue;     // parallel to ground
      const t = -camPos.y / dirY;
      if (t < 0) continue;                     // ray points away from ground

      const groundX = camPos.x + t * dirX;
      const groundZ = camPos.z + t * dirZ;

      if (groundX < minX) minX = groundX;
      if (groundX > maxX) maxX = groundX;
      if (groundZ < minZ) minZ = groundZ;
      if (groundZ > maxZ) maxZ = groundZ;
      hits++;
    }

    if (hits < 2) {
      // Degenerate camera state (rare — only during initial setup or
      // a weird camera angle). Fall back to a generous box centred on
      // the camera position so we never under-cull anything.
      this._minX = camPos.x - VisibilityLODOpt.FALLBACK_HALF;
      this._maxX = camPos.x + VisibilityLODOpt.FALLBACK_HALF;
      this._minZ = camPos.z - VisibilityLODOpt.FALLBACK_HALF;
      this._maxZ = camPos.z + VisibilityLODOpt.FALLBACK_HALF;
    } else {
      // Apply symmetric padding around the centre. PADDING - 1 is the
      // total extra fraction, half on each side.
      const padX = (maxX - minX) * (VisibilityLODOpt.PADDING - 1) * 0.5;
      const padZ = (maxZ - minZ) * (VisibilityLODOpt.PADDING - 1) * 0.5;
      this._minX = minX - padX;
      this._maxX = maxX + padX;
      this._minZ = minZ - padZ;
      this._maxZ = maxZ + padZ;
    }
    this._ready = true;

    // Reset frame stats counters here, since refreshBounds runs exactly
    // once per render frame (called from UIWorldElementManager).
    this._statsCulled = 0;
    this._statsKept = 0;
  }

  /**
   * Fast AABB test. Returns true if the world XZ position is OUTSIDE
   * the padded visible rectangle and the element should be skipped.
   *
   * Cost: 4 number compares + 2 counter increments. Single-digit ns.
   *
   * When ENABLED is false, returns false (no culling) — callers fall
   * through to the existing screen-rect check. So leaving this on
   * everywhere is safe even when the package is disabled.
   */
  public static isCulled(worldX: number, worldZ: number): boolean {
    if (!VisibilityLODOpt.ENABLED) return false;
    if (!this._ready) return false;
    const culled =
      worldX < this._minX ||
      worldX > this._maxX ||
      worldZ < this._minZ ||
      worldZ > this._maxZ;
    if (culled) this._statsCulled++;
    else this._statsKept++;
    return culled;
  }

  /**
   * Diagnostic snapshot for the current frame. Reset on each
   * refreshBounds() call.
   */
  public static getStats(): { culled: number; kept: number } {
    return { culled: this._statsCulled, kept: this._statsKept };
  }
}

// Expose globally so DevTools can flip the flag or peek at stats:
//   VisibilityLODOpt.ENABLED = true
//   VisibilityLODOpt.getStats()
if (typeof (globalThis as any) !== "undefined") {
  (globalThis as any).VisibilityLODOpt = VisibilityLODOpt;
}
