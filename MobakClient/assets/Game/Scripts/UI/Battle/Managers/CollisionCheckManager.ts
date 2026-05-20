import proto from "../../../../Proto/proto.js";
import { CreatureManager } from "./CreatureManager";
import { Creature } from "../Enities/Creature";
import { ShapeType } from "../enums/ShapeType";
import { MathUtil } from "../../../Utils/MathUtil";
import { LogicRenderConvert } from "../Utils/LogicRenderConvert";
import { TeamType2 } from "../enums/TeamType2";
import { BattleManager } from "./BattleManager";
import { Node, Vec3, Vec2 } from "cc";
import { DataManager } from "../../../Managers/DataManager";
import { BattleGlobal } from "../Utils/BattleGlobal";
import { TerrainYDiffCube } from "../Enities/TerrainYDiffCube";
import { Constant } from "../../../../../Scripts/Utils/Constant";

/**
 * 碰撞管理器
 */

// [PERF] Cached geometry for one rect-obstacle node. All values are in
// logic units (post-RenderToLogic_Value) so MTV calls don't re-convert.
interface RectGeo {
    node: Node;
    logicX: number;
    logicY: number;
    logicZ: number;
    eulerY: number;      // raw scene-graph euler.y in degrees (theta = 360 - eulerY for MTV)
    width: number;       // logic units = RenderToLogic(scale.x)
    length: number;      // logic units = RenderToLogic(scale.z)
    aabbMinX: number;    // axis-aligned bounding box of the rotated rect, logic units
    aabbMinZ: number;
    aabbMaxX: number;
    aabbMaxZ: number;
    isFlashPassable: boolean;
}

export class CollisionCheckManager{
    public static Instance: CollisionCheckManager = new CollisionCheckManager();
    public creatureList:Array<Creature>=[];  //碰撞生物集合

     /**
     * 清理
     */
    public Clear() {
      this.creatureList=[];
      this.sharedCornersCache = null;
      // [PERF] Drop the rect-geo cache too — match changeover may load a
      // different RectObstaclesNode parent and the cache is keyed on its
      // identity. Cheap to rebuild lazily on first use.
      this._rectCache = null;
      this._rectCacheByNode = null;
      this._rectCacheParent = null;
      this._rectCacheChildrenLen = -1;
      // [PERF Pkg-D] Drop the terrain cache too.
      this._terrainCache = null;
      this._terrainCacheByNode = null;
      this._terrainCacheParent = null;
      this._terrainCacheChildrenLen = -1;
    }


    private rectObstaclesRenderPosition: Vec3 = new Vec3();  //矩形障碍物渲染位置
    private rectObstaclesLogicPosition: Vec3 = new Vec3();  //矩形障碍物逻辑位置
    private rectObstaclesLogicRotation: Vec3 = new Vec3();  //矩形障碍物逻辑旋转

    // 共享角点缓存（不同矩形障碍物之间重合的世界角点，逻辑坐标）。
    // 在共享角点上，按各矩形 MTV 推会互相打架导致玩家卡住，
    // 因此在迭代前先做一次径向脱离；并且径向命中时，必须跳过形成该共享角的两个矩形的逐矩形 MTV，
    // 否则 MTV 会把玩家推回角点附近的边带内，造成抖动卡死。
    private sharedCornersCache: Array<{x:number, z:number, rectA:number, rectB:number}> = null;
    private static readonly SHARED_CORNER_TOL_LOGIC: number = 100; // 逻辑单位 = 0.1 渲染单位
    private _sharedTempRender: Vec3 = new Vec3();
    private _sharedTempLogic: Vec3 = new Vec3();
    private _sharedTempEuler: Vec3 = new Vec3();
    private _skipRectIndicesA: number = -1;
    private _skipRectIndicesB: number = -1;
    // 干跑(dry-run) MTV 用临时向量，避免覆盖 creature._amend；
    // 注意 MathUtil.CollideCircleAndRectRotateRevise 会原地把 _c1 旋转到矩形局部系，
    // 因此圆心也必须用拷贝，不能直接传 creature.CollisionTempVec3。
    private _dryRunAmendA: Vec3 = new Vec3();
    private _dryRunAmendB: Vec3 = new Vec3();
    private _dryRunRectRender: Vec3 = new Vec3();
    private _dryRunRectLogic: Vec3 = new Vec3();
    private _dryRunRectEuler: Vec3 = new Vec3();
    private _dryRunCirclePos: Vec3 = new Vec3();

    // 两遍法所需的命中池（Pass A 收集所有命中，Pass B 选择单一 MTV）。
    // 预分配，避免每帧 GC。
    private _hitMtvPool: Vec3[] = [];
    private _hitRectNodes: Array<Node | null> = [];
    private _hitRectIndices: number[] = [];
    private _testPosVec3: Vec3 = new Vec3();
    private _testAmendVec3: Vec3 = new Vec3();
    private _ensureHitCapacity(n: number): void {
        while (this._hitMtvPool.length < n) this._hitMtvPool.push(new Vec3());
        while (this._hitRectNodes.length < n) this._hitRectNodes.push(null);
        while (this._hitRectIndices.length < n) this._hitRectIndices.push(-1);
    }

    // ====================================================================
    // [PERF] Static rect-obstacle geometry cache.
    // --------------------------------------------------------------------
    // Rect-obstacle nodes are authored at map-build time and never move
    // during a match — the same invariant that lets computeSharedCorners
    // cache its work below. For every (creature × rect) pair the legacy
    // code walked the scene-graph hierarchy three times per rect:
    //   rectNode.getWorldPosition(...)
    //   rectNode.getRotation().getEulerAngles(...)
    //   rectNode.scale.x / scale.z       (separately converted)
    // and these dominated the cost of dryRunRectMtv. We snapshot all of
    // them once into RectGeo entries indexed parallel to children[], plus
    // a Map<Node, RectGeo> for O(1) lookup from a Node ref, plus a
    // precomputed axis-aligned bounding box for cheap broad-phase reject.
    //
    // Determinism: every cached scalar is produced by the same calls the
    // legacy path used. The AABB uses the integer rockerSpeeds[] table
    // (same convention as computeSharedCorners) and Math.round, so the
    // four corner positions are bit-identical across platforms.
    // ====================================================================
    private _rectCache: Array<RectGeo> = null;
    private _rectCacheByNode: Map<Node, RectGeo> = null;
    private _rectCacheParent: Node = null;
    private _rectCacheChildrenLen: number = -1;
    // [PERF Pkg-D] Parallel cache for TerrainYDiffNode children. Same shape
    // and freshness contract as the rect cache; `isFlashPassable` is always
    // false for terrain (the field is just unused). Without this cache, the
    // 1.7 % "CreatureTerrainYDiffObstacleCollisionCheck" + ~1 % "toEuler /
    // getEulerAngles" hotspots in the trace were re-walking the scene
    // graph for every (creature × terrain-cube) pair every frame.
    private _terrainCache: Array<RectGeo> = null;
    private _terrainCacheByNode: Map<Node, RectGeo> = null;
    private _terrainCacheParent: Node = null;
    private _terrainCacheChildrenLen: number = -1;
    // Temp vectors reused by the cache builder (kept separate from the
    // dry-run / shared-corner temps so a rebuild during a check can't
    // clobber a live computation).
    private _cacheBuildTmpRender: Vec3 = new Vec3();
    private _cacheBuildTmpLogic: Vec3 = new Vec3();
    private _cacheBuildTmpEuler: Vec3 = new Vec3();

