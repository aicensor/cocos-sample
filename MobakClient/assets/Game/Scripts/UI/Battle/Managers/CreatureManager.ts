import { Creature } from "../Enities/Creature";
import { UIWorldElementManager } from "../UIWorldElementManager";
import { Vec3, instantiate, Node } from "cc";
import { BattleManager } from "./BattleManager";
import { TeamType2 } from "../enums/TeamType2";
import { DataManager } from "../../../Managers/DataManager";
import { SpawnRuleDefine } from "../../../Data/SpawnRuleDefine";
import { CollisionCheckManager } from "./CollisionCheckManager";
import { CreatureType } from "../enums/CreatureType";
import { ShapeType } from "../enums/ShapeType";
import { MathUtil } from "../../../Utils/MathUtil";
import { LogicRenderConvert } from "../Utils/LogicRenderConvert";
import proto from "../../../../Proto/proto.js";
import { BuffType } from "../enums/BuffType";
import { IStateRollback } from "../StateRecord/IStateRollback";
import { CreatureManagerRecord } from "../StateRecord/Managers/CreatureManagerRecord";
import { CreatureRecord } from "../StateRecord/Enities/CreatureRecord";
import { SpawnMonManager } from "../SpawnMon/SpawnMonManager";
import { DeseTypeConve } from "../Utils/DeseTypeConve";
import { HashMap } from "../../../../../Scripts/Utils/HashMap";
import { BattleGlobal } from "../Utils/BattleGlobal";

/**
 * 生物管理器
 */
export class CreatureManager implements IStateRollback{

    public static Instance:CreatureManager=new CreatureManager(); 

    //key：entityId   value：Creature
    public creatureMap=new HashMap();
    public removeCreatureMap=new HashMap();
    public idx:number=0;

    // [PERF/DETERMINISM] Parallel ordered list of all live creatures.
    // The previous hot paths iterated `for (let entityId in creatureMap.data)`
    // which (a) has engine-defined iteration order on plain objects (V8
    // sorts integer-like keys numerically but the contract is not part
    // of ES until ES2015 Map, and creatureMap.data is a Map being USED
    // as a plain object via bracket notation — see HashMap.ts), and
    // (b) doesn't let V8 specialize the loop. CLAUDE.md explicitly bans
    // `for...in` on non-array objects for determinism. We now maintain
    // an insertion-order array in lockstep with creatureMap, and walk
    // that array everywhere the iteration order matters.
    public orderedCreatureList: Array<Creature> = [];

    public Clear(){
        //移除生物血条节点
        // let creatureData = this.creatureMap.data;
        // for(let entityId in creatureData){
        //     let creature = this.creatureMap.get(entityId);
        //     UIWorldElementManager.Instance.RemoveCharacterHpBar(creature);
        // }

        // added by kky1106 for ram test
        // [DETERMINISM] Use the ordered list instead of `for...in` so the
        // walk order is identical on every client / engine.
        for (let i = 0; i < this.orderedCreatureList.length; i++) {
            this.orderedCreatureList[i].clear();
        }

        // [DETERMINISM] removeCreatureMap has no parallel ordered list
        // (it's a small holding pen for despawned creatures, not on any
        // hot path). Walk it via numerically-sorted keys so the order is
        // platform-stable.
        let removeKeys = this.removeCreatureMap.keys();
        removeKeys.sort((a, b) => Number(a) - Number(b));
        for (let i = 0; i < removeKeys.length; i++) {
            let creature = this.creatureMap.get(removeKeys[i]) as Creature;
            if (creature) creature.clear();
        }
        // ---end

        this.creatureMap.clear();
        this.removeCreatureMap.clear();
        this.orderedCreatureList.length = 0;
        this.idx=0;
    }

