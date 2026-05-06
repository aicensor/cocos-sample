/**
 * 动画状态
 */
export enum AniState{
    None = 0, // Added by kky1106
    Attack = 1,    //普通攻击
    Attack2,    //连段二
    Attack3,    //连段三
    Attack4,    //连段四
    SkillA,
    SkillA_Sub1,
    SkillA_Sub2,
    SkillB,
    SkillB_Sub,   //SkillB子技能
    SkillC, //10
    SkillC_Sub,
    SkillD, 
    SkillD_Sub,
    Idle,   //空闲
    Move,   //移动
    Hurt,  //受到伤害
    Death,  //死亡
    DisplacementAfter,  //位移后
    IsGhost,  //是否为残影 
    IsDisplacementing,  //是否位移中 20
    IsChangeMoveAni,
    SkillC_180,
    SkillC_90,
    SkillC_M90,
    SkillD_M90,
    SkillC_0, 
    Move_0,
    Move_90,
    Move_M180,
    Move_M90,
    ChangeState,
}