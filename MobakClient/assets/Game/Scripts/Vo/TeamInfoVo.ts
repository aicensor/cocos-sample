import { UserInfoVo } from "./UserInfoVo";

export class TeamInfoVo{

    public userId:number;      //当前用户id
    public roomTypeId:number;
    public blueScore:number;   //蓝队成绩
    public redScore:number;   //红队成绩
    public accountExpQuota:number; //结算经验配额
    public costTime:string; //耗时
    public userList:Array<UserInfoVo>;   //用户信息列表

    constructor(userId:number, blueScore:number, redScore:number, accountExpQuota:number, costTime:string, userList:Array<UserInfoVo>){
       this.userId = userId;
       this.blueScore = blueScore;
       this.redScore = redScore;
       this.accountExpQuota = accountExpQuota;
       this.costTime = costTime;
       this.userList = userList;
    }
}