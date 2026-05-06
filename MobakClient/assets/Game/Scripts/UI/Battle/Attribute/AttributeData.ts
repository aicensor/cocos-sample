import { AttributeType } from "./AttributeType";
import Decimal from "decimal.js";
import { IStateRollback } from "../StateRecord/IStateRollback";
import { DeseTypeConve } from "../Utils/DeseTypeConve";

export class AttributeData implements IStateRollback{
    public Data = new Array<Decimal>(AttributeType.MAX);

    /**
     * 最大生命
     */
    public get MaxHP(){
      return this.Data[AttributeType.MaxHP];
    }
    public set MaxHP(value:Decimal){
        this.Data[AttributeType.MaxHP] = value;
    }

    /**
     * 攻击
     */
    public get ATT(){
        return this.Data[AttributeType.ATT];
    }
    public set ATT(value:Decimal){
       this.Data[AttributeType.ATT] = value;
    }

    /**
     * 防御
     */
    public get DEF(){
        return this.Data[AttributeType.DEF];
    }
    public set DEF(value:Decimal){
       this.Data[AttributeType.DEF] = value;
    }

    /**
     * 复活率
     */
    public get RESU(){
        return this.Data[AttributeType.RESU];
    }
    public set RESU(value:Decimal){
       this.Data[AttributeType.RESU] = value;
    }

    /**
     * 速度
     */
    public get Speed(){
        return this.Data[AttributeType.Speed];
    }
    public set Speed(value:Decimal){
       this.Data[AttributeType.Speed] = value;
    }

    /**
     * 暴击率
     */
    public get CRI(){
        return this.Data[AttributeType.CRI];
    }
    public set CRI(value:Decimal){
       this.Data[AttributeType.CRI] = value;
    }

    /**
     * 降低cd率
     */
    public get CD(){
        return this.Data[AttributeType.CD];
    }
    public set CD(value:Decimal){
       this.Data[AttributeType.CD] = value;
    }

    /**
     * 每5秒回血
     */
    public get HUIHP(){
        return this.Data[AttributeType.HUIHP];
    }
    public set HUIHP(value:Decimal){
       this.Data[AttributeType.HUIHP] = value;
    }

    /**
     * 闪避概率
     */
    public get Dodge(){
        return this.Data[AttributeType.Dodge];
    }
    public set Dodge(value:Decimal){
       this.Data[AttributeType.Dodge] = value;
    }

    /**
     * 攻击速度加成百分比
     */
    public get AttackSpeed(){
        return this.Data[AttributeType.AttackSpeed];
    }
    public set AttackSpeed(value:Decimal){
       this.Data[AttributeType.AttackSpeed] = value;
    }

    /**
     * 吸血加成百分比
     */
    public get Vampirism(){
        return this.Data[AttributeType.Vampirism];
    }
    public set Vampirism(value:Decimal){
       this.Data[AttributeType.Vampirism] = value;
    }

    /**
     * 降低治疗效果百分比
     */
    public get ReduceTreatment(){
        return this.Data[AttributeType.ReduceTreatment];
    }
    public set ReduceTreatment(value:Decimal){
       this.Data[AttributeType.ReduceTreatment] = value;
    }

    /**
     * 减伤百分比
     */
    public get ReduceInjury(){
        return this.Data[AttributeType.ReduceInjury];
    }
    public set ReduceInjury(value:Decimal){
       this.Data[AttributeType.ReduceInjury] = value;
    }

    public get MagicResistent(){
        return this.Data[AttributeType.MR];
    }
    public set MagicResistent(value:Decimal){
       this.Data[AttributeType.MR] = value;
    }


    public  Reset()
    {
        for(let i = 0; i < AttributeType.MAX; i++)
        {
            this.Data[i] = new Decimal(0);
        }
    }

    /**
     * 回滚状态
     */
     rollback(data:AttributeData):void{
        for(let i = 0; i < AttributeType.MAX; i++)
        {
            this.Data[i] = DeseTypeConve.conveDecimal(data.Data[i]);
        }
    }    
}