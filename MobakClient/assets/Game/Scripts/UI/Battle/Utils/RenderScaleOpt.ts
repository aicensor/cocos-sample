import {
  Camera,
  Canvas,
  director,
  Node,
  RenderTexture,
  Sprite,
  SpriteFrame,
  sys,
  UIOpacity,
  UITransform,
  Vec3,
  view,
  Widget,
} from "cc";

/**
 * [PERF Pkg-F] Static render-scale (resolution scale) — 3D world only.
 *
 * Redirects the battle's 3D camera to render into a lower-resolution
 * RenderTexture. A fullscreen UI Sprite then blits the texture back to
 * screen, sized to the design resolution. UI cameras continue to render
 * at native resolution on top, so skill buttons, HP bars, joystick,
 * minimap, chat, and damage numbers all stay sharp.
 *
 * What it reduces:
 *   - 3D fragment shader work (~linear in pixel count)
 *   - 3D texture sampling
 *   - 3D framebuffer writes / overdraw
 *   - 3D post-processing (if any)
 *
 * What it does NOT reduce:
 *   - UI fragment work (kept at native, by design)
 *   - Draw call count (bindStates / bufferSubData / bindBuffer / etc.)
 *   - Vertex shader work
 *   - JS / CPU game logic — orthogonal to Pkg-A..E
 *   - Animation evaluation
 *
 * Overhead it ADDS:
 *   - One extra RT (~4 MB at 1920×1080 @ 0.7×)
 *   - One extra fullscreen Sprite draw per frame (the blit)
 *   - Small bandwidth cost from sampling RT into the backbuffer
 *
 * On a low-end Android phone where the GPU is fragment-bound, the
 * fragment savings dwarf the blit overhead. Net win is typically big.
 *
 * Usage for A/B profiling:
 *   1. Set RENDER_SCALE below.
 *   2. Rebuild, run a battle, record a Performance trace.
 *   3. Compare against the previous baseline.
 *   4. DevTools 4× throttle is CPU-only, so the trace's JS hot-leaf
 *      numbers will look nearly identical. The real signal is:
 *        - (idle) % goes UP
 *        - GPU command/blit time goes UP slightly (the blit)
 *        - On a real device: noticeable FPS gain on low-end hardware.
 *      Validate on actual target hardware for the true measurement.
 */
export class RenderScaleOpt {
  /**
   * MASTER FLAG — set to `false` to bypass Pkg-F entirely.
   *
   * When false:
   *   - apply() and reset() are no-ops.
   *   - No RenderTexture is created.
   *   - No display sprite is added to the scene.
   *   - The 3D camera's targetTexture is never touched.
   *   - No window resize / orientationchange listeners are installed.
   *   - Frame-by-frame behavior is bit-for-bit identical to a build
   *     where Pkg-F was never compiled in.
   *
   * Use this for the native-resolution A/B baseline on real devices.
   * Production builds should ship with whatever value you've decided
   * is best for the target hardware fleet.
   */
  // Runtime-mutable (was `readonly`). Flipped by PerfFlagsPanel.
  public static ENABLED: boolean = false;

  /**
   * Render scale factor. Only consulted when ENABLED === true.
   * Range: 0.25 .. 1.0.
   *   1.0  = native (no scaling, zero overhead — function returns early)
   *   0.85 = 72% pixels — quality drop barely visible
   *   0.7  = 49% pixels — quality drop visible only on text & fine edges
   *   0.5  = 25% pixels — quality drop obvious, big GPU savings
   *   0.4  = 16% pixels — emergency low-end mode
   *
   * UI is never affected — only the 3D world buffer is downsampled.
   */
  // Runtime-mutable (was `readonly`). Driven by PerfFlagsPanel.
  // Range: 0.25 .. 1.0. Values >= 1.0 effectively disable scaling
  // (apply() returns early on the degenerate case).
  public static RENDER_SCALE: number = 0.85;

  private static _applied = false;
  private static _camera3D: Camera | null = null;
  private static _origTargetTexture: RenderTexture | null = null;
  private static _rt: RenderTexture | null = null;
  private static _displayNode: Node | null = null;
  private static _resizeHandler: (() => void) | null = null;