    /**
     * 添加生物
     * @param node 模型节点
     * @param creature  生物对象
     * @param idx 唯一标识id
     */
    public AddCreature(node, creature:Creature, idx:number=undefined){
        if(idx){
            if(idx > this.idx){
                this.idx=idx;
            }
        }else{
            this.idx++;
            idx = this.idx;
        }
        creature.entityId = idx;
        node.entityId = idx;
        this.creatureMap.put(idx, creature);
        // [PERF/DETERMINISM] Mirror into the ordered list. Insertion order
        // is identical on every client (drives lockstep AddCreature calls).
        this.orderedCreatureList.push(creature);
        // console.log('idx='+idx+',name='+creature.node.name)
        //添加血条
        UIWorldElementManager.Instance.AddCharacterHpBar(node, creature);
        //添加到碰撞管理器
      if(creature.characterDefine.IsCollision){  //带碰撞
        CollisionCheckManager.Instance.creatureList.push(creature);
      } 
    }

    /**
     * 移除生物
     * @param entityId 实体id
     */
    public RemoveCreature(entityId:number){
        this.creatureMap.remove(entityId);
        // [PERF/DETERMINISM] Drop from the ordered list as well. Linear
        // scan is fine — RemoveCreature is rare (death/despawn) and the
        // list is small (<= a few dozen creatures per match).
        for (let i = 0; i < this.orderedCreatureList.length; i++) {
            if (this.orderedCreatureList[i].entityId == entityId) {
                this.orderedCreatureList.splice(i, 1);
                break;
            }
        }
        //移除碰撞管理器生物
        let creatureList = CollisionCheckManager.Instance.creatureList;
        for(let i=0; i < creatureList.length; i++){
            let creature = creatureList[i];
            if(creature.entityId == entityId){
                this.removeCreatureMap.put(entityId, creature);
                UIWorldElementManager.Instance.RemoveCharacterHpBar(creature);
                creatureList.splice(i, 1);
                i--;
                break;
            }
        }
    }

    /**
     * 获取生物
     * @param entityId 实体id
     */
    public GetCreature(entityId:number, isQueryRemove:boolean = false) : Creature {
        let creature = this.creatureMap.get(entityId);
        if(!creature && isQueryRemove){
            creature = this.removeCreatureMap.get(entityId);
        }
        return creature;
    }

    public update(){
        // [DETERMINISM/PERF] Ordered-list walk replaces for...in.
        let list = this.orderedCreatureList;
        for (let i = 0; i < list.length; i++) {
            list[i].update();
        }
    }

    /**
     * 根据类型查询数量
     * @param characterClass 
     */
    public GetCountByClass(characterClass:string):number{
        let count:number = 0;
        // [DETERMINISM/PERF] Ordered-list walk replaces for...in.
        let list = this.orderedCreatureList;
        for (let i = 0; i < list.length; i++) {
            if (list[i].characterDefine.Class == characterClass) count++;
        }
        return count;
    }

    /**
     * 根据类型、队伍查询生物
     * @param characterClass 
     */
     public GetCreatureByClassTeamType2(characterClass:string, teamType2:TeamType2) : Creature{
        // [DETERMINISM/PERF] Ordered-list walk replaces for...in.
        // First-match return is stable across clients now.
        let list = this.orderedCreatureList;
        for (let i = 0; i < list.length; i++) {
            let c = list[i];
            if (c.characterDefine.Class == characterClass && c.teamType2 == teamType2) {
                return c;
            }
        }
        return null;
    }

    /**
     * 根据队伍查询生物
     * @param characterClass 
     */
     public GetCreatureByTeamType2(teamType2:TeamType2) : Array<Creature>{
        // [DETERMINISM/PERF] Ordered-list walk replaces for...in. Order of
        // the returned list is now deterministic across clients — matters
        // because callers index into the returned array for "first match"
        // semantics (target picking, formation slot assignment, etc.).
        let creatureList = new Array<Creature>();  //生物集合
        let list = this.orderedCreatureList;
        for (let i = 0; i < list.length; i++) {
            let c = list[i];
            if (c.teamType2 == teamType2) creatureList.push(c);
        }
        return creatureList;
    }

