import proto from "../../../../Proto/proto.js";
import { AttributeData } from "./AttributeData";
import { AttributeType } from "./AttributeType";
import { CharacterDefine } from "../../../Data/CharacterDefine";
import { CreatureType } from "../enums/CreatureType";
import { MathUtil } from "../../../Utils/MathUtil";
import Decimal from "decimal.js";
import { BattleGlobal } from "../Utils/BattleGlobal";
import { IStateRollback } from "../StateRecord/IStateRollback";
import { DeseTypeConve } from "../Utils/DeseTypeConve";
import { DataManager } from "../../../Managers/DataManager";
import { DamageInfo } from "../Vo/DamageInfo.js";

export class Attributes implements IStateRollback{
    public Basic = new AttributeData();   //基础
    public Buff = new AttributeData();   //buff
    public Final = new AttributeData();   //常用
    public Item = new AttributeData();   //常用
    private hp:Decimal;     //当前hp
    

    /**
     * 当前生命
     */
    public get HP(){
        return this.hp;
    }
    public set HP(value:Decimal){
        this.hp = Decimal.min(this.MaxHP, value);
    }
    
    /**
     * 最大生命
     */
    public get MaxHP(){
        return this.Final.MaxHP;
    }

    /**
     * 攻击
     */
    public get ATT(){
        return this.Final.ATT;
    }

    /**
     * 防御
     */
    public get DEF(){
        return this.Final.DEF;
    }

    /**
     * 复活率
     */
    public get RESU(){
        return this.Final.RESU;
    }

    /**
     * 速度
     */
    public get Speed(){
        return this.Final.Speed;
    }

    /**
     * 暴击率
     */
    public get CRI(){
        return this.Final.CRI;
    }

    /**
     * 降低cd率
     */
    public get CD(){
        return this.Final.CD;
    }

    /**
     * 每5秒回血
     */
    public get HUIHP(){
        return this.Final.HUIHP;
    }

    /**
     * 闪避概率
     */
    public get Dodge(){
        return this.Final.Dodge;
    }

    /**
     * 攻击速度加成
     */
    public get AttackSpeed(){
        return this.Final.AttackSpeed;
    }

    /**
     * 吸血加成
     */
    public get Vampirism(){
        return this.Final.Vampirism;
    }

    /**
     * 降低治疗效果百分比
     */
    public get ReduceTreatment(){
        return this.Final.ReduceTreatment;
    }

    /**
     * 减伤百分比
     */
    public get ReduceInjury(){
        return this.Final.ReduceInjury;
    }

    public get MR() {
        return this.Final.MagicResistent;
    }


    /**
     * 初始化常用属性
     */
    public InitFinalAttributes() {
      for(let i = 0; i < AttributeType.MAX; i++) {
        this.Final.Data[i] = Decimal.add(this.Basic.Data[i] , this.Buff.Data[i]).add(this.Item.Data[i]);
      }
    }

    /**
     * 根据类型初始化常用属性
     */
    public InitFinalAttributes2(attributeType:AttributeType) {
        this.Final.Data[attributeType] = Decimal.add(this.Basic.Data[attributeType] , this.Buff.Data[attributeType]).add(this.Item.Data[attributeType]);
     }