    /**
     * Build (or refresh) the rect-obstacle cache. Cheap freshness check:
     * if RectObstaclesNode identity and children count still match what
     * we cached, reuse — no scene-graph traversal at all.
     *
     * Returns the cache array, or null if RectObstaclesNode is not yet
     * available (very early init).
     */
    private _ensureRectCacheBuilt(): Array<RectGeo> | null {
        let parent = BattleManager.Instance.RectObstaclesNode;
        if (!parent) return null;
        let arr = parent.children;
        if (this._rectCache
            && this._rectCacheParent === parent
            && this._rectCacheChildrenLen === arr.length) {
            return this._rectCache;
        }
        this._rectCache = [];
        this._rectCacheByNode = new Map();
        this._rectCacheParent = parent;
        this._rectCacheChildrenLen = arr.length;
        for (let i = 0; i < arr.length; i++) {
            let r = arr[i];
            r.getWorldPosition(this._cacheBuildTmpRender);
            LogicRenderConvert.RenderToLogic_TwoVec3(this._cacheBuildTmpLogic, this._cacheBuildTmpRender);
            r.getRotation().getEulerAngles(this._cacheBuildTmpEuler);
            let w = LogicRenderConvert.RenderToLogic_Value(r.scale.x);
            let h = LogicRenderConvert.RenderToLogic_Value(r.scale.z);
            let cx = this._cacheBuildTmpLogic.x;
            let cy = this._cacheBuildTmpLogic.y;
            let cz = this._cacheBuildTmpLogic.z;
            let eulerY = this._cacheBuildTmpEuler.y;

            // Compute axis-aligned bounding box of the *rotated* rect using
            // the same integer rotation convention as computeSharedCorners,
            // so bit-identical across platforms.
            let theta = Math.round(360 - eulerY);
            theta = ((theta % 360) + 360) % 360;
            let v = DataManager.Instance.rockerSpeeds[theta];
            let aMinX: number, aMinZ: number, aMaxX: number, aMaxZ: number;
            if (v) {
                let sinX100 = v.x;
                let cosX100 = v.y;
                let halfW = w / 2;
                let halfH = h / 2;
                aMinX = Number.POSITIVE_INFINITY; aMinZ = Number.POSITIVE_INFINITY;
                aMaxX = Number.NEGATIVE_INFINITY; aMaxZ = Number.NEGATIVE_INFINITY;
                for (let sx = -1; sx <= 1; sx += 2) {
                    for (let sz = -1; sz <= 1; sz += 2) {
                        let lx = sx * halfW;
                        let lz = sz * halfH;
                        let wx = Math.round(cx + (lx * cosX100 - lz * sinX100) / 100);
                        let wz = Math.round(cz + (lx * sinX100 + lz * cosX100) / 100);
                        if (wx < aMinX) aMinX = wx;
                        if (wx > aMaxX) aMaxX = wx;
                        if (wz < aMinZ) aMinZ = wz;
                        if (wz > aMaxZ) aMaxZ = wz;
                    }
                }
            } else {
                // rockerSpeeds miss (unexpected): fall back to a generous
                // axis-aligned bound (worst-case the rect rotated 45°).
                // Slightly over-includes but never misses a true overlap.
                let half = Math.max(w, h);
                aMinX = cx - half; aMaxX = cx + half;
                aMinZ = cz - half; aMaxZ = cz + half;
            }

            let geo: RectGeo = {
                node: r,
                logicX: cx, logicY: cy, logicZ: cz,
                eulerY: eulerY,
                width: w, length: h,
                aabbMinX: aMinX, aabbMinZ: aMinZ,
                aabbMaxX: aMaxX, aabbMaxZ: aMaxZ,
                isFlashPassable: r.name.lastIndexOf(BattleGlobal.flashObstacleSuffix) !== -1,
            };
            this._rectCache.push(geo);
            this._rectCacheByNode.set(r, geo);
        }
        console.log('[CC-cache] built rect-geo cache size=' + this._rectCache.length);
        return this._rectCache;
    }

    /**
     * [PERF Pkg-D] Twin of _ensureRectCacheBuilt but for the TerrainYDiffNode
     * tree. Identical logic, separate cache (the two node trees have
     * disjoint identities and may have very different sizes).
     */
    private _ensureTerrainCacheBuilt(): Array<RectGeo> | null {
        let parent = BattleManager.Instance.TerrainYDiffNode;
        if (!parent) return null;
        let arr = parent.children;
        if (this._terrainCache
            && this._terrainCacheParent === parent
            && this._terrainCacheChildrenLen === arr.length) {
            return this._terrainCache;
        }
        this._terrainCache = [];
        this._terrainCacheByNode = new Map();
        this._terrainCacheParent = parent;
        this._terrainCacheChildrenLen = arr.length;
        for (let i = 0; i < arr.length; i++) {
            let r = arr[i];
            r.getWorldPosition(this._cacheBuildTmpRender);
            LogicRenderConvert.RenderToLogic_TwoVec3(this._cacheBuildTmpLogic, this._cacheBuildTmpRender);
            r.getRotation().getEulerAngles(this._cacheBuildTmpEuler);
            let w = LogicRenderConvert.RenderToLogic_Value(r.scale.x);
            let h = LogicRenderConvert.RenderToLogic_Value(r.scale.z);
            let cx = this._cacheBuildTmpLogic.x;
            let cy = this._cacheBuildTmpLogic.y;
            let cz = this._cacheBuildTmpLogic.z;
            let eulerY = this._cacheBuildTmpEuler.y;

            // Rotated-rect AABB via integer rockerSpeeds[] (deterministic).
            let theta = Math.round(360 - eulerY);
            theta = ((theta % 360) + 360) % 360;
            let v = DataManager.Instance.rockerSpeeds[theta];
            let aMinX: number, aMinZ: number, aMaxX: number, aMaxZ: number;
            if (v) {
                let sinX100 = v.x;
                let cosX100 = v.y;
                let halfW = w / 2;
                let halfH = h / 2;
                aMinX = Number.POSITIVE_INFINITY; aMinZ = Number.POSITIVE_INFINITY;
                aMaxX = Number.NEGATIVE_INFINITY; aMaxZ = Number.NEGATIVE_INFINITY;
                for (let sx = -1; sx <= 1; sx += 2) {
                    for (let sz = -1; sz <= 1; sz += 2) {
                        let lx = sx * halfW;
                        let lz = sz * halfH;
                        let wx = Math.round(cx + (lx * cosX100 - lz * sinX100) / 100);
                        let wz = Math.round(cz + (lx * sinX100 + lz * cosX100) / 100);
                        if (wx < aMinX) aMinX = wx;
                        if (wx > aMaxX) aMaxX = wx;
                        if (wz < aMinZ) aMinZ = wz;
                        if (wz > aMaxZ) aMaxZ = wz;
                    }
                }
            } else {
                let half = Math.max(w, h);
                aMinX = cx - half; aMaxX = cx + half;
                aMinZ = cz - half; aMaxZ = cz + half;
            }

            let geo: RectGeo = {
                node: r,
                logicX: cx, logicY: cy, logicZ: cz,
                eulerY: eulerY,
                width: w, length: h,
                aabbMinX: aMinX, aabbMinZ: aMinZ,
                aabbMaxX: aMaxX, aabbMaxZ: aMaxZ,
                isFlashPassable: false,
            };
            this._terrainCache.push(geo);
            this._terrainCacheByNode.set(r, geo);
        }
        console.log('[CC-cache] built terrain-geo cache size=' + this._terrainCache.length);
        return this._terrainCache;
    }