    private characterList=new Array<Creature>();
    private monsterList=new Array<Creature>();    
    private emptyList=new Array<Creature>();
    private tempVec3=new Vec3();

    /**
     * 查询指定形状范围内的生物
     * @param positionX 位置x  逻辑值
     * @param positionZ 位置z  逻辑值
     * @param radius 半径  逻辑值
     * @param blowsNum 个数  小于0所有
     * @param teamType2 队伍类型
     * @param isDirOrder 是否根据距离排序  (默认否)
     * @param shapeType 形状  (默认圆形)
     * @param width 宽  逻辑值
     * @param height 高  逻辑值
     * @param rectAngle 矩形角度
     * @param isHeroFirst  是否英雄优先(默认是)
     * @param buffType buff类型
     * @param priorityHitTarget 优先伤害目标
     * @param isAggroOrder 是否根据仇恨排序  (默认否)
     * @param useTo 用途 1、查找目标 2、伤害
     * @param isAttackStealth 是否可以攻击隐身玩家
     */
    public FindUnitsInRange(positionX:number, positionZ:number, radius:number, blowsNum:number, teamType2:TeamType2, isDirOrder:boolean = false, shapeType:ShapeType = ShapeType.circle,width?:number,height?:number,rectAngle?:number,isHeroFirst:boolean = true, buffType?:BuffType, priorityHitTarget?:Creature, 
        isAggroOrder = false, useTo:number = 1, isAttackStealth:boolean = false, teammatesAOEAttack: boolean = false):Array<Creature> {
        // console.log('FindUnitsInRange buffType='+buffType);
        // console.log('FindUnitsInRange positionX='+positionX+'，positionZ='+positionZ+'，radius='+radius+'，blowsNum='+blowsNum+'，teamType2='+teamType2+'，isDirOrder='+isDirOrder)
        if(this.characterList.length > 0){
            this.characterList.length = 0;
        }
        if(this.monsterList.length > 0){
            this.monsterList.length = 0;
        }
        if(this.emptyList.length > 0){
            this.emptyList.length = 0;
        }

        // [PERF] Broadphase: build the query AABB once, in logic units.
        // For a circle query that's just the [px-r, pz-r, px+r, pz+r]
        // box. For a rect query, rotate four local corners through the
        // integer rockerSpeeds[] table (same convention used everywhere
        // else in the codebase for deterministic rotation) and take the
        // min/max. In the per-creature loop below, four integer compares
        // reject any creature whose own AABB can't possibly overlap the
        // query — and that's the vast majority of the creature list.
        let queryMinX: number, queryMaxX: number, queryMinZ: number, queryMaxZ: number;
        if (shapeType == ShapeType.circle) {
            queryMinX = positionX - radius; queryMaxX = positionX + radius;
            queryMinZ = positionZ - radius; queryMaxZ = positionZ + radius;
        } else { // rect
            let halfW = (width || 0) / 2;
            let halfH = (height || 0) / 2;
            let theta = Math.round(360 - (rectAngle || 0));
            theta = ((theta % 360) + 360) % 360;
            let v = DataManager.Instance.rockerSpeeds[theta];
            if (v) {
                let sinX100 = v.x;
                let cosX100 = v.y;
                queryMinX = Number.POSITIVE_INFINITY; queryMinZ = Number.POSITIVE_INFINITY;
                queryMaxX = Number.NEGATIVE_INFINITY; queryMaxZ = Number.NEGATIVE_INFINITY;
                for (let sx = -1; sx <= 1; sx += 2) {
                    for (let sz = -1; sz <= 1; sz += 2) {
                        let lx = sx * halfW;
                        let lz = sz * halfH;
                        let wx = Math.round(positionX + (lx * cosX100 - lz * sinX100) / 100);
                        let wz = Math.round(positionZ + (lx * sinX100 + lz * cosX100) / 100);
                        if (wx < queryMinX) queryMinX = wx;
                        if (wx > queryMaxX) queryMaxX = wx;
                        if (wz < queryMinZ) queryMinZ = wz;
                        if (wz > queryMaxZ) queryMaxZ = wz;
                    }
                }
            } else {
                // rockerSpeeds miss: fall back to a 45°-rotated worst case.
                let half = Math.max(halfW, halfH);
                queryMinX = positionX - half; queryMaxX = positionX + half;
                queryMinZ = positionZ - half; queryMaxZ = positionZ + half;
            }
        }

        // [DETERMINISM/PERF] Ordered-list walk replaces `for...in` on
        // creatureMap.data. Same iteration order on every client.
        let list = this.orderedCreatureList;
        for (let i = 0; i < list.length; i++) {
            let creature = list[i];
            if(creature.IsDeath || ((!buffType || buffType != BuffType.MoveTreatmentFormation) && creature.isRetreat)){  //死亡、隐退
                continue;
            }
            if((!buffType || buffType != BuffType.MoveTreatmentFormation) && teamType2==creature.teamType2){  //自己队伍的
                continue;
            }
            if(!isAttackStealth && useTo == 1 && creature.battleAttribute.StealthCount > 0) {  //查找目标，已经隐身
                continue;
            }

            // [PERF] Cheap AABB reject — pad query bounds by the creature's
            // own extent so we don't false-reject a creature whose edge is
            // touching the query box. Same `_maxExtentLogic` value the
            // narrow-phase MTV below would otherwise have to compute.
            let cx = creature.logicPosition.x;
            let cz = creature.logicPosition.z;
            let cExt = creature._maxExtentLogic;
            if (cx + cExt < queryMinX) continue;
            if (cx - cExt > queryMaxX) continue;
            if (cz + cExt < queryMinZ) continue;
            if (cz - cExt > queryMaxZ) continue;

            let isCollision:boolean=false;  //是否碰撞
          if(shapeType == ShapeType.circle){    //圆
            if(creature._isShapeCircle){  //生物为圆形
                //两个圆形碰撞检测
                // [PERF] Cached _radiusLogic instead of per-iteration
                // RenderToLogic_Value(...).
                if(creature.Distance3(positionX, positionZ) < creature._radiusLogic + radius){
                    isCollision=true;
                }
            }else if(creature._isShapeRect){  //生物为矩形
                //矩形和圆形碰撞检测
                this.tempVec3.set(positionX, 0, positionZ);
                isCollision=MathUtil.CollideCircleAndRectRotateRevise(this.tempVec3, radius, creature.CollisionTempVec3, creature._widthLogic, creature._lengthLogic,  creature._amend, 360-creature.logicRotation.y);
            }
          }else if(shapeType == ShapeType.rect){  //矩形
            if(creature._isShapeCircle){  //生物为圆形
                let myLogicPosition = creature.CollisionTempVec3;
                this.tempVec3.set(positionX, 0, positionZ);
                isCollision=MathUtil.CollideCircleAndRectRotateRevise(myLogicPosition, creature._radiusLogic, this.tempVec3, width, height,  creature._amend, 360-rectAngle);
            }else if(creature._isShapeRect){  //生物为矩形
                let myLogicPosition = creature.CollisionTempVec3;
                isCollision=MathUtil.rectInRect(myLogicPosition.x, myLogicPosition.z, creature._widthLogic, creature._lengthLogic, 360-creature.logicRotation.y,
                positionX, positionZ, width, height, 360-rectAngle);
            }
          }
            if(isCollision) {  //碰撞
                //计算到检测点的距离
                creature.dir = creature.Distance3(positionX, positionZ);
                // console.log('id='+creature.entityId+'，距离='+creature.dir+'，当前形状='+ShapeType[shapeType]+'，敌方形状='+targetShape)

                if(creature.creatureType == CreatureType.Character){
                    this.characterList.push(creature);
                }else if(creature.creatureType == CreatureType.Monster){
                    this.monsterList.push(creature);
                }
            }
        }
        if(blowsNum==0 || (this.characterList.length + this.monsterList.length) == 0) {
            return this.emptyList;
        }else {
            let resultList:Array<Creature> = null;
            if(isAggroOrder){  //Sort by threat level, heroes with no threat level default to back priority
               resultList = this.monsterList.concat(this.characterList);
               resultList = resultList.sort(MathUtil.sortBy('aggro', false));
            }else{
                if(isDirOrder){  //Is distance sorting
                    if(isHeroFirst){   //Hero prioritization
                        //Sort first then concatenate
                        this.characterList = this.characterList.sort(MathUtil.sortBy('dir', true));
                        this.monsterList = this.monsterList.sort(MathUtil.sortBy('dir', true));
                        resultList = this.characterList.concat(this.monsterList);
                    }else{
                        //Concatenate first then sort
                        resultList = this.characterList.concat(this.monsterList);
                        resultList = resultList.sort(MathUtil.sortBy('dir', true));
                    }
                }else{
                    //Concatenate only
                     resultList = this.characterList.concat(this.monsterList);
                }
            }

            // console.log('characterList leng='+this.characterList.length+'，monsterList leng='+this.monsterList.length
            // +'，resultList leng='+resultList.length)
            
            //Put priority damage targets first
            if(priorityHitTarget){  //Priority damage target exists
                for(let i = 0; i < resultList.length; i++){
                    let target = resultList[i];
                    if(target.entityId == priorityHitTarget.entityId){
                        if(i != 0){    //把第0位和当前位互换
                          let temp0 = resultList[0];
                          resultList[0] = target;
                          resultList[i] = temp0;
                        }
                        break;
                    }
                }
            }
 
            if(blowsNum < 0){
                return resultList;
            }else {
                if(blowsNum >= resultList.length) {
                    return resultList;                
                }else{
                    resultList.splice(blowsNum); 
                    return  resultList;
                }
            }
        }
    }

