import { HashMap } from "../../../../../../Scripts/Utils/HashMap";
import { CreatureManager } from "../../Managers/CreatureManager";
import { Bullet } from "../../Models/Bullet";
import { IStateRecord } from "../IStateRecord";

export class BulletRecord implements IStateRecord{
    public duration:number = 0;  //动画时间
    public flyTime:number = 0;  //飞行时间
    public positionX:number;  //x位置
    public positionZ:number;  //z位置
    public startPositionX:number;  //开始x位置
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

    /**
     * 记录状态
     */
    record(data: Bullet): void {
        this.duration = data.duration; 
        this.flyTime = data.flyTime; 
        this.positionX = data.positionX; 
        this.positionZ = data.positionZ; 
        this.startPositionX = data.startPositionX; 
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
    }

}