    /**
     * Broad-phase reject: true if circle's AABB may overlap rect's AABB.
     * Four integer comparisons, no allocation. ~95% of the rects in a
     * typical map fail this and skip the rotation-aware MTV math entirely.
     */
    private _aabbOverlapsCircle(geo: RectGeo, cx: number, cz: number, r: number): boolean {
        if (cx + r < geo.aabbMinX) return false;
        if (cx - r > geo.aabbMaxX) return false;
        if (cz + r < geo.aabbMinZ) return false;
        if (cz - r > geo.aabbMaxZ) return false;
        return true;
    }

    
    public TerrainYDiffCollisionCheck(creature:Creature, isPrediction=false, isUpdateRendering = true, isReadRenderValue = false){
        // [PERF Pkg-D] Skip-on-no-move. Terrain cubes are static, so if the
        // creature hasn't moved this frame (and we're on the normal logic
        // path, not the render-interpolation path) the previous frame's
        // Y-correction is still valid — no need to re-walk the terrain
        // node tree. Bails out before we even touch the cache.
        if (!isReadRenderValue && creature.lastLogicPosition
            && creature.logicPosition.x === creature.lastLogicPosition.x
            && creature.logicPosition.z === creature.lastLogicPosition.z) {
            return;
        }

        let myLogicRotation = isReadRenderValue ? creature.RenderRotation : creature.logicRotation;

        //和矩形障碍物进行碰撞检测
        // [PERF Pkg-D] Build the terrain cache once (single identity + length
        // compare on subsequent frames).
        this._ensureTerrainCacheBuilt();
        let terrainYDiffNodeArr = BattleManager.Instance.TerrainYDiffNode?.children;
        if(terrainYDiffNodeArr) {
            for (let i = 0; i < terrainYDiffNodeArr.length; i++) {
                let rectObstaclesNode = terrainYDiffNodeArr[i];
                let creatureLogicPosition = isReadRenderValue ? creature.CollisionTempVec3_2 : creature.CollisionTempVec3;
                this.CreatureTerrainYDiffObstacleCollisionCheck(creature, creatureLogicPosition, rectObstaclesNode, myLogicRotation, isPrediction, isUpdateRendering);
            }
        }

    }
    /**
     * 碰撞检测
     * @param creature 
     */
    public CollisionCheck(creature:Creature, isPrediction=false, isUpdateRendering = true, isReadRenderValue = false){
        let myLogicRotation = isReadRenderValue ? creature.RenderRotation : creature.logicRotation;
        //和其它生物进行碰撞检测
        // [PERF DIAG] When BattleGlobal.colliderIsOnForMinions is false,
        // also skip iterations where the OTHER creature is a minion.
        // Two reasons:
        //   1. Minions skip their own MoveHandle collision pass, so
        //      they're already non-blocking on their own behalf —
        //      keeping them in the iteration here only buys us heroes
        //      pushing against minion bodies (asymmetric, looks weird).
        //   2. With 50+ minions on a map, this is the dominant cost
        //      of every hero's CollisionCheck call. Skipping them
        //      collapses the list to towers + heroes + crystals only.
        // See BattleGlobal.colliderIsOnForMinions for the desync caveat.
        const skipMinions = !BattleGlobal.colliderIsOnForMinions;
        for(let creature2 of this.creatureList){
            if (skipMinions
                && creature2.characterDefine.Class == Constant.CharacterClass.Soldier) {
                continue;
            }
            if ((!creature.characterDefine.IsCollision && !creature2.characterDefine.IsCollision)
                //|| (creature.characterDefine.IsCollision && (creature.isTuiKaiing || creature.IsDisplacementing)) || (creature2.characterDefine.IsCollision && (creature2.isTuiKaiing || creature2.IsDisplacementing))
               || creature.IsDeath || creature2.IsDeath || creature.entityId == creature2.entityId){  //死亡或自己
                continue;
            }
            // if(creature.IsDisplacementing){
            //     console.log('位移测试碰撞检测执行=======')
            // }
            let myLogicPosition = isReadRenderValue ? creature.CollisionTempVec3_2 : creature.CollisionTempVec3; //我方位置坐标
            let enemyLogicPosition = creature2.CollisionTempVec3; //敌方位置坐标
            //碰撞检测开始
            let isCollision:boolean=false;  //是否碰撞
            let isReviseMyFlag:boolean=true; //是否修正自己
            // [PERF] Cached shape booleans + cached logic-unit geometry —
            // replaces .toString() == ShapeType[...] string compares and
            // per-iteration RenderToLogic_Value(...) conversions.
            if(creature._isShapeCircle && creature2._isShapeCircle){  //都为圆形
                isCollision=MathUtil.CollideCircleAndCircleRevise(myLogicPosition, enemyLogicPosition, creature._radiusLogic, creature2._radiusLogic, creature._amend);
            }else if(creature._isShapeCircle && creature2._isShapeRect){  //自己为圆形、敌方为矩形
                isCollision=MathUtil.CollideCircleAndRectRotateRevise(myLogicPosition, creature._radiusLogic, enemyLogicPosition, creature2._widthLogic, creature2._lengthLogic, creature._amend, 360-creature2.logicRotation.y);
            }else if(creature._isShapeRect && creature2._isShapeCircle){  //自己为矩形、敌方为圆形
                isCollision=MathUtil.CollideCircleAndRectRotateRevise(enemyLogicPosition, creature2._radiusLogic, myLogicPosition, creature._widthLogic, creature._lengthLogic, isReviseMyFlag ? creature._amend : creature2._amend, 360-myLogicRotation.y);
                // if(creature.teamType2==TeamType2.Blue){
                //     console.log('镖车角度='+(creature.logicRotation.y))
                // }
                // if(creature.teamType2==TeamType2.Blue){
                //     if(isReviseMyFlag){  //修正自己
                //         creature._amend.x = -creature._amend.x;
                //         creature._amend.z = -creature._amend.z;
                //     }else{
                //         creature2._amend.x = -creature2._amend.x;
                //         creature2._amend.z = -creature2._amend.z;
                //     } 
                // }
            }
            if(isCollision){  //碰撞到了
                // console.log('碰撞到了，修正位置：isReviseMyFlag='+isReviseMyFlag+'，'+(isReviseMyFlag ? creature._amend : creature2._amend));
                if(isReviseMyFlag){  //修正自己
                    let creatureLogicPosition = isReadRenderValue ? creature.CollisionTempVec3_2 : creature.CollisionTempVec3;
                    creature.LogicToRenderPosition(creatureLogicPosition.x + creature._amend.x, creatureLogicPosition.y, creatureLogicPosition.z + creature._amend.z, isPrediction, isUpdateRendering, undefined, undefined); 
                }else{  //修正敌人
                    creature2.LogicToRenderPosition(creature2.logicPosition.x + creature2._amend.x, creature2.logicPosition.y, creature2.logicPosition.z + creature2._amend.z, isPrediction, isUpdateRendering, undefined, undefined); 
                } 
            }
        } 
        

        //和矩形障碍物进行碰撞检测
        this._skipRectIndicesA = -1;
        this._skipRectIndicesB = -1;
        // [PERF] Ensure the static geometry cache is built. Cheap when
        // already current (single identity + length check).
        this._ensureRectCacheBuilt();
        let rectObstaclesNodeArr = BattleManager.Instance.RectObstaclesNode.children;
        // —— 诊断日志：每帧记录哪些矩形发生碰撞、各自 MTV、玩家进入前的位置 ——
        let diagPosBefore: Vec3 = null;
        let diagLogicBefore: Vec3 = null;
        let diagRenderBefore: Vec3 = null;
        let diagHits: Array<{name:string, idx:number, amendX:number, amendZ:number, postX:number, postZ:number, postLogicX:number, postLogicZ:number, postRenderX:number, postRenderZ:number}> = null;
        let diagMode: string = '';
        if (creature === BattleManager.Instance.currentCharacter) {
            let pos = isReadRenderValue ? creature.CollisionTempVec3_2 : creature.CollisionTempVec3;
            diagPosBefore = new Vec3(pos.x, pos.y, pos.z);
            diagLogicBefore = new Vec3(creature.logicPosition.x, creature.logicPosition.y, creature.logicPosition.z);
            diagRenderBefore = new Vec3(creature.renderPosition.x, creature.renderPosition.y, creature.renderPosition.z);
            diagHits = [];
        }

        // [PERF] Cached shape flag instead of per-call .toString() ==
        // ShapeType[...] string compare. Result is identical (booleans
        // computed once in the Creature constructor from the same
        // expression).
        let isCircleShape = creature._isShapeCircle;
        if (isCircleShape) {
            // 两遍法（角点卡死修复）：
            // Pass A — 干跑收集所有命中的矩形与各自 MTV，不修改任何状态。
            // Pass B — 若命中 ≥2，尝试找一个 MTV 单独应用即可同时清出所有命中矩形；
            //          找不到则退化为旧的逐矩形顺序应用（保持与既有行为一致）。
            // 角点共享处的"两个 MTV 互相打架"是导致玩家被吸住不动的根因，
            // 单一 MTV 一次性脱离两个矩形即可避免两次推回相互抵消的切向位移。
            let radius = creature._radiusLogic;   // [PERF] cached on Creature; was per-call RenderToLogic_Value(Radius)
            let creatureLogicPositionRef = isReadRenderValue ? creature.CollisionTempVec3_2 : creature.CollisionTempVec3;
            this._ensureHitCapacity(rectObstaclesNodeArr.length);
            let hitCount = 0;
            for (let i = 0; i < rectObstaclesNodeArr.length; i++) {
                let rectNode = rectObstaclesNodeArr[i];
                if (this.dryRunRectMtv(creatureLogicPositionRef, radius, rectNode, this._hitMtvPool[hitCount])) {
                    this._hitRectNodes[hitCount] = rectNode;
                    this._hitRectIndices[hitCount] = i;
                    hitCount++;
                }
            }

            let chosenIdx = -1;
            if (hitCount === 1) {
                chosenIdx = 0;
                diagMode = 'single';
            } else if (hitCount >= 2) {
                // 在所有"单独应用即可清除全部命中"的候选 MTV 中，选切向幅值最大的那个：
                // 角度接近 90° 入射时（输入几乎沿某一墙法向），该墙的切向分量趋零→滑墙位移≈0；
                // 而另一面墙的切向往往可观，能让玩家在角点真正"绕过"。
                let mx = creature.lastLogicPosition ? (creatureLogicPositionRef.x - creature.lastLogicPosition.x) : 0;
                let mz = creature.lastLogicPosition ? (creatureLogicPositionRef.z - creature.lastLogicPosition.z) : 0;
                let mm = mx * mx + mz * mz;
                let bestSlideSq = -1;
                for (let i = 0; i < hitCount; i++) {
                    let cand = this._hitMtvPool[i];
                    this._testPosVec3.set(creatureLogicPositionRef.x + cand.x, creatureLogicPositionRef.y, creatureLogicPositionRef.z + cand.z);
                    let clearsAll = true;
                    for (let j = 0; j < hitCount; j++) {
                        if (j === i) continue;
                        if (this.dryRunRectMtv(this._testPosVec3, radius, this._hitRectNodes[j], this._testAmendVec3)) {
                            clearsAll = false;
                            break;
                        }
                    }
                    if (!clearsAll) continue;
                    let nx = cand.x;
                    let nz = cand.z;
                    let nn = nx * nx + nz * nz;
                    let slideSq: number;
                    if (nn < 1) {
                        slideSq = mm;
                    } else {
                        let mn = mx * nx + mz * nz;
                        slideSq = mm - (mn * mn) / nn;
                    }
                    if (slideSq > bestSlideSq) {
                        bestSlideSq = slideSq;
                        chosenIdx = i;
                    }
                }
                diagMode = chosenIdx >= 0 ? 'pickBest' : 'fallbackSeq';
            }

            if (chosenIdx >= 0) {
                let mtv = this._hitMtvPool[chosenIdx];
                // 默认使用 MTV-based post（单一矩形与平直墙的标准滑墙）
                let postX = creatureLogicPositionRef.x + mtv.x;
                let postY = creatureLogicPositionRef.y;
                let postZ = creatureLogicPositionRef.z + mtv.z;
                let usedSlide = false;

                // 角点切向滑动：仅在多矩形角点（pickBest）下生效。
                // 把本帧"输入位移"分解到选中 MTV 的法向/切向，丢弃法向分量、保留切向分量，
                // 从 lastPos 沿切向重新落点。这样玩家在脱离一个矩形后，不会丢掉沿幸存墙面的切向"步长预算"。
                // 死区(deadZone)：当输入与法向夹角 < 22.5°（≈摇杆与墙面 90°~112.5°），
                // 自然切向 ≈ 0 → 玩家定住。按用户反馈，此时把切向幅值强制为 motion·sin(45°)，
                // 等效于把输入方向"拉正"为与墙面成 135°（即 α=45°）。切向方向取自然投影的符号。
                // 若切向落点会撞入任何矩形（包括第三方矩形），回退到 MTV-based post。
                if (hitCount >= 2 && creature.lastLogicPosition) {
                    let lastX = creature.lastLogicPosition.x;
                    let lastZ = creature.lastLogicPosition.z;
                    let mx = creatureLogicPositionRef.x - lastX;
                    let mz = creatureLogicPositionRef.z - lastZ;
                    let mm = mx * mx + mz * mz;
                    let nx = mtv.x;
                    let nz = mtv.z;
                    let nn = nx * nx + nz * nz;
                    if (nn >= 1 && mm >= 1) {
                        let mn = mx * nx + mz * nz;
                        // 切向 t = 法向 n 旋转 90° (CCW)
                        let tx = -nz;
                        let tz = nx;
                        let mt = mx * tx + mz * tz;
                        // 死区: mn < 0（motion 指向墙内）且 cos²α > 0.854 (α < 22.5°)。整数对比避免浮点。
                        let isDeadZone = mn < 0 && (mn * mn) * 1000 > mm * nn * 854;
                        let tmx: number;
                        let tmz: number;
                        if (isDeadZone) {
                            let signMt = mt >= 0 ? 1 : -1;
                            // 强制切向向量 = signMt * sqrt(mm/(2*nn)) * (tx, tz)
                            // 幅值 = sqrt(mm)·sin(45°) = motion·(1/√2)
                            let scale = Math.sqrt(mm / (2 * nn));
                            tmx = Math.round(signMt * scale * tx);
                            tmz = Math.round(signMt * scale * tz);
                        } else {
                            tmx = Math.round(mx - (mn * nx) / nn);
                            tmz = Math.round(mz - (mn * nz) / nn);
                        }
                        let slideX = lastX + tmx;
                        let slideZ = lastZ + tmz;
                        this._testPosVec3.set(slideX, creatureLogicPositionRef.y, slideZ);
                        let slideClear = true;
                        for (let r = 0; r < rectObstaclesNodeArr.length; r++) {
                            if (this.dryRunRectMtv(this._testPosVec3, radius, rectObstaclesNodeArr[r], this._testAmendVec3)) {
                                slideClear = false;
                                break;
                            }
                        }
                        if (slideClear) {
                            postX = slideX;
                            postZ = slideZ;
                            usedSlide = true;
                            diagMode = isDeadZone ? 'pickBest+slide45' : 'pickBest+slide';
                        }
                    }
                }

                creature._amend.set(postX - creatureLogicPositionRef.x, 0, postZ - creatureLogicPositionRef.z);
                creature.LogicToRenderPosition(postX, postY, postZ, isPrediction, isUpdateRendering, undefined, undefined);
                if (diagHits) {
                    let postPos = isReadRenderValue ? creature.CollisionTempVec3_2 : creature.CollisionTempVec3;
                    let chosenNode = this._hitRectNodes[chosenIdx];
                    diagHits.push({
                        name: chosenNode.name + (hitCount > 1 ? (usedSlide ? '*S' : '*') : ''),
                        idx: this._hitRectIndices[chosenIdx],
                        amendX: creature._amend.x, amendZ: creature._amend.z,
                        postX: postPos.x, postZ: postPos.z,
                        postLogicX: creature.logicPosition.x, postLogicZ: creature.logicPosition.z,
                        postRenderX: creature.renderPosition.x, postRenderZ: creature.renderPosition.z,
                    });
                    for (let i = 0; i < hitCount; i++) {
                        if (i === chosenIdx) continue;
                        let mt = this._hitMtvPool[i];
                        diagHits.push({
                            name: this._hitRectNodes[i].name + '~',
                            idx: this._hitRectIndices[i],
                            amendX: mt.x, amendZ: mt.z,
                            postX: 0, postZ: 0,
                            postLogicX: 0, postLogicZ: 0,
                            postRenderX: 0, postRenderZ: 0,
                        });
                    }
                }
            } else if (hitCount >= 2) {
                for (let i = 0; i < hitCount; i++) {
                    let rectNode = this._hitRectNodes[i];
                    let curPos = isReadRenderValue ? creature.CollisionTempVec3_2 : creature.CollisionTempVec3;
                    let hit = this.CreatureObstacleCollisionCheck(creature, curPos, rectNode, myLogicRotation, isPrediction, isUpdateRendering);
                    if (hit && diagHits) {
                        let postPos = isReadRenderValue ? creature.CollisionTempVec3_2 : creature.CollisionTempVec3;
                        diagHits.push({
                            name: rectNode.name + '+',
                            idx: this._hitRectIndices[i],
                            amendX: creature._amend.x, amendZ: creature._amend.z,
                            postX: postPos.x, postZ: postPos.z,
                            postLogicX: creature.logicPosition.x, postLogicZ: creature.logicPosition.z,
                            postRenderX: creature.renderPosition.x, postRenderZ: creature.renderPosition.z,
                        });
                    }
                }
            }
        } else {
            // 矩形生物：保持既有的逐矩形流程
            for (let i = 0; i < rectObstaclesNodeArr.length; i++) {
                let rectNode = rectObstaclesNodeArr[i];
                let curPos = isReadRenderValue ? creature.CollisionTempVec3_2 : creature.CollisionTempVec3;
                let hit = this.CreatureObstacleCollisionCheck(creature, curPos, rectNode, myLogicRotation, isPrediction, isUpdateRendering);
                if (hit && diagHits) {
                    let postPos = isReadRenderValue ? creature.CollisionTempVec3_2 : creature.CollisionTempVec3;
                    diagHits.push({
                        name: rectNode.name,
                        idx: i,
                        amendX: creature._amend.x, amendZ: creature._amend.z,
                        postX: postPos.x, postZ: postPos.z,
                        postLogicX: creature.logicPosition.x, postLogicZ: creature.logicPosition.z,
                        postRenderX: creature.renderPosition.x, postRenderZ: creature.renderPosition.z,
                    });
                }
            }
            if (diagHits && diagHits.length > 0) diagMode = 'rectShape';
        }

        if (diagHits && diagHits.length > 0) {
            let s = `[CC] pred=${isPrediction?1:0} readR=${isReadRenderValue?1:0} updR=${isUpdateRendering?1:0} mode=${diagMode}`
                + ` beforeUsed=(${diagPosBefore.x},${diagPosBefore.z})`
                + ` L=(${diagLogicBefore.x|0},${diagLogicBefore.z|0})`
                + ` R=(${LogicRenderConvert.RenderToLogic_Value(diagRenderBefore.x)|0},${LogicRenderConvert.RenderToLogic_Value(diagRenderBefore.z)|0})`
                + ` hits=${diagHits.length}`;
            for (let h of diagHits) {
                s += ` | ${h.name}#${h.idx} amend=(${h.amendX},${h.amendZ}) post=(${h.postX},${h.postZ})`
                    + ` L=(${h.postLogicX|0},${h.postLogicZ|0})`
                    + ` R=(${LogicRenderConvert.RenderToLogic_Value(h.postRenderX)|0},${LogicRenderConvert.RenderToLogic_Value(h.postRenderZ)|0})`;
            }
            console.log(s);
        }
    }

