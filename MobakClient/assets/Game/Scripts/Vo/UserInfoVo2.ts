import { TeamType2 } from "../UI/Battle/enums/TeamType2";

export class UserInfoVo2 {
    public cId: number;  //角色配置id
    public level: number;      //等级
    public nickname: string;   //昵称
    public fenSiCount: number;    //粉丝数
    public barrageCount: number;  //弹幕数 
    public att: number;   //攻击
    public def: number;  //防御
    public power:number; //战力
    public nowHp:number; //当前血量
    public hp:number; //血量
    public items : number[];

    constructor(cId: number, level: number, nickname: string, fenSiCount: number, barrageCount: number,
        att: any, def: any, power:number, nowHp:any, hp:number, items: number[]) {
        this.cId = cId;
        this.level = level;
        this.nickname = nickname;
        this.fenSiCount = fenSiCount;
        this.barrageCount = barrageCount;
        this.att = att;
        this.def = def;
        this.power = power;
        this.nowHp = nowHp;
        this.hp = hp;
        this.items = items;
    }
}