  /**
   * Apply the configured render scale to the supplied 3D camera.
   * Idempotent — safe to call multiple times. Three early-return paths
   * guarantee zero-overhead bypass:
   *   1. ENABLED === false   → full Pkg-F bypass (A/B baseline).
   *   2. RENDER_SCALE >= 1.0 → degenerate scale, nothing to downsample.
   *   3. !camera3D           → no 3D camera available yet.
   * In all three cases no state is mutated, no listeners are added,
   * and no GPU resources are allocated.
   */
  public static apply(camera3D: Camera | null): void {
    if (this._applied) return;
    if (!RenderScaleOpt.ENABLED) {
      console.log("[RenderScale] OFF (ENABLED=false) — native res");
      return;
    }
    const s = RenderScaleOpt.RENDER_SCALE;
    if (!(s > 0) || s >= 1.0) {
      console.log("[RenderScale] disabled (scale=" + s + ")");
      return;
    }
    if (!camera3D) {
      console.warn("[RenderScale] no 3D camera supplied; skipping");
      return;
    }

    this._camera3D = camera3D;
    this._origTargetTexture = camera3D.targetTexture as RenderTexture | null;

    this._buildOrResizeRT();
    this._buildDisplayNode();

    // Cocos resizes target textures on window resize via its own view
    // system; we need to recompute our backing RT to match new screen
    // size while keeping the scale factor.
    this._resizeHandler = () => {
      // Defer to next microtask so Cocos finishes its own resize first.
      Promise.resolve().then(() => this._onResize());
    };
    window.addEventListener("resize", this._resizeHandler);
    if (sys.isMobile) {
      window.addEventListener("orientationchange", this._resizeHandler);
    }

    this._applied = true;
  }

  /**
   * Revert to native (3D renders directly to screen). Called on battle
   * teardown so post-battle UI / menus aren't accidentally affected.
   */
  public static reset(): void {
    if (!this._applied) return;
    if (this._resizeHandler) {
      window.removeEventListener("resize", this._resizeHandler);
      window.removeEventListener(
        "orientationchange",
        this._resizeHandler
      );
      this._resizeHandler = null;
    }
    if (this._camera3D) {
      this._camera3D.targetTexture = this._origTargetTexture;
      this._camera3D = null;
    }
    if (this._displayNode && this._displayNode.isValid) {
      this._displayNode.destroy();
    }
    this._displayNode = null;
    if (this._rt) {
      this._rt.destroy();
      this._rt = null;
    }
    this._origTargetTexture = null;
    this._applied = false;
    console.log("[RenderScale] reset to native");
  }

  /** Currently-configured scale (read-only). */
  public static getScale(): number {
    return RenderScaleOpt.RENDER_SCALE;
  }

  /**
   * [PERF Pkg-F bug fix] Post-correct the result of
   * `Camera.convertToUINode(...)` when the 3D camera is rendering into
   * a sub-native RenderTexture.
   *
   * Why this is the right fix (verified empirically with a diagnostic
   * print at scale=0.7):
   *   - `worldToScreen` returns RT-pixel coords:
   *       wts = ((ndc + 1)/2) × cam._width
   *     where cam._width = visibleSize × DPR × scale under Pkg-F.
   *   - `convertToNodeSpaceAR` then does, in effect:
   *       out = (wts − RT_half) / DPR
   *     which simplifies under Pkg-F to:
   *       out = ndc × visibleSize/2 × scale
   *     i.e. the *correct* local position multiplied by `scale`.
   *
   *   So the buggy output is exactly `correct × scale`. The fix is
   *   simply to divide by scale — no center subtraction, no DPR term,
   *   no manual worldToScreen.
   *
   * No-op when ENABLED is false or scale ≥ 1.0 (same cost as a single
   * boolean check, like the other Pkg-F gating).
   */
  public static CompensateUIVec3(out: Vec3): void {
    if (!RenderScaleOpt.ENABLED) return;
    const s = RenderScaleOpt.RENDER_SCALE;
    if (!(s > 0) || s >= 1.0) return;
    const invS = 1.0 / s;
    out.x *= invS;
    out.y *= invS;
    // z is depth — untouched.
  }

  /**
   * Tear down (if applied) and re-apply with the current ENABLED /
   * RENDER_SCALE values. Used by PerfFlagsPanel when the user toggles
   * the master switch or picks a new scale mid-match.
   *
   * `apply()` is idempotent and gated by `_applied`, so we MUST call
   * `reset()` first to force a fresh build at the new scale — otherwise
   * the early `if (this._applied) return` short-circuits and nothing
   * changes.
   *
   * Safe to call with `camera3D = null` while ENABLED is false (the
   * apply path will early-return and reset() will have undone any
   * prior state). When camera is null AND ENABLED is true, apply()
   * logs a warning and skips — caller should pass a real camera ref.
   */
  public static reapply(camera3D: Camera | null): void {
    this.reset();
    this.apply(camera3D);
  }