    /**
     * 生物和障碍物碰撞检测
     * @param creatures  生物对象
     * @param creatureLogicPosition 生物逻辑位置
     * @param rectObstaclesNode 障碍物节点
     */
    public CreatureObstacleCollisionCheck(creature:Creature, creatureLogicPosition:Vec3, rectObstaclesNode:Node, myLogicRotation:Vec3, isPrediction=false, isUpdateRendering = true, isFlash = false):boolean{
        // [PERF] Use cached geometry when available; legacy scene-graph
        // path retained as a fallback for the very-early-init cache miss.
        let geo = this._rectCacheByNode ? this._rectCacheByNode.get(rectObstaclesNode) : null;
        let width: number, long_: number;
        if (geo) {
            this.rectObstaclesLogicPosition.set(geo.logicX, geo.logicY, geo.logicZ);
            this.rectObstaclesLogicRotation.set(0, geo.eulerY, 0);
            width = geo.width;
            long_ = geo.length;
        } else {
            width = LogicRenderConvert.RenderToLogic_Value(rectObstaclesNode.scale.x);
            long_ = LogicRenderConvert.RenderToLogic_Value(rectObstaclesNode.scale.z);
            rectObstaclesNode.getWorldPosition(this.rectObstaclesRenderPosition);
            LogicRenderConvert.RenderToLogic_TwoVec3(this.rectObstaclesLogicPosition, this.rectObstaclesRenderPosition);
            rectObstaclesNode.getRotation().getEulerAngles(this.rectObstaclesLogicRotation);
        }
        let logicX = creatureLogicPosition.x;
        let logicY = creatureLogicPosition.y;
        let logicZ = creatureLogicPosition.z;

        let isCollision:boolean=false;  //是否碰撞
        // console.log("==musa", rectObstaclesNode.name);
        // [PERF] Cached shape booleans + cached logic-unit geometry.
        if(creature._isShapeCircle){  //自己为圆形
            isCollision=MathUtil.CollideCircleAndRectRotateRevise(creatureLogicPosition, creature._radiusLogic,
            this.rectObstaclesLogicPosition, width, long_, creature._amend, 360-this.rectObstaclesLogicRotation.y);
            if(isCollision){  //碰撞到了
                // console.log('碰撞到了，修正位置：' + creature._amend);
                creature.LogicToRenderPosition(logicX + creature._amend.x, logicY, logicZ + creature._amend.z, isPrediction, isUpdateRendering, isFlash, undefined);
            }
        }else if(creature._isShapeRect){  //自己为矩形
            creature._amend.set(0, 0, 0);
            isCollision=MathUtil.rectInRect(logicX, logicZ, creature._widthLogic, creature._lengthLogic, 360-myLogicRotation.y,
            this.rectObstaclesLogicPosition.x, this.rectObstaclesLogicPosition.z, width, long_, 360-this.rectObstaclesLogicRotation.y);
            if(isCollision){  //碰撞到了
              creature.LogicToRenderPosition(creature.lastLogicPosition.x, creature.lastLogicPosition.y, creature.lastLogicPosition.z, isPrediction, isUpdateRendering, isFlash);
            }
        }
        
        return isCollision; 
    }

    
    public CreatureTerrainYDiffObstacleCollisionCheck(creature:Creature, creatureLogicPosition:Vec3, rectObstaclesNode:Node, myLogicRotation:Vec3, isPrediction=false, isUpdateRendering = true, isFlash = false):boolean{
        // [PERF Pkg-D] Look up cached terrain geometry — saves getWorldPosition
        // + getRotation().getEulerAngles() + 2× RenderToLogic_Value per call,
        // and enables the AABB pre-reject below.
        let geo = this._terrainCacheByNode ? this._terrainCacheByNode.get(rectObstaclesNode) : null;
        let width: number, long_: number;
        if (geo) {
            // Cheap AABB reject — 4 int compares. Trace data showed creatures
            // hit the geometry math against terrain cubes that obviously
            // couldn't reach them.
            if (creature._isShapeCircle &&
                !this._aabbOverlapsCircle(geo, creatureLogicPosition.x, creatureLogicPosition.z, creature._radiusLogic)) {
                return false;
            }
            this.rectObstaclesLogicPosition.set(geo.logicX, geo.logicY, geo.logicZ);
            this.rectObstaclesLogicRotation.set(0, geo.eulerY, 0);
            width = geo.width;
            long_ = geo.length;
        } else {
            // Legacy fallback (very-early-init, before the cache exists).
            width = LogicRenderConvert.RenderToLogic_Value(rectObstaclesNode.scale.x);
            long_ = LogicRenderConvert.RenderToLogic_Value(rectObstaclesNode.scale.z);
            rectObstaclesNode.getWorldPosition(this.rectObstaclesRenderPosition);
            LogicRenderConvert.RenderToLogic_TwoVec3(this.rectObstaclesLogicPosition, this.rectObstaclesRenderPosition);
            rectObstaclesNode.getRotation().getEulerAngles(this.rectObstaclesLogicRotation);
        }
        let logicX = creatureLogicPosition.x;
        let logicY = creatureLogicPosition.y;
        let logicZ = creatureLogicPosition.z;

        let isCollision:boolean=false;  //是否碰撞
        if(creature._isShapeCircle){  //自己为圆形
            isCollision=MathUtil.CollideCircleAndRectRotateRevise(creatureLogicPosition, creature._radiusLogic,
            this.rectObstaclesLogicPosition, width, long_, creature._amend, 360-this.rectObstaclesLogicRotation.y);
            if(isCollision){  //碰撞到了
                // console.log('碰撞到了，修正位置：' + creature._amend);
                let yPos = rectObstaclesNode.getComponent(TerrainYDiffCube).YPos;
                creature.LogicToRenderPosition(logicX, LogicRenderConvert.RenderToLogic_Value(yPos), logicZ, isPrediction, isUpdateRendering, isFlash, undefined);
            }
        }

        return isCollision;
    }

    
    // /**
    //  * iro add
    //  * @param creatures  生物对象
    //  * @param pointLogicPosition 生物逻辑位置
    //  * @param rectObstaclesNode 障碍物节点
    //  */
    // public PointObstacleCollisionCheck(pointLogicPosition:Vec3, rectObstaclesNode:Node):boolean{
    //     let width = LogicRenderConvert.RenderToLogic_Value(rectObstaclesNode.scale.x);  
    //     let long_ = LogicRenderConvert.RenderToLogic_Value(rectObstaclesNode.scale.z);
    //     // let logicX = creatureLogicPosition.x;
    //     // let logicY = creatureLogicPosition.y;
    //     // let logicZ = creatureLogicPosition.z;

