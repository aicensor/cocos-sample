
import { BattleAttribute } from "../../Attribute/BattleAttribute";
import { IStateRecord } from "../IStateRecord";

/**
 * 战斗属性
 */
 export class BattleAttributeRecord implements IStateRecord{
    /** 使用计数法 大于0不能  否则能  */
    public canMoveCount:number = 0;   //是否能移动计数 (大于0不能  否则能)
    public canSkillCount:number = 0; //是否能施法计数 (大于0不能  否则能)
    public canDisableSkillCount:number = 0;  //是否禁用施法计数 (大于0不能  否则能)
    public canInterruptSkillCount:number = 0; //是否打断施法计数 (大于0打断  否则不打断)
    public stealthCount:number = 0;  //隐身计数
    public deceCount:number = 0; //减速计数
 

    /**
     * 记录状态
     */
     record(data:BattleAttribute):void{
        this.canMoveCount = data.CanMoveCount;
        this.canSkillCount = data.CanSkillCount;
        this.canDisableSkillCount = data.CanDisableSkillCount;
        this.canInterruptSkillCount = data.CanInterruptSkillCount;
        this.stealthCount = data.StealthCount;
        this.deceCount = data.DeceCount;
     }

}