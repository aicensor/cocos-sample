import { EventManager } from "../../Common/Event/EventManager";
import { EventType } from "../../Common/Event/EventType";
import { Creature } from "../Enities/Creature";
import { AniState } from "../enums/AniState";
import { BattleManager } from "../Managers/BattleManager";
import { BattleAttributeRecord } from "../StateRecord/Attribute/BattleAttributeRecord";
import { IStateRollback } from "../StateRecord/IStateRollback";

/**
 * 战斗属性
 */
export class BattleAttribute implements IStateRollback{
    /** 使用计数法 大于0不能  否则能  */
    private canMoveCount:number = 0;   //是否能移动计数 (大于0不能  否则能)
    private canSkillCount:number = 0; //是否能施法计数 (大于0不能  否则能)
    private canDisableSkillCount:number = 0;  //是否禁用施法计数 (大于0不能  否则能)
    private canInterruptSkillCount:number = 0; //是否打断施法计数 (大于0打断  否则不打断)
    private stealthCount:number = 0;  //隐身计数
    private deceCount:number = 0; //减速计数
    private Owner:Creature;

    constructor(owner:Creature){
        this.Owner = owner;
    }

    /**
     * 移动计数
     */
    public set CanMoveCount(value:number){
        if(value < 0){
            value = 0;
        }
        this.canMoveCount = value;
    }
    public get CanMoveCount(){
        return this.canMoveCount;
    }

    /**
     * 施法计数
     */
    public set CanSkillCount(value:number){
        if(value < 0){
            value = 0;
        }
        this.canSkillCount = value;
    }
    public get CanSkillCount(){
        return this.canSkillCount;
    }

    /**
     * 禁用施法计数更新
     */
    public set CanDisableSkillCount(value:number){
        if(value < 0){
            value = 0;
        }
        this.canDisableSkillCount = value;
        EventManager.Instance.dispatch(EventType.OnDisableSkillUpdate);
    }
    public get CanDisableSkillCount(){
        return this.canDisableSkillCount;
    }

    /**
     * 打断施法计数
     */
     public set CanInterruptSkillCount(value:number){
        if(value < 0){
            value = 0;
        }
        this.canInterruptSkillCount = value;
        if(this.canInterruptSkillCount > 0){ //中断释放
            if(!this.Owner.IsDeath){
                console.log("===AniState.Idle 0===")
              this.Owner.SetAnim(AniState.Idle, true);
            }          
        }
    }
    public get CanInterruptSkillCount(){
        return this.canInterruptSkillCount;
    }

    /**
     * 隐身计数
     */
     public set StealthCount(value:number){
        if(value < 0){
            value = 0;
        }
        this.stealthCount = value;
    }
    public get StealthCount(){
        return this.stealthCount;
    }

    /**
     * 减速计数
     */
     public set DeceCount(value:number){
        if(value < 0){
            value = 0;
        }
        this.deceCount = value;
    }
    public get DeceCount(){
        return this.deceCount;
    }

   /**
      * 回滚状态
      */
    rollback(data:BattleAttributeRecord):void{
        this.CanMoveCount = data.canMoveCount;
        this.CanSkillCount = data.canSkillCount;
        this.CanDisableSkillCount = data.canDisableSkillCount;
        this.CanInterruptSkillCount = data.canInterruptSkillCount;
        this.StealthCount = data.stealthCount;
        this.DeceCount = data.deceCount;
     }
    
}