
export class SettlementRewardsDefine{
    public ID:number=null;
    public Name:string=null;   //名称
    public Items:Array<number>=null;  //道具列表
    public Exp:number=null;  //经验
    public Coin:number=null;  //金币
    public ProbabilityGetItem:number=null; //道具获取概率百分比(不填默认100%)
    public RandomGetItemCount:number=null;  //随机获取道具数量

}