    /**
     * 初始化基础属性
     */
    public InitBasicAttributes(define: CharacterDefine, user: proto.Message.NUser,creatureType: CreatureType){
        this.Basic.Reset();
        this.Buff.Reset();
        this.Final.Reset();
        this.Item.Reset();
        if (creatureType == CreatureType.Character) {
            // console.log('user.character=',user.character)
            this.hp=this.Basic.MaxHP=new Decimal(define.HP);
            this.Basic.ATT = new Decimal(define.ATT);
            this.Basic.DEF = new Decimal(define.DEF);
            this.Basic.HUIHP = new Decimal(define.HUIHP);
            this.Basic.RESU = new Decimal(define.RESU);
            this.Basic.Speed = new Decimal(define.Speed);
            this.Basic.CRI = new Decimal(define.CRI);
            this.Basic.CD = new Decimal(define.cd);
            this.Basic.AttackSpeed = new Decimal(define.AS);
            this.Basic.MagicResistent = new Decimal(define.MR);
            // console.log('InitBasicAttributes Speed='+this.Basic.Speed)
        } else if (creatureType == CreatureType.Monster) {
            this.hp=this.Basic.MaxHP=new Decimal(define.HP);
            this.Basic.ATT = new Decimal(define.ATT);
            this.Basic.DEF = new Decimal(define.DEF);
            this.Basic.RESU = new Decimal(define.RESU);
            this.Basic.Speed = new Decimal(define.Speed);
            this.Basic.CRI = new Decimal(define.CRI);
            this.Basic.CD = new Decimal(define.cd);
            this.Basic.HUIHP = new Decimal(define.HUIHP);
            this.Basic.AttackSpeed = new Decimal(define.AS);  //攻击速度加成
            this.Basic.MagicResistent = new Decimal(define.MR) ?? new Decimal(0);
        }
        this.Basic.Dodge = new Decimal(0);  //闪避概率
        // this.Basic.AttackSpeed = new Decimal(0);  //攻击速度加成
        this.Basic.Vampirism = new Decimal(0);  //吸血加成
        this.Basic.ReduceTreatment = new Decimal(0);  //降低治疗效果百分比
        this.Basic.ReduceInjury = new Decimal(0);  //减伤百分比
        this.InitFinalAttributes();
    }

    public InitLvUpAttr(define: CharacterDefine, level: number, creatureType: CreatureType) {
        if (creatureType == CreatureType.Character) {
            // this.Basic.Reset();
            // this.Buff.Reset();
            // this.Final.Reset();
            // console.log('user.character=',user.character)
            let lv = level;

            this.Basic.MaxHP = new Decimal(define.HP + lv * define.HPP);
            this.Basic.ATT = new Decimal(define.ATT + lv * define.ATTP);
            this.Basic.DEF = new Decimal(define.DEF + lv * define.DEFP);
            this.Basic.HUIHP = new Decimal(define.HUIHP + lv * define.HUIHPP);
            this.Basic.AttackSpeed = new Decimal(define.AS * (1 + define.ASP * lv / 100));
            this.Basic.MagicResistent = new Decimal(define.MR + lv * define.MRP);
            // this.Basic.RESU = new Decimal(user.character.resu);
            // this.Basic.Speed = new Decimal(user.character.speedValue);
            // this.Basic.CRI = new Decimal(user.character.cri);
            // this.Basic.CD = new Decimal(user.character.cd);
            this.InitFinalAttributes();
            // console.log('InitBasicAttributes Speed='+this.Basic.Speed)
        } else {
            console.warn("non character creature wanna lvl up");
        }
    }

    public AddItemAttr(itemId : number) {
        let item = DataManager.Instance.battleItems[itemId];
        let HP = item.HP == undefined ? 0 : item.HP;
        let HPP = item.HPP == undefined ? 0 : item.HPP;
        let AD = item.AD == undefined ? 0 : item.AD;
        // let AP = item.AP == undefined ? 0 : item.AP;
        let AS = item.AS == undefined ? 0 : item.AS / 100;
        let AR = item.AR == undefined ? 0 : item.AR;
        let MR = item.MR == undefined ? 0 : item.MR;
        let MS = item.MS == undefined ? 0 : item.MS / 100;

        this.Item.MaxHP = Decimal.add(this.Item.MaxHP, HP);
        this.Item.HUIHP = Decimal.add(this.Item.HUIHP, HPP);
        this.Item.ATT = Decimal.add(this.Item.ATT, AD);
        this.Item.AttackSpeed = Decimal.add(this.Item.AttackSpeed, AS);
        this.Item.DEF = Decimal.add(this.Item.DEF, AR);
        this.Item.MagicResistent = Decimal.add(this.Item.MagicResistent, MR);
        this.Item.Speed = Decimal.add(this.Item.Speed, MS);
        this.InitFinalAttributes();
    }

