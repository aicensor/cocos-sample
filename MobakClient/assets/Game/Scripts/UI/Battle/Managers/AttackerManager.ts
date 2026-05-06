import { Creature } from "../Enities/Creature";
import { Attacker } from "../Models/Attacker";
import { BattleGlobal } from "../Utils/BattleGlobal";
import { DataManager } from "../../../Managers/DataManager";
import { Decimal } from "decimal.js";
import { CreatureType } from "../enums/CreatureType";
import { IStateRollback } from "../StateRecord/IStateRollback";
import { AttackerManagerRecord } from "../StateRecord/Managers/AttackerManagerRecord";
import { CreatureManager } from "./CreatureManager";
import { BattleManager } from "./BattleManager";
import { AttackerVo } from "../Vo/AttackerVo";
import { User } from "../../../Models/User";
import { HashMap } from "../../../../../Scripts/Utils/HashMap";
//added by musa
import {BattleData} from "../Utils/BattleData";

/**
 * 攻击者管理器
 */
export class AttackerManager implements IStateRollback{

    private Owner:Creature;
    public Attackers=new Array<Attacker>();

    public lastAttackHero:Creature = null;  //最后攻击的英雄
    private zhuGongMap = new HashMap();
    public attackerVoList = new Array<AttackerVo>();
    public sumDamage:number = 0;  //总伤害
    public maxTime:number = 0; //时间

    public constructor(creature:Creature)
    {
        this.Owner = creature;
    }
    
    /**
     * 添加攻击者
     * @param zhuGongCreature 
     * @param damage 
     */
    public AddAttacker(caster:Creature, damage:Decimal, isDeath:boolean){
        if(caster.creatureType == CreatureType.Character){  //英雄
          this.lastAttackHero = caster;
        }
        if((this.Owner.creatureType == CreatureType.Character && caster.creatureType != CreatureType.Monster) || 
           this.Owner.creatureType == CreatureType.Monster){   
          this.Attackers.push(new Attacker(caster, damage, !isDeath, BattleData.executeFrameId));
        }
        if(isDeath){  //当前角色死亡
            if (this.Owner.creatureType == CreatureType.Character) {
                this.lastAttackHero = null;             
                this.zhuGongMap.clear();
                //更新助攻者人头
                for(let i = 0; i < this.Attackers.length; i++){
                    let attacker = this.Attackers[i];
                    let zhuGongEntityId = attacker.zhuGongCreature.entityId;
                    if(zhuGongEntityId == caster.entityId){  //助攻者是死亡人头击杀者，则更新助攻者状态为非助攻者
                        attacker.isZhuGongFlag = false;
                    }else if(attacker.isZhuGongFlag){    //是助攻
                        if(this.zhuGongMap.get(zhuGongEntityId)){  //已经添加
                            continue;
                        }
                        let oldCount = attacker.zhuGongCreature.zhuGong;
                        attacker.zhuGongCreature.zhuGong++;
                        this.zhuGongMap.put(zhuGongEntityId, '1');
                    }
                }
                //计算伤害占比            
                this.CalculationDamageProportion();            
            }
        }
    }

    /**
     * 计算伤害占比
     */
    private CalculationDamageProportion() {
        let sumDamage:number = 0;  //总伤害
        let maxTime:number = 0; //时间
        let killedAttackers = this.Owner.AttackerMgr.Attackers;
        this.attackerVoList.length = 0;
        for(let i = killedAttackers.length - 1; i >= 0; i--){  //最近击杀要显示前面，所以倒序 modified by musa
           let killedAttacker = killedAttackers[i];
           let jg = Math.floor((this.Owner.deathTime.getTime() - killedAttacker.time.getTime()) / 1000);  //间隔秒           
           if(jg > maxTime){ 
             maxTime = jg;
           }
           sumDamage += Number(killedAttacker.damage.toFixed(0));

           //循环判断是否已经存在
           let exeistFlag:boolean = false;
           for(let j = 0; j < this.attackerVoList.length; j++){
             let attackerVo = this.attackerVoList[j];
             if(attackerVo.zhuGongCreature.entityId == killedAttacker.zhuGongCreature.entityId){
                attackerVo.damage += Number(killedAttacker.damage.toFixed(0));
                exeistFlag = true;
                break;
             }
           }
           if(!exeistFlag){  //不存在
            this.attackerVoList.push(new AttackerVo(killedAttacker.zhuGongCreature, Number(killedAttacker.damage.toFixed(0)), killedAttacker.isZhuGongFlag));
           }
        }
        //计算占比
        let biLiSum:number = 0;
        for(let j = 0; j < this.attackerVoList.length; j++){
            let attackerVo = this.attackerVoList[j];
            if(j == this.attackerVoList.length - 1){
                attackerVo.zhanBi = 100 - biLiSum;
            }else{
                let biLi = Math.ceil(attackerVo.damage / sumDamage * 100);
                biLiSum += biLi;
                attackerVo.zhanBi = biLi;
            }
        }       
        this.sumDamage = sumDamage;
        this.maxTime = maxTime;
    }

    /**
     * 清空
     */
    public Clear(){
        this.Attackers.length = 0;
    }

    public LogicUpdate(frameId)
    {
        if(this.Owner.IsDeath){
            return;
        }
        //added by musa
        let removeCount = 0;
        for(let i = 0; i < this.Attackers.length; i++){
            //added by musa
            let attacker = this.Attackers[i];
            let frameAge = frameId - attacker?.timeFrame;
            let secondAge = frameAge / 20;
            if(secondAge > DataManager.Instance.gameConfig.zhenWangTongJiTime){
                this.Attackers.splice(i, 1);
                i--;
                removeCount++;
            }

            let jg = (new Date().getTime() - attacker?.time?.getTime()) / 1000;  //间隔秒
            if (jg > DataManager.Instance.gameConfig.zhenWangTongJiTime) {   //停止删除
                this.Attackers.splice(i,1);
                i--;
            }
        }
    }

   /**
    * 回滚状态
    */
   rollback(data:AttackerManagerRecord):void{
    let oldCount = this.Attackers.length; // musa added for attacker calculation in rollback.
    this.Attackers.length =0;
    for(let attackerRecord of data.Attackers){
        let creature = CreatureManager.Instance.GetCreature(attackerRecord.zhuGongCreatureId);
        if(!creature){
            continue;
        }
        //modified by musa
        let attacker = new Attacker(creature, attackerRecord.damage, attackerRecord.isZhuGongFlag, attackerRecord.timeFrame, attackerRecord.time);
        attacker.rollback(attackerRecord);
        this.Attackers.push(attacker);
    }
    if(data.lastAttackHeroId){
        let creature = CreatureManager.Instance.GetCreature(data.lastAttackHeroId);
        this.lastAttackHero = creature;
    }
   }

}