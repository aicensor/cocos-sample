import { Decimal } from "decimal.js";

export class DamageInfo{
    public entityId:number;
    public Damage:Decimal;
    public Crit:boolean;
    public WillDead:boolean;
    public isBuff:boolean;

    public isStealth:boolean;   //目标是否隐身 
    public damageType: string;

}