import { AchievementVo } from "../UI/Battle/Vo/AchievementVo";
import { TeamType2 } from "../UI/Battle/enums/TeamType2";

export class UserInfoVo{

    public userId:number;   //用户id
    public renTou:number;  //人头
    public lianXuRenTouMax:number;  //连续最多击杀人头
    public zhenWang:number;  //阵亡
    public zhuGong:number;  //助攻
    public score:number;  //成绩
    public isMvp:boolean;  //是否mvp
    public achievementList:Array<AchievementVo>;  //战绩数据
    public useSportsItemList:Array<AchievementVo>;  //已使用竞技道具列表
    public isVictory:boolean; //是否胜利
    public teamType2: TeamType2; //队伍类型
    public resuCoinUseCount:number;  //复活币使用数量
    
    constructor(userId:number, renTou:number, lianXuRenTouMax:number, zhenWang:number, zhuGong:number, score:number, isMvp:boolean, 
        achievementList:Array<AchievementVo>, useSportsItemList:Array<AchievementVo>, isVictory:boolean, teamType2: TeamType2, 
        resuCoinUseCount:number){
        this.userId = userId;
        this.renTou = renTou;
        this.lianXuRenTouMax = lianXuRenTouMax;
        this.zhenWang = zhenWang;
        this.zhuGong = zhuGong;
        this.score = score;
        this.isMvp = isMvp;
        this.achievementList = achievementList;
        this.useSportsItemList = useSportsItemList;
        this.isVictory = isVictory;
        this.teamType2 = teamType2;
        this.resuCoinUseCount = resuCoinUseCount;
    }
    
}