    public FindUnitDistances(positionX:number, positionZ:number, radius:number, blowsNum:number, teamType2:TeamType2, shapeType:ShapeType = ShapeType.circle, rectAngle?:number, buffType?:BuffType, creatureArr?: Array<Creature>):Array<Number> {
        // console.log('FindUnitsInRange buffType='+buffType);
        // console.log('FindUnitsInRange positionX='+positionX+'，positionZ='+positionZ+'，radius='+radius+'，blowsNum='+blowsNum+'，teamType2='+teamType2+'，isDirOrder='+isDirOrder)
        let disArray: Array<number> = [];
        if(this.characterList.length > 0){
            this.characterList.length = 0;
        }
        if(this.monsterList.length > 0){
            this.monsterList.length = 0;
        }
        if(this.emptyList.length > 0){
            this.emptyList.length = 0;
        }

        let creatureMap = CreatureManager.Instance.creatureMap;
        let creatureData = creatureMap.data;
        for (let i=0; i< creatureArr.length; i ++ ) 
        {
            
            // let creature = creatureMap.get(entityId) as Creature;
            let creature = creatureArr[i] as Creature;
            if(creature.IsDeath || ((!buffType || buffType != BuffType.MoveTreatmentFormation) && creature.isRetreat)){  //死亡、隐退
                continue;
            }
            if((!buffType || buffType != BuffType.MoveTreatmentFormation) && teamType2==creature.teamType2){  //自己队伍的
                continue;
            }
            creature.dir = creature.Distance3(positionX, positionZ);
            disArray.push(creature.dir);
        }
        
 
        return disArray;
    }