    //     let isCollision:boolean=false;  //是否碰撞
    //     rectObstaclesNode.getWorldPosition(this.rectObstaclesRenderPosition);
    //     LogicRenderConvert.RenderToLogic_TwoVec3(this.rectObstaclesLogicPosition, this.rectObstaclesRenderPosition);
    //     rectObstaclesNode.getRotation().getEulerAngles(this.rectObstaclesLogicRotation);
    //     let amend = new Vec3();
    //     // console.log("==musa", rectObstaclesNode.name);
    //     // let creatureShape = creature.characterDefine.Shape.toString();
    //     // if(creatureShape==ShapeType[ShapeType.circle]){  //自己为圆形
    //         isCollision=MathUtil.CollideCircleAndRectRotateRevise(pointLogicPosition, LogicRenderConvert.RenderToLogic_Value(0.4), 
    //         this.rectObstaclesLogicPosition, width, long_, amend, 360-this.rectObstaclesLogicRotation.y);
    //         // if(this.rectObstaclesLogicRotation.y == 90 && creature.teamType2==TeamType2.Blue){
    //         //     creature._amend.x = -creature._amend.x;
    //         //     creature._amend.z = -creature._amend.z;
    //         // }
    //         // if(isCollision){  //碰撞到了
    //         //     // console.log('碰撞到了，修正位置：' + creature._amend);
    //         //     creature.LogicToRenderPosition(logicX + creature._amend.x, logicY, logicZ + creature._amend.z, isPrediction, isUpdateRendering, isFlash, undefined); 
    //         // }   
    //     // }
        
