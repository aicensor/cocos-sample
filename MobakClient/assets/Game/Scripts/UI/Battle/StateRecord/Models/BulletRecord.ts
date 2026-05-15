import { HashMap } from "../../../../../../Scripts/Utils/HashMap";
import { Vec3 } from "cc";
import { CreatureManager } from "../../Managers/CreatureManager";
import { Bullet } from "../../Models/Bullet";
import { IStateRecord } from "../IStateRecord";

export class BulletRecord implements IStateRecord{
    public duration:number = 0;  //动画时间
    public flyTime:number = 0;  //飞行时间
    public positionX:number;  //x位置
    public positionY:number;  //y位置
    public positionZ:number;  //z位置
    public startPositionX:number;  //开始x位置
    public startPositionY:number;  //开始y位置
    public startPositionZ:number;  //开始z位置
    //已经造成伤害的目标 key=>entintyId  value=>1
    public hitMap=new HashMap();
    public hitCreatureIdArr:Array<number> = [];

    public Stoped:boolean=false;
    public targetIdArr:Array<number>;
    public dirDegree:number = 0;  //子弹角度
    public anglesOffest:number = 0;  //子弹偏移角度
    public stopTime:number = 0;  //子弹停留时间
    public isExecuteEnd:boolean=false;  //子弹是否执行结束
    public delayTime:number = 0;  //延迟创建时间
    public isCreate:boolean = false;  //是否已创建
    public targetId_:number = null; //目标对象
    public isRealDetection:boolean = false;  //是否实时检测

    // [DESYNC-FIX] Flight-phase / geometry state that affects when a bullet
    // reaches its target and triggers DoHitHandle. Without these, a bullet
    // mid-arc at rollback time re-runs its launch phase on the reloaded
    // client and arrives one frame late through the bullet path instead of
    // synchronously through DoHit — the exact symptom observed in rngTrace.
    public mTotalTargetsLen:number;                                // initial target count, drives mFirstBulletHit
    public distance:number = 0;                                    // running travel distance
    public lastDis:number = 0;                                     // last-frame distance to target
    // [DESYNC-FIX] No field-initializer: record() always overwrites these
    // refs with the live Bullet's Vec3s. The previous `= new Vec3()`
    // allocated a fresh Vec3 per BulletRecord per save that was discarded
    // on the very next line of record(). Across a match with hundreds of
    // bullets that adds up to thousands of dead allocations.
    public constantTargetPos:Vec3;                                 // captured target position for sky-bullet descent
    public createPosOffset:Vec3;                                   // offset from owner at create time
    public dirDegreeBeforeControl:number;                          // pre-control angle for limit clamp
    public changedAngleToSky:boolean = false;                      // bullet has been redirected upward
    public isControlTypeBullet:boolean = false;                    // bullet steering enabled
    public hasStartedDescent:boolean = false;                      // sky-bullet has crested and begun falling
    public isMatchTargetXZPos:boolean = false;                     // sky-bullet has aligned XZ with target
    public isPendingStateInSky:boolean = false;                    // sky-bullet hover gate

    /**
     * 记录状态
     */
    record(data: Bullet): void {
        this.duration = data.duration;
        this.flyTime = data.flyTime;
        this.positionX = data.positionX;
        this.positionY = data.positionY;
        this.positionZ = data.positionZ;
        this.startPositionX = data.startPositionX;
        this.startPositionY = data.startPositionY;
        this.startPositionZ = data.startPositionZ;
        this.hitMap = data.hitMap;
        if(data.hitArr){
            this.hitCreatureIdArr = [];
            for(let c of data.hitArr){
              this.hitCreatureIdArr.push(c.entityId);
            }
        }
        this.Stoped = data.Stoped;
        if(data.targetArr){
            this.targetIdArr = [];
            for(let c of data.targetArr){
              this.targetIdArr.push(c.entityId);
            }
        }
        this.dirDegree = data.dirDegree;
        this.anglesOffest = data.anglesOffest;
        this.stopTime = data.stopTime;
        this.isExecuteEnd = data.isExecuteEnd;
        this.delayTime = data.delayTime;
        this.isCreate = data.isCreate;
        if(data.target_){
            this.targetId_ = data.target_.entityId;
        }
        this.isRealDetection = data.isRealDetection;

        // [DESYNC-FIX] Capture flight-phase / geometry state. mTotalTargetsLen,
        // distance, lastDis, constantTargetPos, dirDegreeBeforeControl,
        // isMatchTargetXZPos, isPendingStateInSky are private on Bullet —
        // access via bracket form to bypass TS visibility.
        this.mTotalTargetsLen = (data as any).mTotalTargetsLen;
        this.distance = (data as any).distance;
        this.lastDis = (data as any).lastDis;
        this.constantTargetPos = (data as any).constantTargetPos;
        this.createPosOffset = data.createPosOffset;
        this.dirDegreeBeforeControl = data.dirDegreeBeforeControl;
        this.changedAngleToSky = data.changedAngleToSky;
        this.isControlTypeBullet = data.isControlTypeBullet;
        this.hasStartedDescent = data.hasStartedDescent;
        this.isMatchTargetXZPos = (data as any).isMatchTargetXZPos;
        this.isPendingStateInSky = (data as any).isPendingStateInSky;
    }

}