    public FindUnitAngles(positionX:number, positionZ:number, radius:number, blowsNum:number, teamType2:TeamType2, shapeType:ShapeType = ShapeType.circle, rectAngle?:number, buffType?:BuffType, creatureArr?: Array<Creature>):Array<Number> {
        // console.log('FindUnitsInRange buffType='+buffType);
        // console.log('FindUnitsInRange positionX='+positionX+'，positionZ='+positionZ+'，radius='+radius+'，blowsNum='+blowsNum+'，teamType2='+teamType2+'，isDirOrder='+isDirOrder)
        let angles: Array<number> = [];
        if(this.characterList.length > 0){
            this.characterList.length = 0;
        }
        if(this.monsterList.length > 0){
            this.monsterList.length = 0;
        }
        if(this.emptyList.length > 0){
            this.emptyList.length = 0;
        }

        let creatureMap = CreatureManager.Instance.creatureMap;
        let creatureData = creatureMap.data;
        for (let i=0; i< creatureArr.length; i++) 
        {
            
            // let creature = creatureMap.get(entityId) as Creature;
            let creature = creatureArr[i] as Creature;
            if(creature.IsDeath || ((!buffType || buffType != BuffType.MoveTreatmentFormation) && creature.isRetreat)){  //死亡、隐退
                continue;
            }
            if((!buffType || buffType != BuffType.MoveTreatmentFormation) && teamType2==creature.teamType2){  //自己队伍的
                continue;
            }
            // let isCollision:boolean=false;  //是否碰撞 
            // let targetShape = creature.characterDefine.Shape.toString();
            creature.dir = creature.Distance3(positionX, positionZ);
                let angle = BattleGlobal.AngleRangeHandle(Math.round(MathUtil.GetAngle(positionZ - creature.logicPosition.z, positionX - creature.logicPosition.x)));
                // console.log('id='+creature.entityId+'，距离='+creature.dir+'，当前形状='+ShapeType[shapeType]+'，敌方形状='+targetShape)
                angles.push(angle);
        }
        
 
        return angles;
    }


