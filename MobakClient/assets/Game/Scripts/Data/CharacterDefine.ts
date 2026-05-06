import { ShapeType } from "../UI/Battle/enums/ShapeType";

export class CharacterDefine{
    public ID:number;
    public Type:number;//1战士 2法师 3射手 4刺客
    public Name:string;
    public Avatar:string;
    public RedAvatar:string;  //红队头像
    public AvatarSelect:string;
    public UpperBodyImg:string;
    public UpperBodyImg2:string;
    public Class:string;
    public Resource:string;
    public RedResource:string; //红队模型资源
    public Description:string;
    public AI:string;
    public ATT:number;
    public ATTP:number;
    public DEF:number;
    public DEFP:number;
    public RESU:number;
    public cd:number;
    public Speed:number;
    public HP:number=0;
    public HPP:number; 
    public AS: number;
    public ASP: number;
    public MR: number;
    public MRP: number;
    public CRI:number;
    public HUIHP:number;
    public HUIHPP:number;
    public IsCollision:boolean;
    public Shape:ShapeType;
    public Long_:number;
    public Width:number;
    public Height:number;
    public Radius:number;
    public UnlockCoin:number;
    public RewardId:number;
    public IsPool:boolean;  //是否对象池管理
    public IsImmuneNegativeEffect:boolean;  //是否免疫负面效果
    public ShadowName:string;  //阴影名称
    public ShadowScale:number;   //阴影缩放比例(默认1)
    public ShadowOffset:Array<number>;   //阴影偏移x,z
    public BattleSoundTipsArr:Array<string>;  //英雄战斗中的提示声音
    public HitEffectScale:number;  //受击特效大小比例(默认1)
    public IsAttackStealth:boolean;   //是否带有真实之眼(可以攻击隐身玩家)
    public IsNew: number;           // Added by kky106, AAAAA AAAA
}