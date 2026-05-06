import { Buff } from "../../Models/Buff";
import { IStateRecord } from "../IStateRecord";
import { BattleContextRecord } from "./BattleContextRecord";

export class BuffRecord implements IStateRecord{
    
    public BuffID:number;
    public defineId:number;  //配置id
    public time:number=0;
    public hit:number= 0;;
    public Stoped:boolean=false;

    public casterId:number;  //释放者id
    public skillId:number;  //释放者使用技能id


    /**
     * 记录状态
     */
    record(data: Buff): void {
        this.BuffID = data.BuffID;
        this.defineId = data.Define.ID;
        this.time = data.time;
        this.hit = data.hit;
        this.Stoped = data.Stoped;
        if(data.Context){
            if(data.Context.Caster){
                this.casterId = data.Context.Caster.entityId;
            }
            if(data.Context.skill){
                this.skillId = data.Context.skill.skillId;
            }
        }
    }


}