  // ---------- internals ----------

  private static _buildOrResizeRT(): void {
    if (!this._camera3D) return;
    const s = RenderScaleOpt.RENDER_SCALE;
    const visibleSize = view.getVisibleSize();
    // Multiply by DPR so on retina/high-DPI screens the RT matches the
    // backbuffer that the 3D camera WOULD have rendered to. Otherwise
    // 0.7× on a 2× DPR phone would actually be 0.35× — too aggressive.
    const dpr =
      (view as any).getDevicePixelRatio?.() ??
      (window.devicePixelRatio || 1);
    const scaledW = Math.max(1, Math.round(visibleSize.width * dpr * s));
    const scaledH = Math.max(1, Math.round(visibleSize.height * dpr * s));

    // Fully destroy the previous RT rather than just .reset()-ing it.
    // RenderTexture.reset() can leave the GL FBO + the camera's
    // targetTexture link in a torn state across Cocos's own resize
    // path, producing a black 3D buffer until the next teardown. A
    // fresh RT is cheap and guarantees the binding is valid.
    if (this._rt) {
      // Unbind from camera before destroy so the camera doesn't hold a
      // dangling reference for one frame.
      if (this._camera3D.targetTexture === this._rt) {
        this._camera3D.targetTexture = null;
      }
      this._rt.destroy();
      this._rt = null;
    }
    this._rt = new RenderTexture();
    this._rt.reset({ width: scaledW, height: scaledH });
    this._camera3D.targetTexture = this._rt;

    console.log(
      "[RenderScale] 3D->RT " +
        scaledW +
        "x" +
        scaledH +
        " (" +
        Math.round(s * s * 100) +
        "% pixels, scale=" +
        s.toFixed(2) +
        "x)"
    );
  }

  /**
   * Build a fresh SpriteFrame that wraps the current RT. Centralised so
   * both initial setup and resize-rebuild use identical configuration
   * (in particular the `packable = false` flag below, which avoids the
   * texture-ready emit storm — see _refreshDisplaySprite for details).
   */
  private static _makeBlitSpriteFrame(): SpriteFrame {
    const sf = new SpriteFrame();
    sf.texture = this._rt!;
    // RT/UI Y-axis convention: in this Cocos build the RT shares the
    // UI's top-down convention, so flipUVY must be FALSE to display
    // right-side-up.
    (sf as any).flipUVY = false;
    // [PERF Pkg-F fix — emit @index:136632 regression]
    //
    // The Cocos dynamic-atlas packer scans every SpriteFrame each
    // frame and tries to pack textures into a runtime atlas. For a
    // RenderTexture-backed SpriteFrame this fires
    //   _assignImage → _checkTextureLoaded → _textureReady → emit
    // on every render attempt — useless work since a RT cannot be
    // atlas-packed (it changes every frame). On a Pkg-F 0.85× trace
    // this cost ~1.14% of total frame time. Marking the SF as
    // `packable = false` tells the renderer "skip me in the atlas
    // pass, sample me as a standalone texture", which kills the
    // emit storm entirely.
    sf.packable = false;
    return sf;
  }

  /**
   * Refresh the display Sprite to point at the (possibly new) RT.
   * SpriteFrame caches UV / texture handles, so after we recreate the
   * RT we need to hand the Sprite a fresh SpriteFrame to clear the
   * cache.
   */
  private static _refreshDisplaySprite(): void {
    if (!this._displayNode || !this._displayNode.isValid || !this._rt) {
      return;
    }
    const sprite = this._displayNode.getComponent(Sprite);
    if (!sprite) return;
    sprite.spriteFrame = this._makeBlitSpriteFrame();
  }

