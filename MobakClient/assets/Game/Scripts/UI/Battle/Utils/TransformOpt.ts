import { Node, Vec3 } from "cc";

/**
 * [PERF Pkg-B] Transform-set memoization helpers.
 *
 * Profile data showed `invalidateChildren` consuming ~7% of total frame
 * time, driven by `setPosition` / `setWorldPosition` / `setScale` calls
 * that re-wrote the same value the node already had. Each such call
 * propagates a dirty flag up the parent chain (used by the render
 * walker), so even a no-op write still costs scene-graph traversal time.
 *
 * These helpers check the existing value first and skip the set when
 * the new value is within an epsilon. Threshold defaults to 0.001
 * render units (= 1 logic unit) which is well below render perceptibility.
 *
 * Determinism: these are render-side helpers — they gate write traffic
 * to the scene-graph transform, nothing else. Game logic state (logic
 * positions, RNG seed, lockstep frame ids) is untouched. Two clients
 * may dispatch the setter on slightly different frames depending on
 * render-vs-logic jitter, but the values they would have written are
 * identical because they're computed from deterministic logic state.
 */

const POS_EPS = 0.001;        // 0.001 render units = 1 logic unit
const SCALE_EPS = 0.0005;     // visually imperceptible

/** Set node local position only if it actually changes by > eps. */
export function setPositionIfChanged(node: Node, x: number, y: number, z: number): boolean {
    const cur = node.position;
    if (Math.abs(cur.x - x) < POS_EPS && Math.abs(cur.y - y) < POS_EPS && Math.abs(cur.z - z) < POS_EPS) return false;
    node.setPosition(x, y, z);
    return true;
}

/** Same, taking a Vec3 (saves a few destructures at call sites that already hold one). */
export function setPositionVec3IfChanged(node: Node, v: Vec3): boolean {
    const cur = node.position;
    if (Math.abs(cur.x - v.x) < POS_EPS && Math.abs(cur.y - v.y) < POS_EPS && Math.abs(cur.z - v.z) < POS_EPS) return false;
    node.setPosition(v);
    return true;
}

/** Set node world position only if it actually changes by > eps. */
export function setWorldPositionIfChanged(node: Node, x: number, y: number, z: number): boolean {
    const cur = node.worldPosition;
    if (Math.abs(cur.x - x) < POS_EPS && Math.abs(cur.y - y) < POS_EPS && Math.abs(cur.z - z) < POS_EPS) return false;
    node.setWorldPosition(x, y, z);
    return true;
}

/** Same, taking a Vec3. */
export function setWorldPositionVec3IfChanged(node: Node, v: Vec3): boolean {
    const cur = node.worldPosition;
    if (Math.abs(cur.x - v.x) < POS_EPS && Math.abs(cur.y - v.y) < POS_EPS && Math.abs(cur.z - v.z) < POS_EPS) return false;
    node.setWorldPosition(v);
    return true;
}

/** Set uniform scale (sx == sy == sz) only if it actually changes by > eps. */
export function setUniformScaleIfChanged(node: Node, s: number): boolean {
    const cur = node.scale;
    if (Math.abs(cur.x - s) < SCALE_EPS && Math.abs(cur.y - s) < SCALE_EPS && Math.abs(cur.z - s) < SCALE_EPS) return false;
    node.setScale(s, s, s);
    return true;
}
