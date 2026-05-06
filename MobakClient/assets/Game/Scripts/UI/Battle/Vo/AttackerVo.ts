import { Creature } from "../Enities/Creature";

export class AttackerVo{

    public zhuGongCreature:Creature;  //攻击者
    public damage:number;  //伤害和
    public isZhuGongFlag:boolean; //是否助攻
    public zhanBi:number = 0;  //伤害占比

    constructor(zhuGongCreature:Creature, damage:number, isZhuGongFlag:boolean){
        this.zhuGongCreature = zhuGongCreature;
        this.damage = damage;
        this.isZhuGongFlag = isZhuGongFlag;
    }


}