    //     return isCollision; 
    // }

    // iro end

    private newCreatureLogicPosition: Vec3 = new Vec3();  //新的生物逻辑位置
    /**
     * 闪现和矩形障碍物进行碰撞检测（避免出地图）
     * @param creature 生物对象
     * @param dirDegree 方向角度
     * @param CastRange 释放范围半径
     * @return 返回是否碰撞 碰撞则修正在地图内的
     */
    public FlashCollisionCheckRectObstacles(creature:Creature, dirDegree:number, CastRange:number):boolean{
        let rockerSpeedVo = DataManager.Instance.rockerSpeeds[dirDegree];
        if(!rockerSpeedVo){
          console.log('rockerSpeedVo不存在!'+dirDegree)
          return;
        }   
        let centerPointX:number = creature.logicPosition.x + (rockerSpeedVo.x * (CastRange*10/2));   //矩形中心x位置(逻辑值)
        let centerPointY:number = creature.logicPosition.z + (rockerSpeedVo.y * (CastRange*10/2));  //矩形中心y位置(逻辑值)
        let width:number = LogicRenderConvert.RenderToLogic_Value(creature.characterDefine.Radius * 2);   //矩形宽(逻辑值)
        let height:number = LogicRenderConvert.RenderToLogic_Value(CastRange);  //矩形高(逻辑值)
        let rotation:number = dirDegree;   //旋转角度

        let myLogicRotation = creature.logicRotation;
        //和矩形障碍物进行碰撞检测
      // [PERF] Build the geometry cache so the rect loop below reads
      // pre-converted scalars instead of re-walking the scene graph.
      this._ensureRectCacheBuilt();
      let rectObstaclesNodeArr = BattleManager.Instance.RectObstaclesNode.children;
      for (let i = 0; i < rectObstaclesNodeArr.length; i++) {
        let rectObstaclesNode = rectObstaclesNodeArr[i];
        // [PERF] Cached geometry (logic-unit center / euler / scale +
        // pre-resolved flash-passable flag). Legacy path retained as
        // fallback in case the cache wasn't ready yet.
        let geo = this._rectCacheByNode ? this._rectCacheByNode.get(rectObstaclesNode) : null;
        let flashChuanFlag:boolean = false;
        let logicWidth:number;
        let logicHeight:number;
        let rectLogicX:number;
        let rectLogicZ:number;
        let rectEulerY:number;
        if (geo) {
            flashChuanFlag = geo.isFlashPassable;
            logicWidth = geo.width;
            logicHeight = geo.length;
            rectLogicX = geo.logicX;
            rectLogicZ = geo.logicZ;
            rectEulerY = geo.eulerY;
            this.rectObstaclesLogicPosition.set(geo.logicX, geo.logicY, geo.logicZ);
            this.rectObstaclesLogicRotation.set(0, geo.eulerY, 0);
        } else {
            if(rectObstaclesNode.name.lastIndexOf(BattleGlobal.flashObstacleSuffix) != -1){  //闪现可穿型障碍
                flashChuanFlag = true;
            }
            logicWidth = LogicRenderConvert.RenderToLogic_Value(rectObstaclesNode.scale.x);
            logicHeight = LogicRenderConvert.RenderToLogic_Value(rectObstaclesNode.scale.z);
            rectObstaclesNode.getWorldPosition(this.rectObstaclesRenderPosition);
            LogicRenderConvert.RenderToLogic_TwoVec3(this.rectObstaclesLogicPosition, this.rectObstaclesRenderPosition);
            rectObstaclesNode.getRotation().getEulerAngles(this.rectObstaclesLogicRotation);
            rectLogicX = this.rectObstaclesLogicPosition.x;
            rectLogicZ = this.rectObstaclesLogicPosition.z;
            rectEulerY = this.rectObstaclesLogicRotation.y;
        }

        let isCollision = MathUtil.rectInRect(centerPointX, centerPointY, width, height, 360-rotation,
            rectLogicX, rectLogicZ, logicWidth, logicHeight, 360-rectEulerY);
        if(isCollision && !flashChuanFlag){  //碰撞了,非闪现可穿型障碍
            //以角色的身位在释放范围半径内进行模拟碰撞
            let count =  Math.ceil(CastRange / (creature.characterDefine.Radius * 2)); //判断释放范围半径内有多个角色身位
            for(let n = 0; n <= count; n++){
                let offsetLen = creature.characterDefine.Radius * 2 * 10 * n;  //每次偏移n个角色身位
                console.log('FlashCollisionCheckRectObstacles offsetLen='+offsetLen+'，n='+n)
                let creatureLogicPosition = creature.logicPosition;  //生物逻辑位置
                let vx = creatureLogicPosition.x + (rockerSpeedVo.x*offsetLen);
                let vz = creatureLogicPosition.z + (rockerSpeedVo.y*offsetLen);   
                this.newCreatureLogicPosition.set(vx, creatureLogicPosition.y, vz);
                let isCollision2 = this.CreatureObstacleCollisionCheck(creature, this.newCreatureLogicPosition , rectObstaclesNode, myLogicRotation, undefined, undefined, true);
                if(isCollision2){
                    return true;
                }
            }
            return false;
        }    
      }
      return false;
    }

