export class GameConfig{
    public BagMaxGridCount:number=null as unknown as number;  //背包最大格子数
    public MaxTranCount:number=null as unknown as number;  //最大交易数量
    public MaxMatchTime:number=null as unknown as number;  //最大匹配时间(s)

    public LiveIntervalForwardTime:number=null;  //直播间隔转发秒数
    public accountExpQuota:number=null; //结算经验配额
    public dieWaitTime:number=null;  //死亡等待时间(秒) 
    public zhenWangTongJiTime:number=null;   //阵亡助攻统计时间(秒)
    public ResuCoinGetCount:number=null; //复活币能获取总次数
    public TiLiGetCount:number=null;        //体力广告能获取总次数
    public TiLiSum:number=null;             //总体力数
    public BattleXhTiLiCount:number=null;   //战斗消耗体力数
    public TiLiAdGetCount:number=null;      //单次视频获取体力数
    public TiLiRecoveryGetCount:number=null;    //每10分钟恢复体力数
    public BattleGetDoubleRewardCount:number;  //战斗每天双倍获取奖励次数


}