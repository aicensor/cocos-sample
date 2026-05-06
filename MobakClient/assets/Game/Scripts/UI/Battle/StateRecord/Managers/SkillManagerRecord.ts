import { Creature } from "../../Enities/Creature";
import { SkillManager } from "../../Managers/SkillManager";
import { IStateRecord } from "../IStateRecord";
import { SkillRecord } from "../Models/SkillRecord";

export class SkillManagerRecord implements IStateRecord{
   

    public Skills: Array<SkillRecord> = [];


    /**
     * 记录状态
     */
    record(data: SkillManager): void {
        for(let skill of data.Skills){
            let skillRecord = new SkillRecord();
            skillRecord.record(skill);
            this.Skills.push(skillRecord);
        }
    }

}