    /**
     * 计算并缓存所有矩形障碍物之间的共享角点。
     * 静态障碍物，只需第一次进入战斗时构建一次。
     */
    private computeSharedCorners(): void {
        if (this.sharedCornersCache !== null) return;
        let rectArr = BattleManager.Instance.RectObstaclesNode?.children;
        if (!rectArr) return; // 还未就绪，下一次再尝试
        this.sharedCornersCache = [];
        if (rectArr.length < 2) return;
        console.log('[SharedCorner] computing for', rectArr.length, 'rects');

        const tol = CollisionCheckManager.SHARED_CORNER_TOL_LOGIC;
        const tol2 = tol * tol;

        // 1) 计算每个矩形的 4 个世界角点（逻辑坐标，整数）。
        // [PERF] Reuse the static rect-geo cache so we don't re-walk the
        // scene graph here as well. Same call sequence the cache built
        // with, so corner outputs are bit-identical to the previous code.
        this._ensureRectCacheBuilt();
        let perRectCorners: Array<Array<{x:number, z:number}>> = [];
        for (let i = 0; i < rectArr.length; i++) {
            let r = rectArr[i];
            let geo = this._rectCacheByNode ? this._rectCacheByNode.get(r) : null;
            let halfW: number, halfH: number, cx: number, cz: number, eulerY: number;
            if (geo) {
                halfW = geo.width / 2;
                halfH = geo.length / 2;
                cx = geo.logicX;
                cz = geo.logicZ;
                eulerY = geo.eulerY;
            } else {
                halfW = LogicRenderConvert.RenderToLogic_Value(r.scale.x) / 2;
                halfH = LogicRenderConvert.RenderToLogic_Value(r.scale.z) / 2;
                r.getWorldPosition(this._sharedTempRender);
                LogicRenderConvert.RenderToLogic_TwoVec3(this._sharedTempLogic, this._sharedTempRender);
                r.getRotation().getEulerAngles(this._sharedTempEuler);
                cx = this._sharedTempLogic.x;
                cz = this._sharedTempLogic.z;
                eulerY = this._sharedTempEuler.y;
            }
            // 与 MathUtil.CollideCircleAndRectRotateRevise 中保持同样的 _dir 约定：
            // _dir = (360 - euler.y)，本地→世界即按 _dir 进行 CCW 旋转。
            let theta = Math.round(360 - eulerY);
            theta = ((theta % 360) + 360) % 360;
            let v = DataManager.Instance.rockerSpeeds[theta];
            if (!v) {
                console.log('[SharedCorner] rect', i, r.name, 'no rockerSpeed for theta=', theta);
                perRectCorners.push([]);
                continue;
            }
            console.log('[SharedCorner] rect', i, r.name, 'eulerY=', eulerY, 'theta=', theta, 'logicCenter=', cx, cz, 'halfW=', halfW, 'halfH=', halfH);
            // rockerSpeeds 数据格式: .x = sin(α°)*100, .y = cos(α°)*100。
            // 用整数 100 倍乘后再统一除 100，整套计算保持整数确定性。
            let sinX100 = v.x;
            let cosX100 = v.y;
            let corners: Array<{x:number, z:number}> = [];
            for (let sx = -1; sx <= 1; sx += 2) {
                for (let sz = -1; sz <= 1; sz += 2) {
                    let lx = sx * halfW;
                    let lz = sz * halfH;
                    let wx = Math.round(cx + (lx * cosX100 - lz * sinX100) / 100);
                    let wz = Math.round(cz + (lx * sinX100 + lz * cosX100) / 100);
                    corners.push({ x: wx, z: wz });
                }
            }
            console.log('[SharedCorner] rect', i, r.name, 'corners=', JSON.stringify(corners));
            perRectCorners.push(corners);
        }

        // 2) 找出不同矩形之间在容差内重合的角点；用平均点作为共享点。
        let usedI: boolean[][] = [];
        for (let i = 0; i < perRectCorners.length; i++) {
            usedI.push([false, false, false, false]);
        }
        for (let i = 0; i < perRectCorners.length; i++) {
            for (let ci = 0; ci < perRectCorners[i].length; ci++) {
                if (usedI[i][ci]) continue;
                let p1 = perRectCorners[i][ci];
                for (let j = i + 1; j < perRectCorners.length; j++) {
                    let foundForP1 = false;
                    for (let cj = 0; cj < perRectCorners[j].length; cj++) {
                        if (usedI[j][cj]) continue;
                        let p2 = perRectCorners[j][cj];
                        let dx = p1.x - p2.x;
                        let dz = p1.z - p2.z;
                        if (dx * dx + dz * dz <= tol2) {
                            let midX = Math.round((p1.x + p2.x) / 2);
                            let midZ = Math.round((p1.z + p2.z) / 2);
                            this.sharedCornersCache.push({ x: midX, z: midZ, rectA: i, rectB: j });
                            console.log('[SharedCorner] MATCH rect', i, '#'+ci, '<->rect', j, '#'+cj, 'p1=', JSON.stringify(p1), 'p2=', JSON.stringify(p2), 'mid=', midX, midZ);
                            usedI[i][ci] = true;
                            usedI[j][cj] = true;
                            foundForP1 = true;
                            break;
                        }
                    }
                    if (foundForP1) break;
                }
            }
        }
        console.log('[SharedCorner] total shared corners=', this.sharedCornersCache.length);
    }

