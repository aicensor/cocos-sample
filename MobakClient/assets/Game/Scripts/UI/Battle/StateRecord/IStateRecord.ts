import { Creature } from "../Enities/Creature";
import { SkillManager } from "../Managers/SkillManager";
import { Skill } from "../Models/Skill";

/**
 * 状态记录接口
 */
export interface IStateRecord{

    /**
     * 记录状态
     */
    record(data:any):void;

}