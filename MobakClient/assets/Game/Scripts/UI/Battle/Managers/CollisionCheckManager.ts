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

/**
 * 碰撞管理器 
 */


export class CollisionCheckManager{
    public static Instance: CollisionCheckManager = new CollisionCheckManager();
    public creatureList:Array<Creature>=[];  //碰撞生物集合

     /**
     * 清理
     */
    public Clear() {
      this.creatureList=[];
    }


    private rectObstaclesRenderPosition: Vec3 = new Vec3();  //矩形障碍物渲染位置
    private rectObstaclesLogicPosition: Vec3 = new Vec3();  //矩形障碍物逻辑位置
    private rectObstaclesLogicRotation: Vec3 = new Vec3();  //矩形障碍物逻辑旋转

    
    public TerrainYDiffCollisionCheck(creature:Creature, isPrediction=false, isUpdateRendering = true, isReadRenderValue = false){
        let myLogicRotation = isReadRenderValue ? creature.RenderRotation : creature.logicRotation;

        //和矩形障碍物进行碰撞检测
        let terrainYDiffNodeArr = BattleManager.Instance.TerrainYDiffNode?.children;
        if(terrainYDiffNodeArr) {
            for (let i = 0; i < terrainYDiffNodeArr.length; i++) {
                // if ((!creature.characterDefine.IsCollision && !creature.isTuiKaiing && !creature.isRepeling) || creature.IsDeath){  //死亡或未开启碰撞
                //     continue;
                // }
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
        for(let creature2 of this.creatureList){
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
            let creatureShape = creature.characterDefine.Shape.toString();
            let creature2Shape = creature2.characterDefine.Shape.toString();
            if(creatureShape==ShapeType[ShapeType.circle] && creature2Shape==ShapeType[ShapeType.circle]){  //都为圆形
                isCollision=MathUtil.CollideCircleAndCircleRevise(myLogicPosition, enemyLogicPosition, LogicRenderConvert.RenderToLogic_Value(creature.characterDefine.Radius), LogicRenderConvert.RenderToLogic_Value(creature2.characterDefine.Radius), creature._amend);
            }else if(creatureShape==ShapeType[ShapeType.circle] && creature2Shape==ShapeType[ShapeType.rect]){  //自己为圆形、敌方为矩形
                isCollision=MathUtil.CollideCircleAndRectRotateRevise(myLogicPosition, LogicRenderConvert.RenderToLogic_Value(creature.characterDefine.Radius), enemyLogicPosition, LogicRenderConvert.RenderToLogic_Value(creature2.characterDefine.Width), LogicRenderConvert.RenderToLogic_Value(creature2.characterDefine.Long_), creature._amend, 360-creature2.logicRotation.y);
                // if(creature.teamType2==TeamType2.Blue){
                //     creature._amend.x = -creature._amend.x;
                //     creature._amend.z = -creature._amend.z;
                // }
                // console.log('自己为圆形、敌方为矩形 敌方y旋转='+creature2.logicRotation.y)
            }else if(creatureShape==ShapeType[ShapeType.rect] && creature2Shape==ShapeType[ShapeType.circle]){  //自己为矩形、敌方为圆形                
                isCollision=MathUtil.CollideCircleAndRectRotateRevise(enemyLogicPosition, LogicRenderConvert.RenderToLogic_Value(creature2.characterDefine.Radius), myLogicPosition, LogicRenderConvert.RenderToLogic_Value(creature.characterDefine.Width), LogicRenderConvert.RenderToLogic_Value(creature.characterDefine.Long_), isReviseMyFlag ? creature._amend : creature2._amend, 360-myLogicRotation.y);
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
        let rectObstaclesNodeArr = BattleManager.Instance.RectObstaclesNode.children;
        for (let i = 0; i < rectObstaclesNodeArr.length; i++) {
            // if ((!creature.characterDefine.IsCollision && !creature.isTuiKaiing && !creature.isRepeling) || creature.IsDeath){  //死亡或未开启碰撞
            //     continue;
            // }
            let rectObstaclesNode = rectObstaclesNodeArr[i];
            let creatureLogicPosition = isReadRenderValue ? creature.CollisionTempVec3_2 : creature.CollisionTempVec3;
            this.CreatureObstacleCollisionCheck(creature, creatureLogicPosition, rectObstaclesNode, myLogicRotation, isPrediction, isUpdateRendering);
        }
    }

    /**
     * 生物和障碍物碰撞检测
     * @param creatures  生物对象
     * @param creatureLogicPosition 生物逻辑位置
     * @param rectObstaclesNode 障碍物节点
     */
    public CreatureObstacleCollisionCheck(creature:Creature, creatureLogicPosition:Vec3, rectObstaclesNode:Node, myLogicRotation:Vec3, isPrediction=false, isUpdateRendering = true, isFlash = false):boolean{
        let width = LogicRenderConvert.RenderToLogic_Value(rectObstaclesNode.scale.x);  
        let long_ = LogicRenderConvert.RenderToLogic_Value(rectObstaclesNode.scale.z);
        let logicX = creatureLogicPosition.x;
        let logicY = creatureLogicPosition.y;
        let logicZ = creatureLogicPosition.z;

        let isCollision:boolean=false;  //是否碰撞
        rectObstaclesNode.getWorldPosition(this.rectObstaclesRenderPosition);
        LogicRenderConvert.RenderToLogic_TwoVec3(this.rectObstaclesLogicPosition, this.rectObstaclesRenderPosition);
        rectObstaclesNode.getRotation().getEulerAngles(this.rectObstaclesLogicRotation);
        // console.log("==musa", rectObstaclesNode.name);
        let creatureShape = creature.characterDefine.Shape.toString();
        if(creatureShape==ShapeType[ShapeType.circle]){  //自己为圆形
            isCollision=MathUtil.CollideCircleAndRectRotateRevise(creatureLogicPosition, LogicRenderConvert.RenderToLogic_Value(creature.characterDefine.Radius), 
            this.rectObstaclesLogicPosition, width, long_, creature._amend, 360-this.rectObstaclesLogicRotation.y);
            // if(this.rectObstaclesLogicRotation.y == 90 && creature.teamType2==TeamType2.Blue){
            //     creature._amend.x = -creature._amend.x;
            //     creature._amend.z = -creature._amend.z;
            // }
            if(isCollision){  //碰撞到了
                // console.log('碰撞到了，修正位置：' + creature._amend);
                creature.LogicToRenderPosition(logicX + creature._amend.x, logicY, logicZ + creature._amend.z, isPrediction, isUpdateRendering, isFlash, undefined); 
            }   
        }else if(creatureShape==ShapeType[ShapeType.rect]){  //自己为矩形
            creature._amend.set(0, 0, 0);
            isCollision=MathUtil.rectInRect(logicX, logicZ, LogicRenderConvert.RenderToLogic_Value(creature.characterDefine.Width), LogicRenderConvert.RenderToLogic_Value(creature.characterDefine.Long_), 360-myLogicRotation.y,
            this.rectObstaclesLogicPosition.x, this.rectObstaclesLogicPosition.z, width, long_, 360-this.rectObstaclesLogicRotation.y);
            if(isCollision){  //碰撞到了
              creature.LogicToRenderPosition(creature.lastLogicPosition.x, creature.lastLogicPosition.y, creature.lastLogicPosition.z, isPrediction, isUpdateRendering, isFlash);
            }
        }
        
        return isCollision; 
    }

    
    public CreatureTerrainYDiffObstacleCollisionCheck(creature:Creature, creatureLogicPosition:Vec3, rectObstaclesNode:Node, myLogicRotation:Vec3, isPrediction=false, isUpdateRendering = true, isFlash = false):boolean{
        let width = LogicRenderConvert.RenderToLogic_Value(rectObstaclesNode.scale.x);  
        let long_ = LogicRenderConvert.RenderToLogic_Value(rectObstaclesNode.scale.z);
        let logicX = creatureLogicPosition.x;
        let logicY = creatureLogicPosition.y;
        let logicZ = creatureLogicPosition.z;

        let isCollision:boolean=false;  //是否碰撞
        rectObstaclesNode.getWorldPosition(this.rectObstaclesRenderPosition);
        LogicRenderConvert.RenderToLogic_TwoVec3(this.rectObstaclesLogicPosition, this.rectObstaclesRenderPosition);
        rectObstaclesNode.getRotation().getEulerAngles(this.rectObstaclesLogicRotation);
        // console.log("==musa", rectObstaclesNode.name);
        let creatureShape = creature.characterDefine.Shape.toString();
        if(creatureShape==ShapeType[ShapeType.circle]){  //自己为圆形
            isCollision=MathUtil.CollideCircleAndRectRotateRevise(creatureLogicPosition, LogicRenderConvert.RenderToLogic_Value(creature.characterDefine.Radius), 
            this.rectObstaclesLogicPosition, width, long_, creature._amend, 360-this.rectObstaclesLogicRotation.y);
            // if(this.rectObstaclesLogicRotation.y == 90 && creature.teamType2==TeamType2.Blue){
            //     creature._amend.x = -creature._amend.x;
            //     creature._amend.z = -creature._amend.z;
            // }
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
      let rectObstaclesNodeArr = BattleManager.Instance.RectObstaclesNode.children;
      for (let i = 0; i < rectObstaclesNodeArr.length; i++) {
        let rectObstaclesNode = rectObstaclesNodeArr[i];
        let flashChuanFlag:boolean = false;
        if(rectObstaclesNode.name.lastIndexOf(BattleGlobal.flashObstacleSuffix) != -1){  //闪现可穿型障碍
            flashChuanFlag = true;
        }
        //障碍物数据
        let logicWidth:number = LogicRenderConvert.RenderToLogic_Value(rectObstaclesNode.scale.x);  
        let logicHeight:number = LogicRenderConvert.RenderToLogic_Value(rectObstaclesNode.scale.z);
        rectObstaclesNode.getWorldPosition(this.rectObstaclesRenderPosition);
        LogicRenderConvert.RenderToLogic_TwoVec3(this.rectObstaclesLogicPosition, this.rectObstaclesRenderPosition);
        rectObstaclesNode.getRotation().getEulerAngles(this.rectObstaclesLogicRotation);
        
        let isCollision = MathUtil.rectInRect(centerPointX, centerPointY, width, height, 360-rotation,
            this.rectObstaclesLogicPosition.x, this.rectObstaclesLogicPosition.z, logicWidth, logicHeight, 360-this.rectObstaclesLogicRotation.y);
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


}