    /**
     * 回滚状态
     */
   rollback(data:CreatureManagerRecord):void{
        let creatureDataRecordMap = DeseTypeConve.conveHashMap(data.creatureMap);
        let creatureDataRecord = creatureDataRecordMap.data;
        if(creatureDataRecord){
            // [DETERMINISM] Sort record keys numerically before iterating.
            // The previous `for (let key in creatureDataRecord)` relied on
            // engine-defined object iteration order. Monster creation
            // below can consume the seeded RNG (spawn position randoms)
            // and assign entityIds, so a non-deterministic key order here
            // could give two clients different RNG draws for the same
            // monster — a textbook desync trigger.
            let keys = creatureDataRecordMap.keys();
            keys.sort((a, b) => Number(a) - Number(b));
            for (let k = 0; k < keys.length; k++) {
              let entityId = Number(keys[k]);
              let creatureRecord = creatureDataRecordMap.get(entityId) as CreatureRecord;
              let creature = this.GetCreature(entityId);
            //   console.log('rollback SpawnId='+creatureRecord.SpawnId+'，entityId='+entityId,creature)
              if(!creature){   //不存在，则说明是怪物
                let callMonster = BattleManager.Instance.callMonster;
                if(creatureRecord.SpawnId){
                  let spawn = SpawnMonManager.Instance.getSpawn(creatureRecord.SpawnId);
                  if(spawn){
                    creature = spawn.RefreshMon(entityId);
                  }
                }else if(creatureRecord.defineId == callMonster.characterId){  //是召唤怪
                    callMonster.create(creatureRecord.teamType2, creatureRecord.entityId);
                }
              }
            }
            console.log('回滚所有生物对象状态 回滚缓存数据id=',creatureDataRecordMap.keys(),'，已创建生物数据id=',this.creatureMap.keys())
            // console.log('回滚所有生物对象状态 总数量='+stateData.creatureManagerRecord.creatureMap.length+'，已创建数量='+CreatureManager.Instance.creatureMap.length)
            //标注下，之所需要循环两次，需要确保上面所有创建的生物已经加入到map中了，因为下面回滚的时候可能需要根据生物实体id进行查询
            for (let k = 0; k < keys.length; k++) {
              let entityId = Number(keys[k]);
              let creatureRecord = creatureDataRecordMap.get(entityId) as CreatureRecord;
              let creature = this.GetCreature(entityId);
              if(creature){
                creature.rollback(creatureRecord);
              }
            }
        }
        this.idx = data.idx;
    }

}