    public ResetItemAttr() {
        this.Item.Reset();
    }

    public RemoveItemAttr(itemId : number) {
        let item = DataManager.Instance.battleItems[itemId];
        let HP = item.HP == undefined ? 0 : item.HP;
        let HPP = item.HPP == undefined ? 0 : item.HPP;
        let AD = item.AD == undefined ? 0 : item.AD;
        // let AP = item.AP == undefined ? 0 : item.AP;
        let AS = item.AS == undefined ? 0 : item.AS / 100;
        let AR = item.AR == undefined ? 0 : item.AR;
        let MR = item.MR == undefined ? 0 : item.MR;
        let MS = item.MS == undefined ? 0 : item.MS / 100;

        this.Item.MaxHP = Decimal.sub(this.Item.MaxHP, HP);
        this.Item.HUIHP = Decimal.sub(this.Item.HUIHP, HPP);
        this.Item.ATT = Decimal.sub(this.Item.ATT, AD);
        this.Item.AttackSpeed = Decimal.sub(this.Item.AttackSpeed, AS);
        this.Item.DEF = Decimal.sub(this.Item.DEF, AR);
        this.Item.MagicResistent = Decimal.sub(this.Item.MagicResistent, MR);
        this.Item.Speed = Decimal.sub(this.Item.Speed, MS);
        this.InitFinalAttributes();
    }


    /**
     * 逻辑更新
     */
    public LogicUpdate(frameId: number) {
        //恢复玩家血量
        if(frameId % BattleGlobal.huiHpFrameNum == 0){
            // this.HP =  this.HP + (this.MaxHP * this.HUIHP / 100);
            this.RestoreHp(this.HUIHP);
        }
    }

    /**
     * 恢复生命率(当前生命=总生命*恢复生命百分比/100*(100-降低治疗效果百分比)/100+当前生命)
     * @returns 恢复的血量
     */
    public RestoreHp(restoredHpPer5Sec:Decimal|number):Decimal {
        // let restoreHp = Decimal.mul(this.MaxHP, huiLv).div(100).mul(Decimal.sub(100, this.ReduceTreatment).div(100));
        let restoreHp = Decimal.mul(1, restoredHpPer5Sec).mul(Decimal.sub(100, this.ReduceTreatment).div(100));
        // let restoreHp = Decimal.mul(huiLv, 1).mul(Decimal.sub(100, this.ReduceTreatment).div(100));
        this.HP = this.HP.add(restoreHp);
        return restoreHp;
    }

    public RestoreHpByPercent(percentPer5Sec:Decimal|number):Decimal {
        let restoreHp = Decimal.mul(this.MaxHP, percentPer5Sec).div(100).mul(Decimal.sub(100, this.ReduceTreatment).div(100));
        // let restoreHp = Decimal.mul(1, percentPer5Sec).mul(Decimal.sub(100, this.ReduceTreatment).div(100));
        // let restoreHp = Decimal.mul(huiLv, 1).mul(Decimal.sub(100, this.ReduceTreatment).div(100));
        this.HP = this.HP.add(restoreHp);
        return restoreHp;
    }

    /**
     * 设置生命率(当前生命=总生命*生命百分比/100)
     * @param lv 
     */
    public SetHp(lv:Decimal|number){
        this.HP = Decimal.mul(this.MaxHP, lv).div(100);
    }

    /**
     * 恢复生命值
     */
    public RestoreHpValue(restoreHp:number) {
        this.HP = this.HP.add(restoreHp).mul(Decimal.sub(100, this.ReduceTreatment).div(100));
    }


    public printTest(){
        console.log('HP='+this.HP+',MaxHP='+this.MaxHP+',HUIHP='+this.HUIHP)
    }

    /**
     * 回滚状态
     */
    rollback(data:Attributes):void{
        this.Basic.rollback(data.Basic);
        this.Buff.rollback(data.Buff);
        this.Final.rollback(data.Final);
        this.hp = DeseTypeConve.conveDecimal(data.hp);
    }

}