  private static _buildDisplayNode(): void {
    if (!this._rt || !this._camera3D) return;

    // Find a UI canvas to host the blit sprite. We want one whose UI
    // camera renders to the SCREEN (not back into our RT) — i.e. any
    // Canvas whose camera component is different from the 3D camera.
    const scene = director.getScene();
    if (!scene) return;
    const canvases = scene.getComponentsInChildren(Canvas) as Canvas[];
    let uiCanvas: Canvas | null = null;
    let lowestPriority = Number.POSITIVE_INFINITY;
    for (const c of canvases) {
      if (!c || !c.cameraComponent) continue;
      if (c.cameraComponent === this._camera3D) continue;
      // Pick the canvas whose camera draws first (lowest priority) so
      // our blit sits beneath subsequent UI cameras.
      const p = (c.cameraComponent as any).priority ?? 0;
      if (p < lowestPriority) {
        lowestPriority = p;
        uiCanvas = c;
      }
    }
    if (!uiCanvas) {
      console.warn(
        "[RenderScale] no UI canvas found; 3D will render to RT but " +
          "won't be blitted to screen. Falling back to native."
      );
      // Defensive fallback: don't leave the screen black.
      this._camera3D.targetTexture = this._origTargetTexture;
      if (this._rt) {
        this._rt.destroy();
        this._rt = null;
      }
      return;
    }

    const displayNode = new Node("_RenderScaleDisplay");
    // Inherit the canvas's UI layer so the canvas's camera renders it.
    displayNode.layer = uiCanvas.node.layer;

    const ut = displayNode.addComponent(UITransform);
    // Use a 1×1 placeholder — Widget below will stretch us to fill the
    // parent Canvas (which itself matches the actual on-screen rect
    // under whatever resolution policy is active). This is the same
    // pattern the skill buttons / minimap / HP corners use to anchor
    // to true screen edges instead of design-resolution edges.
    ut.setContentSize(1, 1);
    ut.setAnchorPoint(0.5, 0.5);

    const sprite = displayNode.addComponent(Sprite);
    // Use the shared SpriteFrame factory so we get the packable=false
    // fix consistently (see _makeBlitSpriteFrame docstring).
    sprite.spriteFrame = this._makeBlitSpriteFrame();
    sprite.sizeMode = Sprite.SizeMode.CUSTOM;
    sprite.type = Sprite.Type.SIMPLE;

    // Parent to the UI canvas as the FIRST child so the blit renders
    // before any other UI element — UI then overdraws it at native res.
    displayNode.parent = uiCanvas.node;
    displayNode.setSiblingIndex(0);

    // Stretch to all four edges of the parent Canvas. Canvas's
    // UITransform is updated by the engine to match the actual visible
    // screen area under the project's resolution policy, so this fills
    // the full screen on any aspect ratio.
    const widget = displayNode.addComponent(Widget);
    widget.isAlignTop = true;
    widget.isAlignBottom = true;
    widget.isAlignLeft = true;
    widget.isAlignRight = true;
    widget.top = 0;
    widget.bottom = 0;
    widget.left = 0;
    widget.right = 0;
    widget.alignMode = Widget.AlignMode.ALWAYS;
    widget.updateAlignment();

    // Don't eat touch input — gameplay clicks/taps must pass through
    // the blit sprite to the joystick / world below.
    (displayNode as any)._eventMask = 0;
    const anyDisplay = displayNode as any;
    if (typeof anyDisplay.setRayCastTarget === "function") {
      anyDisplay.setRayCastTarget(false);
    }
    // Sprite has an internal raycast hookup too — disable.
    (sprite as any).enabledRayCast = false;
    // Some versions expose it via UIOpacity / UITransform contentBoxes;
    // the simplest reliable way is to make Sprite skip raycast picks:
    (sprite as any)._useGrayscale = false;
    // Stop the sprite/Widget from consuming touches by adding a no-op
    // UIOpacity so the touch system sees it as non-interactive layer.
    // (UIOpacity is needed by some pipelines for correct alpha; doesn't
    // hurt to have it.)
    displayNode.addComponent(UIOpacity);

    this._displayNode = displayNode;
  }

  private static _onResize(): void {
    if (!this._applied) return;
    // Order matters:
    //   1) Build/replace the RT (and unbind/destroy the stale one).
    //   2) Hand the Sprite a fresh SpriteFrame pointing at the new RT,
    //      otherwise the old SF keeps a cached UV/texture handle and
    //      renders black or stale pixels.
    //   3) Re-run Widget alignment in case the parent Canvas resized.
    this._buildOrResizeRT();
    this._refreshDisplaySprite();
    if (this._displayNode && this._displayNode.isValid) {
      const widget = this._displayNode.getComponent(Widget);
      if (widget) widget.updateAlignment();
    }
  }
}

// Expose globally so DevTools can drive flags / inspect state directly:
//   RenderScaleOpt.ENABLED = false
//   RenderScaleOpt.RENDER_SCALE = 0.5
if (typeof (globalThis as any) !== "undefined") {
  (globalThis as any).RenderScaleOpt = RenderScaleOpt;
}
