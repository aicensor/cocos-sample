import { Creature } from "../Enities/Creature";
import { Buff } from "../Models/Buff";
import { BattleContext } from "../Models/BattleContext";
import { BuffDefine } from "../../../Data/BuffDefine";
import { IStateRollback } from "../StateRecord/IStateRollback";
import { DataManager } from "../../../Managers/DataManager";
import { BuffManagerRecord } from "../StateRecord/Managers/BuffManagerRecord";
import { Skill } from "../Models/Skill";
import { CreatureManager } from "./CreatureManager";
import { BuffEffect } from "../enums/BuffEffect";
import { PopupType } from "../enums/PopupType";
import { UIWorldElementManager } from "../UIWorldElementManager";

export class BuffManager implements IStateRollback{
    public Owner:Creature;
    public Buffs=new Array<Buff>();

    public idx:number = 1;
    private get BuffID()
    {
        return this.idx++; 
    }

    public constructor(creature:Creature)
    {
        this.Owner = creature;
    }

    public AddBuf(context:BattleContext, define:BuffDefine)
    {   
        if(define.isCanImmunized){  //能被免疫 AAAA
          let isControlFreeBuff = this.Owner.EffectMgr.HasEffect(BuffEffect.ControlFree);  //存在免控buff
          if(this.Owner.characterDefine.IsImmuneNegativeEffect || isControlFreeBuff){  //免疫负面效果
            if(isControlFreeBuff){
              UIWorldElementManager.Instance.ShowPopupText(PopupType.EffectTips, this.Owner, 'AA', undefined, 0.5);
            }
            return;
          }
        }    
        if(!define.isStackingAllowed){  //不允许叠加
            let buff_ = this.HasBuff(define.ID);
            if(buff_){  //已存在,相同类型buff
                buff_.time = 0;  //置 0 时间                
                return;
            }
            if(define.Effect){  //存在不允许叠加的效果
              let effect = this.Owner.EffectMgr.queryEffect(BuffEffect[define.Effect]);          
              // if(effect){  //存在效果
              //   if(effect.buff){  
              //     effect.buff.OnRemove();
              //   }else{
              //     this.Owner.EffectMgr.RemoveEffect(BuffEffect[define.Effect]);
              //   }
              //   // console.log('存在不允许叠加的效果='+define.Effect)
              // } 
              if(effect && effect.buff && effect.buff.Define.ID == define.ID){  //存在效果相同的buff                
                effect.buff.OnRemove();        
              }    
            }
        }
        let buff = new Buff(this.BuffID,this.Owner, define, context);
        this.Buffs.push(buff);
    }

    public getBuff(idx:number):Buff{
        for(let i = 0; i < this.Buffs.length; i++)
        {
            let buff = this.Buffs[i];
            if(buff.BuffID == idx){
                return buff;
            }
        }
        return null;
    }
/**
 * 是否存在buff
 * @param defineID 
 */
    public HasBuff(defineID:number):Buff{
        for(let i = 0; i < this.Buffs.length; i++)
        {
            let buff = this.Buffs[i];
            if(buff.Define.ID == defineID){
                return buff;
            }
        }
        return null;
    }

    /**
     * 移除Buff
     * @param defineID buff配置id，-1表示移除所有  
     * @param removeEffect 是否移除效果
     * @param isHeroDeath 是否英雄死亡
     */
    public RemoveBuff(defineID:number, removeEffect:boolean = false, isHeroDeath:boolean = false){
        for(let i = 0; i < this.Buffs.length; i++) {
            let buff = this.Buffs[i];
            if(isHeroDeath && buff.Define.heroDeathIsReserve){ //英雄死亡移除并且是保留buff
              continue;
            }
            if(defineID == -1 || buff.Define.ID == defineID){
                this.Buffs.splice(i, 1);
                i--;
                if(removeEffect){
                    buff.OnRemove();
                }
            }
        }
    }

    public GetSkillLevelById(id: number) {
        let buff = this.Buffs.find((element)=> {
            return id == element.Define.ID;
        })
        return buff;
    }



    public LogicUpdate()
    {
        for(let i = 0; i < this.Buffs.length; i++)
        {
            if (!this.Buffs[i].Stoped)  //未停止
            {
                this.Buffs[i].LogicUpdate();
            }else{  //停止删除
                this.Buffs.splice(i,1);
                i--;
            }
        }
    }

    // public IsCanUse(defineID:number):number{
    //     for(let i = 0; i < this.Buffs.length; i++)
    //     {
    //         let buff = this.Buffs[i];
    //         if(buff.Define.ID == defineID){
    //             return buff;
    //         }
    //     }
    //     return null;
    // }

    /**
     * 回滚状态
     */
     rollback(data: BuffManagerRecord): void {
        for(let buffRecord of data.Buffs){
          let buffDefine = DataManager.Instance.buffs[buffRecord.defineId];
          let context:BattleContext = null;
          if(buffRecord.casterId){
            let creature = CreatureManager.Instance.GetCreature(buffRecord.casterId);
            if(creature && buffRecord.skillId){
              let skill = creature.SkillMgr.GetSkillById(buffRecord.skillId);
              if(skill){
                  context = skill.Context;
              }
            }
          }
          let buff = new Buff(buffRecord.BuffID, this.Owner, buffDefine, context);
          buff.rollback(buffRecord);
          this.Buffs.push(buff);
        }
        this.idx = data.idx;
    }
 
}