    /**
     * 如玩家圆心位于某个共享角点的半径范围内，沿“角点→玩家”方向径向推出。
     * 共享角点处单矩形 MTV 互相冲突会卡死，径向推法对楔形几何始终正确。
     * 用整数 sqrt + 比例缩放 + Math.round 保证跨平台确定性。
     * @return true 表示已写入修正量并修正了位置
     */
    private tryRadialSharedCornerPush(creature: Creature, creatureLogicPos: Vec3, radius: number, _amend: Vec3): boolean {
        this._skipRectIndicesA = -1;
        this._skipRectIndicesB = -1;
        if (!this.sharedCornersCache || this.sharedCornersCache.length === 0) return false;
        let rectArr = BattleManager.Instance.RectObstaclesNode?.children;
        if (!rectArr) return false;
        let R2 = radius * radius;
        for (let c of this.sharedCornersCache) {
            let dx = creatureLogicPos.x - c.x;
            let dz = creatureLogicPos.z - c.z;
            let d2 = dx * dx + dz * dz;
            if (d2 >= R2) continue;
            // 楔形(wedge)判定：仅当两矩形 MTV 此刻"都"想推圆时才介入。
            // 否则玩家是单边滑墙，让单矩形 MTV 正常处理，避免穿墙。
            let rectA = rectArr[c.rectA];
            let rectB = rectArr[c.rectB];
            if (!rectA || !rectB) continue;
            if (!this.dryRunRectMtv(creatureLogicPos, radius, rectA, this._dryRunAmendA)) continue;
            if (!this.dryRunRectMtv(creatureLogicPos, radius, rectB, this._dryRunAmendB)) continue;
            // 方向门：仅当玩家此帧"朝角点内移"才介入。
            // 旋转矩形与轴对齐矩形在共享角处的 MTV 夹角不一定为负（点积法误杀真楔形）；
            // 而沿单墙掠过角点时距离稳定或变远，此时让常规 MTV 正常滑动。
            // 真正卡死的"滑入角点"场景下，玩家到角点的距离单调减小。
            if (creature && creature.lastLogicPosition) {
                let lastDx = creature.lastLogicPosition.x - c.x;
                let lastDz = creature.lastLogicPosition.z - c.z;
                let lastDist2 = lastDx * lastDx + lastDz * lastDz;
                if (d2 >= lastDist2) continue;
            }

            // 选用"与本帧位移最反向"的 MTV：anti-parallel 程度越大，
            // 该 MTV 越纯粹抵消"试图穿入墙体"的法向分量，且越不会引入垂直于摇杆的横向偏移。
            // 之所以不用"幅值最大者(支配 MTV)"：旋转矩形的 MTV 方向斜向，
            // 即便深度更大也常带较大"垂直于摇杆"的分量，应用后会把玩家横推一段 → 抖动；
            // anti-parallel = -amend·motion，越大说明 MTV 与摇杆越对立、越接近"沿摇杆反向纯抵消"。
            let motionDx = creatureLogicPos.x - creature.lastLogicPosition.x;
            let motionDz = creatureLogicPos.z - creature.lastLogicPosition.z;
            let alignA = -(this._dryRunAmendA.x * motionDx + this._dryRunAmendA.z * motionDz);
            let alignB = -(this._dryRunAmendB.x * motionDx + this._dryRunAmendB.z * motionDz);
            // 退化情形（本帧无位移）回退到幅值大的 MTV
            let useA: boolean;
            if (motionDx === 0 && motionDz === 0) {
                let magA2 = this._dryRunAmendA.x * this._dryRunAmendA.x + this._dryRunAmendA.z * this._dryRunAmendA.z;
                let magB2 = this._dryRunAmendB.x * this._dryRunAmendB.x + this._dryRunAmendB.z * this._dryRunAmendB.z;
                useA = magA2 >= magB2;
            } else {
                useA = alignA >= alignB;
            }
            let src = useA ? this._dryRunAmendA : this._dryRunAmendB;
            _amend.set(src.x, 0, src.z);
            this._skipRectIndicesA = c.rectA;
            this._skipRectIndicesB = c.rectB;
            console.log('[SharedCorner] ANTI-MOTION MTV at corner', c.x, c.z, 'player=', creatureLogicPos.x, creatureLogicPos.z,
                'motion=', motionDx, motionDz,
                'amendA=', this._dryRunAmendA.x, this._dryRunAmendA.z, 'alignA=', alignA,
                'amendB=', this._dryRunAmendB.x, this._dryRunAmendB.z, 'alignB=', alignB,
                'used=', useA ? 'A' : 'B', _amend.x, _amend.z, 'skip=', c.rectA, c.rectB);
            return true;
        }
        return false;
    }

    /**
     * 干跑：仅判定指定矩形对当前圆是否会触发 MTV，不修改 creature._amend。
     *
     * [PERF] Fast path: look up cached geometry by node identity and run
     * an AABB pre-reject before the expensive rotation-aware MTV math.
     * Falls back to the legacy scene-graph walk if the cache hasn't been
     * built (very early init) or the node isn't in it (shouldn't happen
     * once _ensureRectCacheBuilt has run).
     */
    private dryRunRectMtv(creatureLogicPos: Vec3, radius: number, rectNode: Node, outAmend: Vec3): boolean {
        let geo = this._rectCacheByNode ? this._rectCacheByNode.get(rectNode) : null;
        let logicX: number, logicY: number, logicZ: number, eulerY: number, w: number, h: number;
        if (geo) {
            // [PERF] Cheap AABB reject — 4 int compares, no MTV call.
            if (!this._aabbOverlapsCircle(geo, creatureLogicPos.x, creatureLogicPos.z, radius)) {
                return false;
            }
            logicX = geo.logicX; logicY = geo.logicY; logicZ = geo.logicZ;
            eulerY = geo.eulerY; w = geo.width; h = geo.length;
        } else {
            // Legacy path: cache miss (e.g. before first build).
            rectNode.getWorldPosition(this._dryRunRectRender);
            LogicRenderConvert.RenderToLogic_TwoVec3(this._dryRunRectLogic, this._dryRunRectRender);
            rectNode.getRotation().getEulerAngles(this._dryRunRectEuler);
            logicX = this._dryRunRectLogic.x;
            logicY = this._dryRunRectLogic.y;
            logicZ = this._dryRunRectLogic.z;
            eulerY = this._dryRunRectEuler.y;
            w = LogicRenderConvert.RenderToLogic_Value(rectNode.scale.x);
            h = LogicRenderConvert.RenderToLogic_Value(rectNode.scale.z);
        }
        // Stage rect center as a Vec3 (MathUtil signature requires it).
        this._dryRunRectLogic.set(logicX, logicY, logicZ);
        // 拷贝圆心，避免被 MathUtil 原地旋转污染
        this._dryRunCirclePos.set(creatureLogicPos.x, creatureLogicPos.y, creatureLogicPos.z);
        return MathUtil.CollideCircleAndRectRotateRevise(
            this._dryRunCirclePos, radius,
            this._dryRunRectLogic, w, h,
            outAmend,
            360 - eulerY
        );
    }

}